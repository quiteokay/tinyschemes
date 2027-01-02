package com.tinyschemes.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.ColorUtils
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature
import kotlin.math.max

/**
 * TinySchemes for Android: the live web app at tinyschemes.com in a WebView, the same way the
 * iPhone app does it. The games stay exactly as they are on the site; [NativeBridge] gives
 * them the phone's share sheet and vibration, and this activity handles the rest (links,
 * the back button, the status bar colour, the splash screen and being offline).
 */
class MainActivity : ComponentActivity() {

    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var bridge: NativeBridge
    private var offline: View? = null
    private var pageShown = false
    private var failed = false
    private var webGone = false

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        // Keep the ant on screen until the first page has drawn, but never longer than 2.5 seconds.
        splash.setKeepOnScreenCondition { !pageShown }
        window.decorView.postDelayed({ pageShown = true }, 2500)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        )
        // The volume buttons change the game's sound (media volume), not the ringer.
        volumeControlStream = AudioManager.STREAM_MUSIC

        root = FrameLayout(this)
        web = WebView(this)
        root.addView(web, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        setContentView(root)

        // Keep the page clear of the status bar, the navigation bar, a camera cutout and the keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, max(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }
        setThemeColor(CREAM)

        setUpWebView()

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() = goBack()
            }
        )

        web.loadUrl(linkFrom(intent) ?: START_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setUpWebView() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // guest names, saved games and settings live in localStorage
            useWideViewPort = true
            loadWithOverviewMode = false
            textZoom = 100 // the games size their own text; the phone's font size would break the tables
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            setSupportMultipleWindows(false) // target=_blank links open in the same view
            javaScriptCanOpenWindowsAutomatically = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString TinySchemesApp/${BuildConfig.VERSION_NAME}"
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(web.settings, false)
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(web, false)
        }
        web.setBackgroundColor(CREAM)
        web.overScrollMode = View.OVER_SCROLL_NEVER

        bridge = NativeBridge(this, web)
        bridge.attach()
        web.webChromeClient = WebChromeClient() // lets alert() and confirm() show
        web.webViewClient = Client()
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (!request.isForMainFrame || isOurs(request.url)) return false
            openOutside(request.url)
            return true
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
            failed = false
            bridge.injectIfNeeded(url)
        }

        override fun onPageCommitVisible(view: WebView, url: String?) {
            pageShown = true
            if (!failed) hideOffline()
        }

        override fun onPageFinished(view: WebView, url: String?) {
            pageShown = true
            bridge.injectIfNeeded(url)
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) {
                failed = true
                showOffline()
            }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            // The page's process was stopped (low memory or a crash): start over with a fresh view.
            webGone = true
            root.removeView(web)
            web.destroy()
            recreate()
            return true
        }
    }

    /** Called by [NativeBridge] when the page changes its theme-color, e.g. the green or teal table. */
    fun setThemeColor(color: Int) {
        root.setBackgroundColor(color)
        val light = ColorUtils.calculateLuminance(color) > 0.5
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = light
            isAppearanceLightNavigationBars = light
        }
    }

    /** Back closes an open sheet first, then goes back a page, then leaves the game running in the background. */
    private fun goBack() {
        web.evaluateJavascript(
            "(function(){try{return window.__tinyBack?window.__tinyBack():'none'}catch(e){return 'none'}})()"
        ) { result ->
            if (result == "\"closed\"") return@evaluateJavascript
            if (web.canGoBack()) web.goBack() else moveTaskToBack(true)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        linkFrom(intent)?.let { web.loadUrl(it) }
    }

    override fun onResume() {
        super.onResume()
        if (!webGone) web.onResume()
    }

    override fun onPause() {
        if (!webGone) web.onPause() // the page sees itself hidden, so sounds stop while the app is in the background
        super.onPause()
    }

    override fun onDestroy() {
        if (!webGone) {
            webGone = true
            root.removeView(web)
            web.destroy()
        }
        super.onDestroy()
    }

    private fun linkFrom(intent: Intent?): String? =
        intent?.takeIf { it.action == Intent.ACTION_VIEW }?.data?.takeIf { isOurs(it) }?.toString()

    /** Anything that isn't tinyschemes.com (other sites, mail, WhatsApp, the Play Store) opens in its own app. */
    private fun openOutside(uri: Uri) {
        try {
            if (uri.scheme == "intent") {
                val target = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME).apply {
                    addCategory(Intent.CATEGORY_BROWSABLE)
                    component = null
                    selector = null
                }
                try {
                    startActivity(target)
                } catch (e: ActivityNotFoundException) {
                    target.getStringExtra("browser_fallback_url")
                        ?.let(Uri::parse)
                        ?.takeIf { it.scheme == "https" || it.scheme == "http" }
                        ?.let { startActivity(Intent(Intent.ACTION_VIEW, it).addCategory(Intent.CATEGORY_BROWSABLE)) }
                }
            } else {
                startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
            }
        } catch (e: Exception) {
            // No app can open it (or the link was malformed); stay on the page.
        }
    }

    private fun showOffline() {
        if (offline != null) return
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(CREAM)
            val pad = (32 * resources.displayMetrics.density).toInt()
            setPadding(pad, pad, pad, pad)
            isClickable = true
        }
        val size = (96 * resources.displayMetrics.density).toInt()
        box.addView(ImageView(this).apply { setImageResource(R.drawable.ant_mark) }, LinearLayout.LayoutParams(size, size))
        box.addView(
            TextView(this).apply {
                setText(R.string.offline)
                setTextColor(INK)
                textSize = 18f
                gravity = Gravity.CENTER
                setPadding(0, size / 4, 0, size / 4)
            },
            LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT)
        )
        box.addView(
            Button(this).apply {
                setText(R.string.try_again)
                // The message stays up until the page really loads; a second failure just leaves it there.
                setOnClickListener {
                    val url = web.url
                    if (url.isNullOrEmpty() || url.startsWith("about:")) web.loadUrl(START_URL) else web.reload()
                }
            },
            LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT)
        )
        root.addView(box, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        offline = box
        pageShown = true
    }

    private fun hideOffline() {
        offline?.let { root.removeView(it) }
        offline = null
    }

    companion object {
        const val START_URL = "https://tinyschemes.com/"
        val CREAM = Color.parseColor("#FBF1DD")
        val INK = Color.parseColor("#1D1D1F")

        fun isOurs(uri: Uri?): Boolean =
            uri != null && uri.scheme == "https" &&
                (uri.host == "tinyschemes.com" || uri.host == "www.tinyschemes.com")
    }
}
