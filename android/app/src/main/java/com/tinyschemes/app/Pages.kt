package com.tinyschemes.app

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import android.webkit.WebResourceRequest
import android.webkit.WebView
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.net.toUri
import java.io.ByteArrayOutputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

const val MAIL = "games@tinyschemes.com"

/** Everything that fills the screen */
@Composable
fun PageOf(p: Shelf.Page) = when (p) {
    Shelf.Page.Profile -> Full("Profile", p) { Profile() }
    Shelf.Page.Player -> Full("Your player", p) { Player(false) }
    Shelf.Page.Account -> Account(p)
    Shelf.Page.Looks -> Looks(p)
    Shelf.Page.Players -> Full("Players", p) { Players() }
    Shelf.Page.Feedback -> Full("Send feedback", p) { Feedback() }
    Shelf.Page.Privacy -> Paper("Privacy policy", p, "privacy")
    Shelf.Page.Terms -> Paper("Terms", p, "terms")
    is Shelf.Page.Group -> Group(p)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Full(title: String, p: Shelf.Page, scrolls: Boolean = true, edge: Boolean = false, back: (() -> Unit)? = null, end: @Composable () -> Unit = {}, content: @Composable ColumnScope.() -> Unit) {
    val shelf = LocalShelf.current
    Scaffold(containerColor = Cream, contentColor = Ink, topBar = {
        CenterAlignedTopAppBar({ Text(title, style = Say.part.copy(fontSize = Say.head.fontSize * 1.18f), maxLines = 1) }, navigationIcon = { IconButton(back ?: { shelf.close(p) }, Modifier.testTag("back")) { Icon(Ic.back, "Back") } }, actions = { end() }, colors = TopAppBarDefaults.topAppBarColors(containerColor = Cream))
    }) { room ->
        Box(Modifier.fillMaxSize().padding(room).imePadding().let { if (scrolls) it.verticalScroll(rememberScrollState()) else it }, Alignment.TopCenter) {
            Column(if (edge) Modifier.fillMaxSize() else Modifier.widthIn(max = 600.dp).fillMaxWidth().padding(start = 18.dp, end = 18.dp, top = 8.dp, bottom = 32.dp), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally, content)
        }
    }
}

/** A white list */
@Composable
private fun Group(title: String = "", below: String = "", pad: Boolean = false, content: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxWidth()) {
    if (title.isNotEmpty()) Heading(title, Modifier.padding(start = 6.dp, bottom = 8.dp), Say.head)
    Column(Modifier.fillMaxWidth().paper().padding(if (pad) 14.dp else 0.dp), if (pad) Arrangement.spacedBy(12.dp) else Arrangement.Top, content = content)
    if (below.isNotEmpty()) Quiet(below, Modifier.padding(start = 6.dp, top = 8.dp, end = 6.dp))
}

@Composable
private fun Item(text: String, icon: ImageVector?, tag: String, more: String = "", color: Color = Ink, enabled: Boolean = true, onClick: () -> Unit) = Row(Modifier.fillMaxWidth().clickable(enabled, role = Role.Button, onClick = onClick).testTag(tag).defaultMinSize(minHeight = 58.dp).padding(16.dp, 10.dp), Arrangement.spacedBy(16.dp), Alignment.CenterVertically) {
    if (icon != null) Icon(icon, null, tint = Pink)
    Column(Modifier.weight(1f)) {
        Text(text, color = color, style = Say.body)
        if (more.isNotEmpty()) Quiet(more)
    }
    if (color == Ink) Icon(Ic.next, null, tint = Sand)
}

@Composable
private fun Between() = HorizontalDivider(Modifier.padding(start = 56.dp))

// ---------------------------------------------------------------- Profile

/** Behind your picture: who you are, and the settings for the whole app */
@Composable
private fun ColumnScope.Profile() {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    val n = shelf.now
    val mail = n?.email.orEmpty()
    var sure by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { shelf.go("ratings") }
    Group {
        Row(Modifier.fillMaxWidth().clickable(role = Role.Button) { shelf.open(Shelf.Page.Player) }.testTag("player").semantics { contentDescription = "Nickname and picture, " + n?.me?.name.orEmpty() }.padding(14.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
            FacePic(n?.me?.a.orEmpty(), 56.dp)
            Text(n?.me?.name.orEmpty(), Modifier.weight(1f), style = Say.part)
            Icon(Ic.next, null, tint = Sand)
        }
        if (mail.isNotEmpty() || n?.canMail == true) {
            Between()
            if (mail.isEmpty()) Item("Save account or log in", Ic.mail, "account", "Keep your wins, play on any device") { shelf.open(Shelf.Page.Account) } else Item("Your account", Ic.mail, "account", mail) { shelf.open(Shelf.Page.Account) }
        }
    }
    Group {
        Item("Sound, table, and cards", Ic.palette, "look") { shelf.open(Shelf.Page.Looks) }
        Between()
        Item("Report or hide a player", Ic.flag, "people") { shelf.open(Shelf.Page.Players) }
        if (n?.rated == true) {
            Between()
            Item("Your ratings", Ic.star, "rates", "Change the stars you gave") { shelf.page("rates", back = true) }
        }
    }
    Group {
        val c = LocalContext.current
        if (n?.canMail == true) Item("Send feedback", Ic.help, "feedback", "A problem, an idea, a question") { shelf.open(Shelf.Page.Feedback) } else Item("Write to us", Ic.help, "write", MAIL) { Games.away(c, "mailto:$MAIL".toUri()) }
        Between()
        Item("Privacy policy", Ic.shield, "privacy") { shelf.open(Shelf.Page.Privacy) }
        if (shelf.hasTerms) {
            Between()
            Item("Terms", Ic.paper, "terms") { shelf.open(Shelf.Page.Terms) }
        }
    }
    Group { Item("Delete everything about me", Ic.trash, "delete", color = Pink) { sure = true } }
    Quiet("TinySchemes ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
    if (sure) Sure("Delete everything about you?", "Your player, your saved games, your scores, and your account are gone for good, here and on our server.", "Delete", { sure = false }) {
        run.launch {
            val r = shelf.go("erase")
            if (r != "ok") shelf.say(r, 3500)
        }
    }
}

/** The people you met lately, and those you hid */
@Composable
private fun ColumnScope.Players() {
    val shelf = LocalShelf.current
    val n = shelf.now
    if (!n?.hidden.isNullOrEmpty()) Group("Hidden") {
        n?.hidden?.forEach { p ->
            Row(Modifier.fillMaxWidth().padding(14.dp, 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                FacePic(p.a, 40.dp)
                Text(p.name, Modifier.weight(1f), style = Say.head)
                OutlinedButton({ shelf.unhide(p) }, Modifier.testTag("unhide")) { Text("Show again") }
            }
        }
    }
    Heading("You played with", Modifier.fillMaxWidth().padding(start = 6.dp), Say.head)
    if (n?.met.isNullOrEmpty()) Text("Nobody yet.", Modifier.fillMaxWidth().padding(start = 6.dp), Soft, style = Say.calm)
    n?.met?.forEach { PersonRow(it) }
}

/** A message to us, through our own server, so it works without an email app too */
@Composable
private fun ColumnScope.Feedback() {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    var text by remember { mutableStateOf("") }
    var email by remember { mutableStateOf(shelf.now?.email.orEmpty()) }
    var busy by remember { mutableStateOf(false) }
    var wrong by remember { mutableStateOf("") }
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
        Heading("What happened, or what would you like?", style = Say.head)
        Field(text, { text = it.take(3000) }, "Your message", "feedbacktext", lines = 5..12)
    }
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
        Heading("Your email, if you’d like an answer", style = Say.head)
        Field(email, { email = it }, "Your email", "feedbackmail", keys = mailKeys)
        if (wrong.isNotEmpty()) Text(wrong, color = Pink, style = Say.sub)
        Quiet("We also get your nickname, app version, phone type, and your current or last game, so we can find the problem.")
    }
    Chunky("Send", "send", enabled = !busy && text.isNotBlank()) {
        busy = true
        wrong = ""
        run.launch {
            val r = shelf.go("feedback", "text" to text, "email" to email)
            busy = false
            if (r != "ok") { wrong = r; return@launch }
            shelf.say("Thank you! Your message is on its way.", 4000)
            shelf.close(Shelf.Page.Feedback)
        }
    }
}

private val mailKeys = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Email)

/** Save this player with an email address, or log in with one. A code comes by email, there's no password */
@Composable
private fun Account(p: Shelf.Page) {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var sent by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var wrong by remember { mutableStateOf("") }
    var ask by remember { mutableStateOf("") }
    val saved = shelf.now?.email.orEmpty()

    fun send() {
        if (busy) return
        busy = true
        wrong = ""
        email = email.trim()
        run.launch {
            val r = shelf.go("mail", "email" to email)
            busy = false
            if (r == "ok") sent = true else wrong = r
        }
    }

    fun check(sure: Boolean = false) {
        if (busy || code.length != 6) return
        busy = true
        wrong = ""
        run.launch {
            val r = shelf.go("code", "code" to code, "sure" to sure)
            busy = false
            if (r == "ask") ask = "unfinished" else if (r != "ok") wrong = r
        }
    }

    fun act(what: String) {
        busy = true
        run.launch {
            val r = shelf.go(what)
            busy = false
            if (r != "ok") shelf.say(r, 3500) else { email = ""; code = ""; sent = false }
        }
    }
    Full(if (saved.isEmpty()) "Save account or log in" else "Your account", p) {
        if (saved.isNotEmpty()) {
            Group(below = "On another phone or computer, open TinySchemes and log in with this email.") { SelectionContainer(Modifier.padding(16.dp)) { Text(saved, style = Say.body) } }
            Group {
                Item("Log out on this device", null, "logout", enabled = !busy) { ask = "out" }
                HorizontalDivider()
                Item("Delete my account", null, "deleteaccount", color = Pink, enabled = !busy) { ask = "delete" }
            }
        } else if (!sent) {
            Field(email, { email = it; wrong = "" }, "Your email", "email", keys = mailKeys) { send() }
            if (wrong.isNotEmpty()) Text(wrong, Modifier.fillMaxWidth().testTag("wrong"), Pink, style = Say.sub)
            Quiet("We email you a code, there’s no password. If the email already has an account, you’re logged in. If not, your player is saved with it.")
            Chunky("Send me a code", "sendcode", enabled = !busy && email.isNotBlank()) { send() }
            Quiet("Get your nickname and wins back on a new phone, or play on your computer too. You never need an account to play.")
        } else {
            Field(code, { c ->
                val d = c.filter { it in '0'..'9' }.take(6)
                if (d != code) { code = d; if (d.length == 6) check() else wrong = "" }
            }, "6-digit code", "emailcode", style = Say.part, keys = KeyboardOptions(keyboardType = KeyboardType.Number))
            if (wrong.isNotEmpty()) Text(wrong, Modifier.fillMaxWidth().testTag("wrong"), Pink, style = Say.sub)
            Quiet("We sent it to $email. Nothing there? Look in the spam folder.")
            Chunky("OK", "codego", enabled = !busy && code.length == 6) { check() }
            TextButton({ code = ""; send() }, enabled = !busy) { Text("Send a new code") }
            TextButton({ code = ""; wrong = ""; sent = false }, enabled = !busy) { Text("Use a different email") }
        }
    }
    when (ask) {
        "unfinished" -> Sure("You have an unfinished game", "Other people are still playing with you. If you log in now, the computer plays on in your place.", "Log in anyway", { ask = "" }, "Finish it first") { check(true) }
        "out" -> Sure("Log out on this device?", "Your player and wins stay safe in your account.", "Log out", { ask = "" }) { act("signout") }
        "delete" -> Sure("Delete your account?", "Your email and saved wins are deleted from our server. This can’t be undone.", "Delete", { ask = "" }) { act("acctdel") }
    }
}

/** Make a group, or change one */
@Composable
private fun Group(p: Shelf.Page.Group) {
    val shelf = LocalShelf.current
    val was = remember { shelf.crews.find { it.id == p.id } }
    var name by remember { mutableStateOf(was?.name.orEmpty()) }
    val members = remember { mutableStateListOf<String>().apply { addAll(was?.members.orEmpty()) } }
    var sure by remember { mutableStateOf(false) }
    Full(if (p.id == null) "New group" else "Change the group", p) {
        Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
            Heading("Name of the group", style = Say.head)
            Field(name, { name = it.take(20) }, "Game night", "groupname")
        }
        Group(below = "A table has 8 seats, so 7 friends at most") {
            shelf.friends.forEach { f ->
                val on = f.id in members
                Row(Modifier.fillMaxWidth().clickable(role = Role.Checkbox) { if (on) members.remove(f.id) else if (members.size < 7) members.add(f.id) }.testTag("member").semantics { selected = on }.padding(14.dp, 10.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                    FacePic(f.face.a, 46.dp)
                    Text(f.face.name, Modifier.weight(1f), style = Say.head)
                    Icon(if (on) Ic.checked else Ic.circle, null, Modifier.size(28.dp), if (on) Pink else Sand)
                }
            }
        }
        Chunky("Save", "savegroup", enabled = members.isNotEmpty()) { shelf.save(p.id, name, members.toList()); shelf.close(p) }
        if (p.id != null) TextButton({ sure = true }, Modifier.testTag("deletegroup")) { Text("Delete this group", color = Berry) }
    }
    if (sure) Sure("Delete this group?", "Your friends stay on your list.", "Delete", { sure = false }) { shelf.save(p.id, name, emptyList()); shelf.close(p) }
}

// ---------------------------------------------------------------- the privacy policy and the terms

/** They are inside the app, so they're there without internet too */
@Composable
private fun Paper(title: String, p: Shelf.Page, which: String) = Full(title, p, scrolls = false, edge = true) {
    val shelf = LocalShelf.current
    var there by remember { mutableStateOf(false) }
    Box(Modifier.weight(1f).fillMaxWidth()) {
        AndroidView({ c ->
            WebView(c).apply {
                Games.setUp(this)
                webViewClient = object : Pages(c.applicationContext) {
                    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                        val u = request.url
                        if (u.host != Games.HOST) Games.away(c, u)
                        else when (u.path.orEmpty().trim('/')) {
                            "app/$which" -> return false
                            "app/privacy" -> shelf.open(Shelf.Page.Privacy)
                            "app/terms" -> if (shelf.hasTerms) shelf.open(Shelf.Page.Terms)
                            else -> Games.away(c, ("https://tinyschemes.com" + u.path).toUri()) // the page for deleting an account, for example
                        }
                        return true
                    }

                    override fun onPageFinished(view: WebView, url: String?) { there = true }

                    override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                        shelf.close(p)
                        return true
                    }
                }
                loadUrl("${Games.ORIGIN}/app/$which/")
            }
        }, Modifier.fillMaxSize().testTag("paper"), onRelease = { it.destroy() })
        if (!there) CircularProgressIndicator(Modifier.align(Alignment.Center))
    }
}

