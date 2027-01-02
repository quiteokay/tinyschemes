package com.tinyschemes.app

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

/** Whatever slides up from the bottom */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalComposeUiApi::class)
@Composable
fun Sheets() {
    val shelf = LocalShelf.current
    var shown by remember { mutableStateOf<Shelf.Sheet?>(null) }
    val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    LaunchedEffect(shelf.sheet) {
        if (shelf.sheet == null && shown != null) state.hide()
        shown = shelf.sheet
    }
    val s = shown ?: return
    ModalBottomSheet({ shelf.show(null) }, Modifier.semantics { testTagsAsResourceId = true }, sheetState = state, containerColor = Cream, contentColor = Ink) {
        Box {
            Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(start = 24.dp, end = 24.dp, bottom = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Column(Modifier.widthIn(max = if (s is Shelf.Sheet.Invite) 560.dp else 460.dp).fillMaxWidth(), Arrangement.spacedBy(14.dp), Alignment.CenterHorizontally) {
                    when (s) {
                        Shelf.Sheet.Hello -> Player(true)
                        is Shelf.Sheet.OneGame -> OneGame(Game.named(s.g))
                        Shelf.Sheet.Join -> Join()
                        Shelf.Sheet.People -> People()
                        is Shelf.Sheet.OneFriend -> OneFriend(s.id)
                        is Shelf.Sheet.Invite -> Invite(s.who)
                        is Shelf.Sheet.Report -> Report(s.who)
                    }
                }
            }
            Note()
        }
    }
}

/** A place to type */
@Composable
fun Field(value: String, set: (String) -> Unit, hint: String, tag: String, modifier: Modifier = Modifier, lines: IntRange = 1..1, back: Color = Color.White, style: TextStyle = Say.body, keys: KeyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences), done: () -> Unit = {}) = TextField(
    value, set, modifier.fillMaxWidth().testTag(tag), textStyle = style, placeholder = { Text(hint, Modifier.fillMaxWidth(), style = style.copy(color = Soft)) }, singleLine = lines.last == 1, minLines = lines.first, maxLines = lines.last,
    keyboardOptions = keys, keyboardActions = KeyboardActions { done() }, shape = RoundedCornerShape(18.dp),
    colors = TextFieldDefaults.colors(focusedContainerColor = back, unfocusedContainerColor = back, disabledContainerColor = back, focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent, disabledIndicatorColor = Color.Transparent, cursorColor = Pink),
)

/** One game: what it is, and how you'd like to play */
@Composable
private fun ColumnScope.OneGame(g: Game) {
    val shelf = LocalShelf.current
    LaunchedEffect(shelf.on(g)) { // it went off while you were looking at it
        if (!shelf.on(g)) {
            shelf.show(null)
            shelf.say("${g.name} is taking a break.", 3500)
        }
    }
    Tile(g.id, Modifier.size(128.dp).clip(RoundedCornerShape(28.dp)))
    Heading(g.name, style = Say.huge.copy(textAlign = TextAlign.Center))
    Text(g.line, color = Soft, style = Say.calm, textAlign = TextAlign.Center)
    HowMany(g, Modifier.padding(bottom = 6.dp))
    if (g.alone) Chunky(if (g.computer) "Play against Tiny" else "Play alone", "alone") { shelf.play(g, true) }
    Chunky("Play with friends", "friends", plain = g.alone, enabled = !shelf.offline) { shelf.play(g, false) }
    Quiet(if (shelf.offline) "You need internet to play with friends." else "Friends you’ve played with see your table. Everyone else needs your invite or the code.", center = true)
    if (g.lesson) TextButton({ shelf.learn(g) }, Modifier.testTag("learn")) {
        Icon(Ic.school, null, Modifier.padding(end = 8.dp))
        Text("Tiny teaches you in 2 minutes")
    }
}

@Composable
private fun ColumnScope.Join() {
    val shelf = LocalShelf.current
    var code by remember { mutableStateOf("") }
    val typing = remember { FocusRequester() }
    Heading("Join with a code", style = Say.title)
    Text("Type the 4 letters from your friend’s phone.", color = Soft, style = Say.calm, textAlign = TextAlign.Center)
    val big = Say.huge.copy(fontSize = 44.sp, lineHeight = 52.sp, letterSpacing = 10.sp, textAlign = TextAlign.Center, color = Pink)
    Field(code, { c -> code = c.filter { it in 'a'..'z' || it in 'A'..'Z' }.take(4).uppercase(java.util.Locale.ROOT) }, "ABCD", "code", Modifier.focusRequester(typing).semantics { contentDescription = "Code" }, style = big,
        keys = KeyboardOptions(KeyboardCapitalization.Characters, autoCorrectEnabled = false, keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Go)) { shelf.join(code) }
    Chunky("Join", "go", enabled = code.length == 4) { shelf.join(code) }
    LaunchedEffect(Unit) { typing.requestFocus() }
}

