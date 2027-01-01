package com.tinyschemes.app

import android.content.Intent
import android.graphics.Color
import android.media.AudioManager
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.ViewTreeObserver
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId

class MainActivity : ComponentActivity() {
    private val shelf get() = (application as TinyApp).shelf

    @OptIn(ExperimentalComposeUiApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val clear = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        enableEdgeToEdge(clear, clear)
        volumeControlStream = AudioManager.STREAM_MUSIC // the volume buttons are for the games' sounds
        if (BuildConfig.DEBUG) intent.getStringExtra("srv")?.let { Games.server = it } // only the tests use another game server
        shelf.games.comeTo(this)
        // The start picture stays until the games are there, usually half a second, and never longer than four
        val since = SystemClock.uptimeMillis()
        val content = findViewById<View>(android.R.id.content)
        content.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            override fun onPreDraw(): Boolean {
                val go = shelf.now != null || !shelf.games.works || SystemClock.uptimeMillis() - since > 4000
                if (go) content.viewTreeObserver.removeOnPreDrawListener(this) else content.postInvalidateDelayed(50)
                return go
            }
        })
        setContent { Look { Root(shelf, Modifier.semantics { testTagsAsResourceId = true }) } }
        if (savedInstanceState == null) follow(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        follow(intent)
    }

    /** A link to tinyschemes.com, tapped in a message for example */
    private fun follow(i: Intent) {
        if (i.action == Intent.ACTION_VIEW && i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY == 0) i.data?.let { shelf.open(it) }
    }

    override fun onStart() {
        super.onStart()
        shelf.wake()
    }

    override fun onStop() {
        if (!isChangingConfigurations) shelf.sleep()
        super.onStop()
    }

    override fun onDestroy() {
        shelf.games.leave(this)
        super.onDestroy()
    }
}