// ---------------------------------------------------------------- sound, table, and cards

/** What can be chosen, and what is. The games keep it (appLook and appOpt in src/app.js) */
private class Chosen(d: JSONObject) {
    class One(d: JSONObject) { val id = d.text("k"); val name = d.text("n"); val color = d.text("c") }

    val vol = d.optInt("vol")
    val size = d.optInt("size")
    val col = d.text("col")
    val surf = d.text("surf")
    val back = d.text("back")
    val boxes = d.yes("boxes")
    val hints = d.yes("hints")
    val mayi = d.optInt("mayi")
    val cols = d.list("cols", ::One)
    val surfs = d.list("surfs", ::One)
    val backs = d.list("backs", ::One)
    val photo: ImageBitmap? = d.text("photo").substringAfter(',', "").ifEmpty { null }?.let { p -> Base64.decode(p, Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) }?.asImageBitmap() }

    companion object {
        fun from(json: String) = try { Chosen(JSONObject(json)) } catch (e: Exception) { null }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Pick(texts: List<String>, on: Int, tag: String, set: (Int) -> Unit) = SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
    texts.forEachIndexed { i, t ->
        SegmentedButton(i == on, { set(i) }, SegmentedButtonDefaults.itemShape(i, texts.size), Modifier.testTag("$tag.$i"), colors = SegmentedButtonDefaults.colors(activeContainerColor = Gold, activeContentColor = Ink, inactiveContainerColor = Color.White), icon = {}) { Text(t, maxLines = 1, style = Say.small) }
    }
}