/** Nickname and picture. It comes before your first table with friends, later it's a page of the profile */
@Composable
fun ColumnScope.Player(first: Boolean) {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    val me = shelf.now?.me ?: return
    val ready = shelf.now?.ready.orEmpty()
    var name by remember { mutableStateOf(me.name) }
    var a by remember { mutableStateOf(me.a) }
    var wrong by remember { mutableStateOf("") }
    val faces = remember(ready, me.a) { if (me.a.isEmpty() || me.a in ready) ready else listOf(me.a) + ready } // the ready ants, and first the one you have, if it's your own
    fun save(make: Boolean = false) {
        if (name.isBlank()) return
        run.launch {
            val r = shelf.go("me", "name" to name.trim(), "a" to a)
            if (r != "ok") wrong = if (r == "rude") "Please pick a friendlier name." else r
            else if (make) shelf.page("player", back = !first) else if (first) shelf.named() else shelf.close(Shelf.Page.Player)
        }
    }
    FacePic(a, 110.dp, ring = Color.White)
    if (first) Heading("Hello! Who’s playing?", style = Say.title)
    Column(Modifier.fillMaxWidth()) {
        Text("Nickname", Modifier.padding(start = 6.dp, bottom = 6.dp), Soft, style = Say.small)
        Field(name, { name = it.take(12); wrong = "" }, "Nickname", "name", style = Say.part.copy(textAlign = TextAlign.Center), keys = KeyboardOptions(KeyboardCapitalization.Words, autoCorrectEnabled = false, imeAction = ImeAction.Done)) { save() }
    }
    if (wrong.isNotEmpty()) Text(wrong, Modifier.testTag("wrong"), Pink, style = Say.sub)
    val one: @Composable (String, Modifier) -> Unit = { f, m ->
        Box(m, Alignment.Center) { FacePic(f, 66.dp, Modifier.clickable(role = Role.Button) { a = f }.semantics { contentDescription = "Picture ${faces.indexOf(f) + 1}"; selected = a == f }, if (a == f) Pink else Cream) }
    }
    if (first) Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), Arrangement.spacedBy(10.dp)) { faces.forEach { one(it, Modifier) } } // in one line: then the button below is on the screen on small phones too
    else Grid(faces, 62.dp, 10.dp, 10.dp, one)
    TextButton({ save(true) }, Modifier.testTag("make"), name.isNotBlank()) {
        Icon(Ic.palette, null, Modifier.padding(end = 8.dp))
        Text("Make your own: color, hat, face, and more")
    }
    if (shelf.hasTerms) Agree { if (first) shelf.read(Shelf.Page.Terms) else shelf.open(Shelf.Page.Terms) }
    Chunky(if (first) shelf.label else "Save", "save", enabled = name.isNotBlank()) { save() }
    Quiet("Players at your table see your nickname and picture. You don’t need an account.", center = true)
    if (first) TextButton({ shelf.read(Shelf.Page.Privacy) }, Modifier.testTag("privacy")) { Text("Privacy policy") }
}

/** Above the button, so it's read before the first table with others. The same words as on the website */
@Composable
private fun Agree(read: () -> Unit) = Text(
    buildAnnotatedString {
        append("By playing with others, you agree to our ")
        withStyle(SpanStyle(Pink, fontWeight = FontWeight.Bold)) { append("Terms") }
        append(".")
    },
    Modifier.clickable(role = Role.Button, onClick = read).testTag("agree").padding(6.dp, 8.dp), Soft, style = Say.small, textAlign = TextAlign.Center,
)

/** Who's at this table, with "Report" and "Hide player" for each of them */
@Composable
private fun ColumnScope.People() {
    Heading("Players", style = Say.title)
    LocalShelf.current.now?.game?.people.orEmpty().forEach { PersonRow(it) }
    Quiet("Hide a player, and you won’t see each other’s tables any more. They aren’t told.", center = true)
}

@Composable
fun PersonRow(p: Face) = Column(Modifier.fillMaxWidth().paper().padding(14.dp), Arrangement.spacedBy(10.dp)) {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
        FacePic(p.a, 44.dp)
        Text(p.name, style = Say.head)
    }
    PersonButtons(p)
}

@Composable
private fun Small(text: String, icon: ImageVector, tag: String, onClick: () -> Unit) = OutlinedButton(onClick, Modifier.testTag(tag)) {
    Icon(icon, null, Modifier.padding(end = 6.dp).size(18.dp))
    Text(text)
}

/** "Report" and "Hide player" */
@Composable
fun PersonButtons(p: Face) {
    val shelf = LocalShelf.current
    var sure by remember { mutableStateOf(false) }
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Small("Report", Ic.flag, "report") { shelf.show(Shelf.Sheet.Report(p)) }
        Small("Hide player", Ic.hidden, "hide") { sure = true }
    }
    if (sure) Sure("Hide ${p.name}?", "You won’t see each other’s tables any more. If you’re at a table together, you leave it.", "Hide player", { sure = false }) { shelf.hide(p) }
}

