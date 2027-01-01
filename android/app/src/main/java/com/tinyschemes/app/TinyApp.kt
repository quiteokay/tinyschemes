package com.tinyschemes.app

import android.app.Application

class TinyApp : Application() {
    /** Made when it's first needed, and then it stays as long as the app does: turning the phone doesn't end a game */
    val shelf by lazy { Shelf(this) }
}