@Composable
private fun Looks(p: Shelf.Page) {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    val c = LocalContext.current
    var look by remember { mutableStateOf<Chosen?>(null) }
    var photo by remember { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(Unit) { look = Chosen.from(shelf.go("look")) }
    fun set(k: String, v: Any) { run.launch { Chosen.from(shelf.go("opt", "k" to k, "v" to v))?.let { look = it } } }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { u ->
        if (u != null) run.launch { photo = withContext(Dispatchers.IO) { open(c, u) }; if (photo == null) shelf.say("That photo couldn’t be opened. Try another one.", 3500) }
    }
    val choose = { picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
    photo?.let { b -> return Crop(p, b, { photo = null }) { set("photo", "data:image/jpeg;base64," + Base64.encodeToString(it, Base64.NO_WRAP)); photo = null } }
    Full("Sound, table, and cards", p) {
        val l = look ?: return@Full
        Group("Sound effects", pad = true) { Pick(listOf("Off", "Low", "Medium", "High"), l.vol, "sound") { set("vol", it) } }
        Group("Table color", pad = true) {
            Row(Modifier.fillMaxWidth(), Arrangement.SpaceAround) {
                l.cols.forEach { o ->
                    Box(Modifier.size(48.dp).clip(CircleShape).clickable(role = Role.RadioButton) { set("col", o.id) }.testTag("col.${o.id}").semantics { contentDescription = o.name; selected = o.id == l.col }, Alignment.Center) {
                        Box(Modifier.size(40.dp).background(hex(o.color), CircleShape), Alignment.Center) { if (o.id == l.col) Icon(Ic.check, null, tint = Color.White) }
                    }
                }
            }
        }
        Group("Table design", pad = true) {
            Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) {
                l.surfs.forEach { s ->
                    One(s, s.id == l.surf, "surf", Modifier.weight(1f), { set("surf", s.id) }) {
                        Box(Modifier.fillMaxWidth().height(74.dp).clip(RoundedCornerShape(12.dp)).background(hex(l.cols.find { it.id == l.col }?.color ?: "#17707a"))) { shelf.pic("hartfordcitygames/img/surface-${s.id}.webp")?.let { Image(it, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) } }
                    }
                }
            }
        }
        Group("Card design", "Your photo stays on this phone. Only you see it.", true) {
            Grid(l.backs, 84.dp, 12.dp, 14.dp) { b, m ->
                val mine = b.id == "photo"
                One(b, b.id == l.back, "back", m, { if (mine && l.photo == null) choose() else set("back", b.id) }) {
                    val shape = RoundedCornerShape(10.dp)
                    val i = if (mine) l.photo else shelf.pic("hartfordcitygames/img/back-${b.id}.webp")
                    if (i != null) Image(i, null, Modifier.fillMaxWidth().aspectRatio(5f / 7).clip(shape), contentScale = ContentScale.FillBounds)
                    else Box(Modifier.fillMaxWidth().aspectRatio(5f / 7).drawBehind { drawRoundRect(Sand, cornerRadius = CornerRadius(10.dp.toPx()), style = Stroke(2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 5.dp.toPx())))) }, Alignment.Center) { Icon(Ic.add, null, tint = Pink) }
                }
            }
            if (l.photo != null) Row {
                TextButton(choose) { Text("Choose a different photo") }
                TextButton({ set("photo", "") }) { Text("Remove", color = Berry) }
            }
        }
        Group("Text size", "For Golf and Shanghai, like the table and the cards", true) { Pick(listOf("Normal", "Large", "Largest"), l.size, "size") { set("size", it) } }
        Group("Shanghai", pad = true) {
            Turn("Boxes for sets and runs", "Off leaves more room on the table", l.boxes) { set("boxes", it) }
            Turn("Hints", "Tells you when you can lay down", l.hints) { set("hints", it) }
            Text("Time to say “May I?”", style = Say.body)
            Pick(listOf("5 seconds", "10 seconds", "15 seconds"), listOf(5, 10, 15).indexOf(l.mayi), "mayi") { set("mayi", listOf(5, 10, 15)[it]) }
        }
    }
}