/** Asks before something that can't simply be undone */
@Composable
fun Sure(title: String, text: String, yes: String, close: () -> Unit, no: String = "Cancel", go: () -> Unit) = AlertDialog(
    close, { TextButton({ close(); go() }) { Text(yes, color = Berry) } }, dismissButton = { TextButton(close) { Text(no) } }, title = { Text(title, style = Say.part) }, text = { Text(text, style = Say.calm) },
)

@Composable
private fun ColumnScope.Report(p: Face) {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    var why by remember { mutableStateOf("") }
    var text by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var wrong by remember { mutableStateOf("") }
    Heading("Report ${p.name}", style = Say.title)
    Text("What’s wrong?", Modifier.fillMaxWidth(), Soft, style = Say.sub)
    Column(Modifier.fillMaxWidth().paper()) {
        listOf("A rude name", "Rude words", "A rude drawing", "Spoils the game on purpose", "Something else").forEach { r ->
            Row(Modifier.fillMaxWidth().clickable(role = Role.RadioButton) { why = r }.testTag("why.$r").semantics { selected = why == r }.padding(horizontal = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                RadioButton(why == r, null, Modifier.padding(12.dp))
                Text(r, style = Say.body)
            }
        }
    }
    Field(text, { text = it.take(400) }, "Tell us more, if you like", "more", lines = 2..5)
    Chunky("Send", "send", enabled = why.isNotEmpty() && !sending) {
        sending = true
        run.launch {
            val r = shelf.report(p, why, text)
            sending = false
            if (r != "ok") { wrong = r; return@launch }
            shelf.show(null)
            shelf.say("Thank you. We’ll look at it.", 3500)
        }
    }
    if (wrong.isNotEmpty()) Text(wrong, color = Pink, style = Say.sub) else Quiet("We get an email and take a look. ${p.name} is hidden for you right away, and isn’t told.", center = true)
}

/** One friend: invite, favorite, hide or report */
@Composable
private fun ColumnScope.OneFriend(id: String) {
    val shelf = LocalShelf.current
    var last by remember { mutableStateOf<Friend?>(null) } // still here for a moment when somebody has just been hidden
    val f = shelf.friend(id)
    LaunchedEffect(f) { if (f != null) last = f else if (last != null) shelf.show(null) }
    val x = f ?: last ?: return
    FacePic(x.face.a, 110.dp, ring = Color.White)
    Heading(x.face.name, style = Say.huge)
    if (x.days > 0) Text("Days together: ${x.days}", color = Soft, style = Say.head)
    Chunky("Invite to a game", "invite.friend", enabled = !shelf.offline) { shelf.show(Shelf.Sheet.Invite(listOf(id))) }
    Chunky(if (x.fav) "Favorite" else "Add to favorites", "star", plain = true, icon = if (x.fav) Ic.star else Ic.starLine) { shelf.star(x) }
    Spacer(Modifier.height(4.dp))
    PersonButtons(x.face)
}

/** Which game? Only those that fit so many people, or all of them if it isn't for somebody on your list. Then the table opens, and the share sheet with the invitation */
@Composable
private fun ColumnScope.Invite(who: List<String>) {
    val shelf = LocalShelf.current
    val faces = who.mapNotNull { shelf.friend(it)?.face }
    Heading(if (who.isEmpty()) "Play with a friend" else "What do you want to play?", style = Say.title.copy(textAlign = TextAlign.Center))
    if (faces.isNotEmpty()) Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
        Pile(faces)
        Text("With " + faces.map { it.name }.spoken(), color = Soft, style = Say.head)
    }
    if (who.isEmpty()) {
        Text("Pick a game. Then you send your friend the link.", color = Soft, style = Say.calm, textAlign = TextAlign.Center)
        val (slow, quick) = Game.pair.filter(shelf::on).partition { it.waits }
        if (slow.isNotEmpty()) {
            Part("Take turns, even days apart", Ic.clock)
            Choice(slow, true)
        }
        if (quick.isNotEmpty()) {
            Part("Play at the same time", Ic.people)
            Choice(quick, true)
        }
    } else Choice(Game.all.filter { it.fits(who.size + 1) && shelf.on(it) }, false)
}

@Composable
private fun Part(t: String, i: ImageVector) = Row(Modifier.fillMaxWidth().padding(top = 4.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
    Icon(i, null, Modifier.size(20.dp), Ink)
    Heading(t, style = Say.head)
}

@Composable
private fun Choice(list: List<Game>, empty: Boolean) {
    val shelf = LocalShelf.current
    Grid(list, 96.dp, 12.dp, 16.dp) { g, m ->
        Column(m.clip(RoundedCornerShape(20.dp)).clickable(role = Role.Button) { shelf.invite(g, empty) }.testTag("with.${g.id}"), Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally) {
            Tile(g.id, Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)))
            Text(g.name, Modifier.padding(bottom = 4.dp), style = Say.tiny.copy(fontSize = 13.sp), textAlign = TextAlign.Center, maxLines = 2)
        }
    }
}
