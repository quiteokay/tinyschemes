package com.tinyschemes.app

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.displayCutoutPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat

@Composable
fun Root(shelf: Shelf, modifier: Modifier = Modifier) = CompositionLocalProvider(LocalShelf provides shelf) {
    Surface(modifier.fillMaxSize(), color = Cream, contentColor = Ink) {
        if (!shelf.games.works) return@Surface TooOld()
        val home = shelf.home
        val bg = hex(shelf.now?.bg ?: "#fbf1dd")
        val dark = !home && bg.isDark()
        val window = LocalActivity.current?.window
        LaunchedEffect(window, dark) { window?.let { w -> WindowCompat.getInsetsController(w, w.decorView).apply { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark } } }
        val kept = rememberSaveableStateHolder()
        Box(Modifier.fillMaxSize()) {
            // The games stay in the window behind the start screen, so that they are there at once
            Column(Modifier.fillMaxSize().background(bg).systemBarsPadding().displayCutoutPadding().imePadding()) {
                if (home) Spacer(Modifier.height(48.dp)) else TableBar(bg.isDark())
                shelf.games.view?.let { v ->
                    key(v) {
                        AndroidView({ v.apply { (parent as? android.view.ViewGroup)?.removeView(this) } }, Modifier.weight(1f).fillMaxWidth(), update = { it.importantForAccessibility = if (home) android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS else android.view.View.IMPORTANT_FOR_ACCESSIBILITY_AUTO })
                    }
                }
            }
            if (!home) BackHandler { shelf.games.back(shelf::goHome) }
            AnimatedVisibility(home, enter = fadeIn(), exit = fadeOut()) { kept.SaveableStateProvider("tabs") { Tabs() } }
            if (home) PageStack(shelf)
            if (shelf.busy && home) Surface(Modifier.align(Alignment.Center), RoundedCornerShape(20.dp), Color.White, shadowElevation = 8.dp) { CircularProgressIndicator(Modifier.padding(26.dp)) }
            Note()
        }
        Sheets()
        shelf.question?.let { q ->
            AlertDialog(
                { shelf.answer(q, false) },
                { TextButton({ shelf.answer(q, true) }) { Text("OK") } },
                dismissButton = q.no?.let { no -> { TextButton({ shelf.answer(q, false) }) { Text(no) } } },
                text = { Text(q.text, style = Say.calm) },
            )
        }
    }
}

/** The profile and what's behind it, one over the other */
@Composable
private fun PageStack(shelf: Shelf) {
    val top = shelf.pages.lastOrNull()
    val depth = shelf.pages.size
    AnimatedContent(top to depth, transitionSpec = {
        val deeper = targetState.second >= initialState.second
        (slideInHorizontally { if (deeper) it / 3 else -it / 3 } + fadeIn()) togetherWith (slideOutHorizontally { if (deeper) -it / 3 else it / 3 } + fadeOut())
    }, contentKey = { it }, label = "pages") { (p, _) -> if (p != null) PageOf(p) else Box(Modifier) }
    if (top != null) BackHandler { shelf.close(top) }
}

/** A line at the top that goes away by itself */
@Composable
fun BoxScope.Note() {
    val shelf = LocalShelf.current
    var last by remember { mutableStateOf("") }
    shelf.note?.let { last = it }
    AnimatedVisibility(shelf.note != null, Modifier.align(Alignment.TopCenter).safeDrawingPadding().padding(horizontal = 24.dp, vertical = 8.dp), enter = slideInVertically { -it } + fadeIn(), exit = slideOutVertically { -it } + fadeOut()) {
        Surface(Modifier.testTag("note").semantics { liveRegion = LiveRegionMode.Polite }, RoundedCornerShape(18.dp), Ink, Color.White, shadowElevation = 6.dp) { Text(last, Modifier.padding(18.dp, 12.dp), style = Say.body, textAlign = TextAlign.Center) }
    }
}

