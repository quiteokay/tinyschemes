package com.tinyschemes.app

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/**
 * Connects the games' existing web calls to the phone, without changing the games:
 *  - navigator.share(...)  -> the Android share sheet (Android's WebView has no share of its own)
 *  - navigator.vibrate(...) -> the phone's vibration motor
 *  - the page's theme-color -> the colour behind the status and navigation bars
 *  - display-mode: standalone -> true, so the site stops offering "Add to Home Screen"
 *
 * assets/bridge.js does the page side. It only runs on tinyschemes.com, and only messages from
 * tinyschemes.com are listened to.
 */
class NativeBridge(private val activity: MainActivity, private val web: WebView) {

    private val script: String by lazy {
        activity.assets.open("bridge.js").bufferedReader().use { it.readText() }
    }
    private var startScriptAdded = false
    private val main = Handler(Looper.getMainLooper())

    fun attach() {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, NAME, ORIGINS) { _, message, _, isMainFrame, _ ->
                if (isMainFrame) handle(message.data)
            }
        } else {
            web.addJavascriptInterface(LegacyInterface(), NAME)
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, script, ORIGINS)
            startScriptAdded = true
        }
    }

    /** Older WebViews can't run a script before the page's own: run it as early as they allow (bridge.js runs only once per page). */
    fun injectIfNeeded(url: String?) {
        if (!startScriptAdded && MainActivity.isOurs(url?.let(Uri::parse))) {
            web.evaluateJavascript(script, null)
        }
    }

    /** Only used on WebViews without WEB_MESSAGE_LISTENER. Runs on a background thread. */
    inner class LegacyInterface {
        @JavascriptInterface
        fun postMessage(data: String?) {
            main.post {
                if (MainActivity.isOurs(web.url?.let(Uri::parse))) handle(data)
            }
        }
    }

    private fun handle(data: String?) {
        val msg = try {
            JSONObject(data ?: return)
        } catch (e: JSONException) {
            return
        }
        when (msg.optString("t")) {
            "share" -> share(msg)
            "vibrate" -> vibrate(msg.optJSONArray("p"))
            "theme" -> theme(msg.optString("c"))
        }
    }

    private fun share(msg: JSONObject) {
        val title = msg.optString("title").take(200)
        val text = msg.optString("text")
        val url = msg.optString("url")
        val body = when {
            url.isBlank() -> text
            text.isBlank() -> url
            text.contains(url) -> text
            else -> "$text\n\n$url"
        }.take(10_000)
        if (body.isBlank() && title.isBlank()) return
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, body.ifBlank { title })
            if (title.isNotBlank()) putExtra(Intent.EXTRA_TITLE, title)
        }
        try {
            activity.startActivity(Intent.createChooser(send, null))
        } catch (e: Exception) {
            // No app to share to; nothing else to do.
        }
    }

    private fun vibrate(pattern: JSONArray?) {
        val vibrator = vibrator() ?: return
        if (!vibrator.hasVibrator()) return
        // The web gives [on, off, on, ...]; Android wants [wait, on, off, on, ...].
        val steps = LongArray(minOf(pattern?.length() ?: 0, 32)) { i ->
            pattern!!.optLong(i, 0L).coerceIn(0L, 10_000L)
        }
        if (steps.isEmpty() || steps.all { it == 0L }) {
            vibrator.cancel()
            return
        }
        val effect = if (steps.size == 1) {
            VibrationEffect.createOneShot(steps[0], VibrationEffect.DEFAULT_AMPLITUDE)
        } else {
            VibrationEffect.createWaveform(longArrayOf(0L) + steps, -1)
        }
        // "Media" vibration, so it follows the phone's own setting for vibration in media and games.
        if (Build.VERSION.SDK_INT >= 33) {
            vibrator.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(
                effect,
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
        }
    }

    private fun vibrator(): Vibrator? =
        if (Build.VERSION.SDK_INT >= 31) {
            activity.getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }

    private fun theme(c: String) {
        val hex = c.trim()
        val full = when {
            Regex("^#[0-9a-fA-F]{6}$").matches(hex) -> hex
            Regex("^#[0-9a-fA-F]{3}$").matches(hex) -> "#" + hex.drop(1).map { "$it$it" }.joinToString("")
            else -> return // e.g. "transparent": keep the last colour
        }
        activity.setThemeColor(Color.parseColor(full))
    }

    companion object {
        const val NAME = "TinyNative"
        val ORIGINS = setOf("https://tinyschemes.com", "https://www.tinyschemes.com")
    }
}