@Composable
private fun Turn(a: String, b: String, on: Boolean, set: (Boolean) -> Unit) = Row(Modifier.fillMaxWidth().clickable(role = Role.Switch) { set(!on) }, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
    Column(Modifier.weight(1f)) {
        Text(a, style = Say.body)
        Quiet(b)
    }
    Switch(on, null)
}

@Composable
private fun One(o: Chosen.One, on: Boolean, k: String, modifier: Modifier, set: () -> Unit, pic: @Composable () -> Unit) = Column(modifier.clip(RoundedCornerShape(14.dp)).clickable(role = Role.RadioButton, onClick = set).testTag("$k.${o.id}").semantics { selected = on }, Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally) {
    Box(Modifier.border(3.dp, if (on) Pink else Color.Transparent, RoundedCornerShape(14.dp)).padding(5.dp)) { pic() }
    Text(o.name, color = if (on) Pink else Ink, style = Say.small, textAlign = TextAlign.Center, maxLines = 2)
}

/** Not bigger than needed, and the right way up */
private fun open(c: android.content.Context, u: Uri): Bitmap? = try {
    if (Build.VERSION.SDK_INT >= 28) ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.contentResolver, u)) { d, info, _ ->
        d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val k = maxOf(1, maxOf(info.size.width, info.size.height) / 1600)
        d.setTargetSampleSize(k)
    } else {
        @Suppress("DEPRECATION")
        MediaStore.Images.Media.getBitmap(c.contentResolver, u)
    }
} catch (e: Exception) {
    null
}

