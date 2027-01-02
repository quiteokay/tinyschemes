package com.tinyschemes.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.MutableContextWrapper
import android.graphics.Color
import android.net.Uri
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.JsResult
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.IOException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject

/**
 * The games. They are pages inside the app (ios/_web, the same as in the iPhone app), so they also work without internet. This class shows them and talks to them:
 * [go] asks the page for something, [heard] is called with what the page tells the app. The other half is ios/tools/bridge.js and assets/app/android.js.
 */
class Games(private val app: Context, private val heard: (String, JSONObject) -> Unit, private val ask: (Question) -> Unit, private val paper: (terms: Boolean) -> Unit) {
    /** Is Android's web view new enough for the games? It updates itself through the Play Store, so this is rare */
    val works = try {
        WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT) && version(app) >= OLDEST
    } catch (e: Exception) {
        Log.w(TAG, "no web view", e)
        false
    }
    private val around = MutableContextWrapper(app)
    var view by mutableStateOf(if (works) make() else null)
        private set
    private var ready = CompletableDeferred<Unit>()
    private val answers = HashMap<Int, CompletableDeferred<String>>()
    private var n = 0

    /** Answers "ok", or what went wrong */
    suspend fun go(what: String, o: JSONObject = JSONObject()): String {
        withTimeoutOrNull(10_000) { ready.await() } ?: return AGAIN
        val w = view ?: return AGAIN
        val i = ++n
        val answer = CompletableDeferred<String>()
        answers[i] = answer
        val a = JSONObject().put("a", what).put("o", o)
        // U+2028 and U+2029 end a line in old JavaScript. Somebody may have them in a name
        val safe = a.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
        w.evaluateJavascript(
            "(function(q){function say(r){IOSAPP.post({t:'answer',i:$i,r:String(r)})}try{Promise.resolve(IOSAPP.go(q.a,q.o)).then(say,function(e){IOSAPP.post({t:'log',m:String(e)});say('$AGAIN')})}catch(e){IOSAPP.post({t:'log',m:String(e)});say('$AGAIN')}})($safe)",
            null,
        )
        val r = withTimeoutOrNull(30_000) { answer.await() }
        answers.remove(i)
        return r ?: AGAIN
    }

    /** Android's Back: does the game itself have something to close? */
    fun back(otherwise: () -> Unit) {
        val w = view ?: return otherwise()
        w.evaluateJavascript("window.tinyBack?tinyBack():'no'") { if (it != "\"yes\"") otherwise() }
    }

    fun comeTo(a: Activity) { around.baseContext = a }

    fun leave(a: Activity) { if (around.baseContext === a) around.baseContext = app }

    private fun hear(text: String) {
        val o = try { JSONObject(text) } catch (e: Exception) { return }
        when (val t = o.optString("t")) {
            "answer" -> answers[o.optInt("i")]?.complete(o.optString("r"))
            "log" -> Log.w(TAG, "page: " + o.optString("m"))
            else -> {
                if (t == "state") ready.complete(Unit)
                heard(t, o)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled", "RequiresFeature")
    private fun make(): WebView {
        val w = WebView(around)
        w.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        setUp(w)
        w.settings.domStorageEnabled = true // saved games and the player
        w.settings.mediaPlaybackRequiresUserGesture = false
        w.isHapticFeedbackEnabled = true
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        val bridge = text("app/android.js") + text("app/bridge.js").replace("platform: 'ios'", "platform: 'android'").replace("__LANG__", "en").replace("__V__", BuildConfig.VERSION_NAME).replace("__SRV__", server)
        WebViewCompat.addWebMessageListener(w, "TinyAndroid", setOf(ORIGIN)) { _, message, _, _, _ -> message.data?.let { hear(it) } }
        WebViewCompat.addDocumentStartJavaScript(w, bridge, setOf(ORIGIN))
        w.webViewClient = object : Pages(app) {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                val p = u.path.orEmpty().trimEnd('/')
                if (u.host == HOST && (p.endsWith("/privacy") || p.endsWith("/terms"))) paper(p.endsWith("/terms")) else if (u.host == HOST || !request.isForMainFrame) return false else away(around, u)
                return true
            }

            // Android has ended the page because memory was short, or it crashed: start again. What was going on is saved
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                Log.w(TAG, "the page's process has ended, crashed: " + detail.didCrash())
                (view.parent as? ViewGroup)?.removeView(view)
                view.destroy()
                answers.values.forEach { it.complete(AGAIN) }
                ready = CompletableDeferred()
                this@Games.view = make()
                return true
            }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onJsAlert(v: WebView, url: String, text: String, r: JsResult): Boolean {
                ask(Question(text, null) { r.confirm() })
                return true
            }

            override fun onJsConfirm(v: WebView, url: String, text: String, r: JsResult): Boolean {
                ask(Question(text, "Cancel") { if (it) r.confirm() else r.cancel() })
                return true
            }
        }
        w.loadUrl("$ORIGIN/")
        return w
    }

    private fun text(path: String) = app.assets.open(path).bufferedReader().use { it.readText() }

    /** Something a page wants to know. no: null when there is only OK */
    class Question(val text: String, val no: String?, val answer: (Boolean) -> Unit)

    companion object {
        const val TAG = "TinySchemes"
        const val HOST = "android.tinyschemes.com" // only a name: nothing is ever loaded from there. The game server knows the app by it (ORIGINS in server/wrangler.jsonc)
        const val ORIGIN = "https://$HOST"
        const val AGAIN = "Try again"
        private const val OLDEST = 111 // the first with everything the games' pages use
        var server = ""

        private fun version(c: Context) = WebViewCompat.getCurrentWebViewPackage(c)?.versionName?.substringBefore('.')?.toIntOrNull() ?: 0

        /** What the games and the privacy page have in common */
        @SuppressLint("SetJavaScriptEnabled")
        fun setUp(w: WebView) {
            w.settings.apply {
                javaScriptEnabled = true
                textZoom = 100 // the games have their own setting for it, and their tables have to fit
                setSupportZoom(false)
                allowFileAccess = false
                allowContentAccess = false
                setSupportMultipleWindows(false)
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) WebSettingsCompat.setAlgorithmicDarkeningAllowed(w.settings, false)
            w.setBackgroundColor(Color.TRANSPARENT)
            w.overScrollMode = View.OVER_SCROLL_NEVER
            ViewCompat.setOnApplyWindowInsetsListener(w) { _, _ -> WindowInsetsCompat.CONSUMED } // the app keeps it clear of the bars and the keyboard
        }

        /** Websites and mail open in their own apps, never in here */
        fun away(c: Context, u: Uri) {
            if (u.scheme !in listOf("https", "http", "mailto")) return
            try {
                c.startActivity(Intent(if (u.scheme == "mailto") Intent.ACTION_SENDTO else Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (e: ActivityNotFoundException) {
                Log.w(TAG, "nothing opens this")
            }
        }
    }
}

/** Hands the pages, pictures and sounds inside the app to the web view */
open class Pages(private val app: Context) : WebViewClient() {
    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        val u = request.url
        if (u.host != Games.HOST) return null // the game server
        var path = u.path.orEmpty().trim('/')
        if (!path.substringAfterLast('/').contains('.')) path = "$path/index.html".trim('/')
        return try {
            val kind = KINDS[path.substringAfterLast('.')] ?: "application/octet-stream"
            WebResourceResponse(kind, if (kind.startsWith("text/") || kind.endsWith("json")) "utf-8" else null, 200, "OK", mapOf("Cache-Control" to "no-cache"), app.assets.open(path))
        } catch (e: IOException) {
            WebResourceResponse("text/plain", "utf-8", 404, "Not found", emptyMap(), "".byteInputStream())
        }
    }

    private companion object {
        val KINDS = mapOf("html" to "text/html", "js" to "text/javascript", "json" to "application/json", "svg" to "image/svg+xml", "webp" to "image/webp", "png" to "image/png", "jpg" to "image/jpeg", "mp3" to "audio/mpeg", "woff2" to "font/woff2", "txt" to "text/plain")
    }
}