@Composable
private fun Tabs() {
    val shelf = LocalShelf.current
    val kept = rememberSaveableStateHolder()
    if (shelf.tab != Shelf.Tab.HOME) BackHandler { shelf.tab = Shelf.Tab.HOME }
    Scaffold(containerColor = Cream, bottomBar = {
        NavigationBar(containerColor = Color.White) {
            item(Shelf.Tab.HOME, "Home", Ic.home, shelf.open.size)
            item(Shelf.Tab.PLAY, "Play", Ic.dice)
            item(Shelf.Tab.FRIENDS, "Friends", Ic.people)
            item(Shelf.Tab.SCORES, "Scores", Ic.trophy)
        }
    }) { room ->
        kept.SaveableStateProvider(shelf.tab) {
            when (shelf.tab) {
                Shelf.Tab.HOME -> HomeTab(room)
                Shelf.Tab.PLAY -> PlayTab(room)
                Shelf.Tab.FRIENDS -> FriendsTab(room)
                Shelf.Tab.SCORES -> ScoresTab(room)
            }
        }
    }
}

@Composable
private fun androidx.compose.foundation.layout.RowScope.item(t: Shelf.Tab, name: String, icon: ImageVector, n: Int = 0) {
    val shelf = LocalShelf.current
    NavigationBarItem(
        shelf.tab == t, { shelf.tab = t }, { BadgedBox({ if (n > 0) Badge { Text("$n") } }) { Icon(icon, null) } }, Modifier.testTag("tab.$name"), label = { Text(name) },
        colors = NavigationBarItemDefaults.colors(selectedIconColor = Ink, selectedTextColor = Ink, indicatorColor = Gold, unselectedIconColor = Soft, unselectedTextColor = Soft),
    )
}

/** Above every game: the way home, the other players, sound */
@Composable
private fun TableBar(dark: Boolean) {
    val shelf = LocalShelf.current
    val t = shelf.now?.game
    val c = if (dark) Color.White else Ink
    Row(Modifier.fillMaxWidth().height(48.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(shelf::goHome, Modifier.testTag("home")) { Icon(Ic.back, if (t == null && shelf.fromProfile) "Back to your profile" else "Home", tint = c) }
        Text(t?.let { Game.named(it.g).name }.orEmpty(), Modifier.weight(1f).padding(horizontal = 4.dp).semantics { heading() }, c, style = Say.part.copy(fontSize = androidx.compose.ui.unit.TextUnit(20f, androidx.compose.ui.unit.TextUnitType.Sp)), maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
        if (t != null && t.people.isNotEmpty()) IconButton({ shelf.show(Shelf.Sheet.People) }, Modifier.testTag("players")) { Icon(Ic.people, "Players", tint = c) }
        if (t != null && t.gear) IconButton({ shelf.page("gear") }, Modifier.testTag("gear")) { Icon(if (t.set) Ic.gear else if (t.sound) Ic.sound else Ic.mute, if (t.set) "Settings" else if (t.sound) "Sound is on" else "Sound is off", tint = c) }
    }
}

/** Very old phones: the games are drawn by Android's web view, and this one can't */
@Composable
private fun TooOld() {
    val a = LocalActivity.current
    Column(Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp), androidx.compose.foundation.layout.Arrangement.Center, Alignment.CenterHorizontally) {
        androidx.compose.foundation.Image(androidx.compose.ui.res.painterResource(R.drawable.ant_mark), null)
        Text("One update first", Modifier.padding(top = 20.dp, bottom = 8.dp), style = Say.title)
        Text("The games need a newer version of Android System WebView. It’s free, and part of Android.", Modifier.padding(bottom = 20.dp).widthIn(max = 360.dp), Soft, style = Say.calm, textAlign = TextAlign.Center)
        Chunky("Open the Play Store", "update", Modifier.widthIn(max = 360.dp)) { a?.let { Games.away(it, android.net.Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview")) } }
    }
}