/** Drag and zoom a photo into the shape of a card */
@Composable
private fun Crop(p: Shelf.Page, b: Bitmap, back: () -> Unit, done: (ByteArray) -> Unit) {
    var zoom by remember { mutableFloatStateOf(1f) }
    var move by remember { mutableStateOf(Offset.Zero) } // in cards: 1 is as wide as the card

    /** Where the photo is on a card of that size. It always covers all of it */
    fun place(w: Float, h: Float): RectF {
        val k = maxOf(w / b.width, h / b.height) * zoom
        val pw = b.width * k
        val ph = b.height * k
        val x = (move.x * w).coerceIn((w - pw) / 2, (pw - w) / 2)
        val y = (move.y * w).coerceIn((h - ph) / 2, (ph - h) / 2)
        return RectF((w - pw) / 2 + x, (h - ph) / 2 + y, (w + pw) / 2 + x, (h + ph) / 2 + y)
    }

    fun paint(c: Canvas, w: Float, h: Float) = c.drawBitmap(b, Matrix().apply { setRectToRect(RectF(0f, 0f, b.width.toFloat(), b.height.toFloat()), place(w, h), Matrix.ScaleToFit.FILL) }, Paint(Paint.FILTER_BITMAP_FLAG))
    androidx.activity.compose.BackHandler(onBack = back)
    Full("Fit your photo", p, back = back) {
        Text("Drag to move it. Pinch or use the slider to zoom.", color = Soft, style = Say.calm, textAlign = TextAlign.Center)
        Box(Modifier.size(220.dp, 308.dp).clip(RoundedCornerShape(18.dp)).background(Color.White).pointerInput(b) {
            detectTransformGestures { _, pan, z, _ ->
                zoom = (zoom * z).coerceIn(1f, 4f)
                val r = place(size.width.toFloat(), size.height.toFloat()) // without what went over the edge
                move = Offset((r.centerX() - size.width / 2f + pan.x) / size.width, (r.centerY() - size.height / 2f + pan.y) / size.width)
            }
        }.drawBehind { drawIntoCanvas { paint(it.nativeCanvas, size.width, size.height) } }.semantics { contentDescription = "Your photo" })
        Slider(zoom, { zoom = it }, Modifier.widthIn(max = 260.dp).semantics { contentDescription = "Zoom" }, valueRange = 1f..4f)
        Chunky("Use this photo", "usephoto") {
            // as big as the games want it, with the light line around it that all their cards have
            val out = Bitmap.createBitmap(360, 504, Bitmap.Config.ARGB_8888)
            val c = Canvas(out)
            c.drawColor(android.graphics.Color.WHITE)
            paint(c, 360f, 504f)
            c.drawRoundRect(7.2f, 7.2f, 352.8f, 496.8f, 36f, 36f, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 9f; color = 0xFFFFF6E3.toInt() })
            done(ByteArrayOutputStream().also { out.compress(Bitmap.CompressFormat.JPEG, 86, it) }.toByteArray())
        }
    }
}
