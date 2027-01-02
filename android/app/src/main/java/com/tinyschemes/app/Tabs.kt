package com.tinyschemes.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import kotlinx.coroutines.launch

/** A tab that scrolls, not too wide on tablets */
@Composable
private fun Scroll(room: PaddingValues, wide: Dp = 760.dp, gap: Dp = 18.dp, content: @Composable ColumnScope.() -> Unit) = Box(Modifier.fillMaxSize().background(Cream).padding(room)) {
    val shelf = LocalShelf.current
    val at = rememberScrollState()
    val came = remember { shelf.ups }
    LaunchedEffect(shelf.ups) { if (shelf.ups != came) at.animateScrollTo(0) } // the tab you're on already, tapped once more
    Box(Modifier.fillMaxSize().verticalScroll(at), Alignment.TopCenter) { Body(wide, gap, content) }
}

@Composable
private fun Body(wide: Dp, gap: Dp, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.widthIn(max = wide).fillMaxWidth().padding(start = 18.dp, end = 18.dp, top = 10.dp, bottom = 32.dp), Arrangement.spacedBy(gap), content = content)
}

/** Your picture in the corner, on every tab. Behind it: name, picture, account and settings */
@Composable
private fun Corner() {
    val shelf = LocalShelf.current
    FacePic(shelf.now?.me?.a.orEmpty(), 50.dp, Modifier.clickable(role = Role.Button) { shelf.open(Shelf.Page.Profile) }.testTag("me").semantics { contentDescription = "Profile, " + shelf.now?.me?.name.orEmpty() }, Color.White)
}

@Composable
private fun Top(text: String) = Row(verticalAlignment = Alignment.CenterVertically) {
    Heading(text, Modifier.weight(1f).padding(end = 8.dp), Say.title)
    Corner()
}

/** As many next to each other as fit */
@Composable
fun <T> Grid(items: List<T>, least: Dp, across: Dp, down: Dp, cell: @Composable (T, Modifier) -> Unit) = BoxWithConstraints(Modifier.fillMaxWidth()) {
    val n = ((maxWidth + across) / (least + across)).toInt().coerceAtLeast(1)
    Column(verticalArrangement = Arrangement.spacedBy(down)) {
        items.chunked(n).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(across)) {
                row.forEach { cell(it, Modifier.weight(1f)) }
                repeat(n - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

// ---------------------------------------------------------------- Home

@Composable
fun HomeTab(room: PaddingValues) = Scroll(room, gap = 20.dp) {
    val shelf = LocalShelf.current
    val n = shelf.now
    Row(verticalAlignment = Alignment.CenterVertically) {
        Image(painterResource(R.drawable.ant_mark), null, Modifier.height(46.dp))
        Box(Modifier.weight(1f).padding(horizontal = 10.dp)) { Image(painterResource(R.drawable.splash_logo), "TinySchemes", Modifier.height(40.dp), Alignment.CenterStart) }
        Corner()
    }
    if (shelf.offline) Row(Modifier.testTag("offline"), verticalAlignment = Alignment.CenterVertically) {
        Icon(Ic.offline, null, Modifier.padding(end = 10.dp).size(20.dp), Soft)
        Text("No internet right now. You can still play alone.", color = Soft, style = Say.sub)
    }
    n?.notice?.let { NoticeCard(it) }
    if (shelf.older) n?.older?.let { OlderCard(it) }
    if (n?.fresh == true) QuickStart()
    if (shelf.cards.isNotEmpty()) {
        Heading("Keep playing")
        shelf.cards.forEach { WaitingRow(it) }
    }
    if (shelf.open.isNotEmpty()) {
        Heading("Friends are waiting")
        shelf.open.forEach { InvitationRow(it) }
    }
    n?.rate?.let { RateCard(it) }
    Row(Modifier.fillMaxWidth().paper().clickable(role = Role.Button) { shelf.show(Shelf.Sheet.Join) }.testTag("join").padding(16.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
        Icon(Ic.mail, null, tint = Pink)
        Column(Modifier.weight(1f)) {
            Text("Join with a code", style = Say.head)
            Quiet("A friend has a table? Type its 4 letters.")
        }
        Icon(Ic.next, null, tint = Sand)
    }
    // Up to six games you haven't tried yet. Until you've met a friend here, those you can play alone come first
    val alone = shelf.friends.isEmpty() && n?.met.isNullOrEmpty()
    val new = (if (alone) Game.solo else Game.first).filter { it.id !in n?.played.orEmpty() && !(n?.fresh == true && it.id == "golf") && shelf.on(it) }.take(6)
    if (new.isNotEmpty()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Heading("New to you", Modifier.weight(1f))
            TextButton({ shelf.go(Shelf.Tab.PLAY) }, Modifier.testTag("all")) { Text("All games", style = Say.sub.copy(fontWeight = Say.body.fontWeight)) }
        }
        Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(14.dp)) { new.forEach { g -> GameTile(g, "new.${g.id}", Modifier.width(146.dp)) } }
    }
    if (n?.fresh == false) Chunky("Invite a friend", "invite", Modifier.align(Alignment.CenterHorizontally).widthIn(max = 460.dp), enabled = !shelf.offline, icon = Ic.addPerson) { shelf.show(Shelf.Sheet.Invite(emptyList())) } // somebody new has "Play with a friend" at the top
}

/** Something everybody should know right now. Only ever plain text */
@Composable
private fun NoticeCard(s: Notice) {
    val shelf = LocalShelf.current
    Row(Modifier.fillMaxWidth().paper(Butter).testTag("say").padding(start = 16.dp, top = 6.dp, end = 4.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(s.text, Modifier.weight(1f).padding(vertical = 8.dp), style = Say.head)
        IconButton(shelf::unsay, Modifier.testTag("unsay")) { Icon(Ic.close, "Close", Modifier.size(20.dp), Soft) }
    }
}

/** There's a newer version in the store. Nobody has to: everything goes on working */
@Composable
private fun OlderCard(o: Older) {
    val shelf = LocalShelf.current
    val c = LocalContext.current
    Column(Modifier.fillMaxWidth().paper().testTag("older").padding(start = 16.dp, top = 6.dp, end = 4.dp, bottom = 16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("There’s a new version", Modifier.weight(1f), style = Say.head)
            IconButton({ shelf.older = false }, Modifier.testTag("unolder")) { Icon(Ic.close, "Close", Modifier.size(20.dp), Soft) }
        }
        Quiet("Update TinySchemes to get the newest games and fixes.", Modifier.padding(end = 12.dp))
        o.store?.let { url -> Chunky("Update", "update", Modifier.padding(top = 14.dp, end = 12.dp)) { Games.away(c, url.toUri()) } }
    }
}

/** For somebody new: straight into a first game, alone or with a friend. It goes away once a game has begun */
@Composable
private fun ColumnScope.QuickStart() {
    val shelf = LocalShelf.current
    val n = shelf.now ?: return
    Column(Modifier.align(Alignment.CenterHorizontally).widthIn(max = 460.dp), Arrangement.spacedBy(16.dp)) {
        if (shelf.on("golf")) Chunky("quick.tiny", shelf::quick) {
            Box(Modifier.size(74.dp).background(Color.White, CircleShape), Alignment.Center) { Image(painterResource(R.drawable.ant_mark), null, Modifier.size(54.dp)) }
            QuickText("Play Tiny", if (n.taught) "Three quick holes of Golf" else "Learn Golf in 2 minutes, then play three quick holes")
        }
        Chunky("quick.friend", { shelf.show(Shelf.Sheet.Invite(emptyList())) }, plain = true, enabled = !shelf.offline) {
            Box(Modifier.size(74.dp, 70.dp), Alignment.Center) {
                FacePic(n.me.a, 50.dp, Modifier.offset((-12).dp, (-9).dp))
                FacePic(n.ready.drop(3).firstOrNull { it != n.me.a }.orEmpty(), 54.dp, Modifier.offset(12.dp, 9.dp), Color.White)
            }
            QuickText("Play with a friend", "Pick a game and send a link")
        }
    }
}

@Composable
private fun androidx.compose.foundation.layout.RowScope.QuickText(title: String, line: String) = Column(Modifier.weight(1f).padding(start = 14.dp)) {
    Text(title, style = Say.part)
    Text(line, style = Say.sub)
}

/** One to three stars for the last game, and a note if they like. Only Anthony sees them */
@Composable
private fun RateCard(r: Rate) {
    val shelf = LocalShelf.current
    val run = rememberCoroutineScope()
    var text by remember(r.g) { mutableStateOf("") }
    var sending by remember(r.g) { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth().paper().padding(16.dp), Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Tile(r.g, Modifier.size(64.dp).clip(RoundedCornerShape(14.dp)))
            Column(Modifier.weight(1f)) {
                Text("How was ${Game.named(r.g).name}?", style = Say.head)
                Row(Modifier.offset(x = (-10).dp)) {
                    (1..3).forEach { i ->
                        IconButton({ run.launch { shelf.go("rate", "n" to i) } }, Modifier.testTag("star.$i").semantics { selected = r.stars == i }) { Icon(if (r.stars >= i) Ic.star else Ic.starLine, if (i == 1) "1 star" else "$i stars", Modifier.size(30.dp), if (r.stars >= i) Pink else Soft) }
                    }
                }
            }
            IconButton({ run.launch { shelf.go("unrate") } }, Modifier.testTag("unrate")) { Icon(Ic.close, "Close", Modifier.size(20.dp), Soft) }
        }
        if (r.stars > 0) {
            Field(text, { text = it.take(500) }, "Want to add anything? (optional)", "ratetext", lines = 2..5, back = Cream)
            Chunky("Done", "rated", enabled = !sending) {
                sending = true
                run.launch {
                    val a = shelf.go("rated", "text" to text)
                    sending = false
                    shelf.say(if (a == "ok") "Thank you!" else a)
                }
            }
            Quiet("Only we see this. The other players don’t.", Modifier.fillMaxWidth(), true)
        }
    }
}

@Composable
fun GameTile(g: Game, tag: String, modifier: Modifier = Modifier) {
    val shelf = LocalShelf.current
    Column(modifier.paper().clickable(role = Role.Button) { shelf.show(Shelf.Sheet.OneGame(g.id)) }.testTag(tag)) {
        Tile(g.id, Modifier.fillMaxWidth())
        Column(Modifier.padding(12.dp, 10.dp), Arrangement.spacedBy(4.dp)) {
            Text(g.name, style = Say.head, minLines = 2, maxLines = 2, overflow = TextOverflow.Ellipsis)
            HowMany(g)
        }
    }
}

/** "2–8", and a clock if the game waits for you */
@Composable
fun HowMany(g: Game, modifier: Modifier = Modifier) {
    val two = g.seats.first == g.seats.last
    val said = (if (two) "Two players" else "${g.seats.first} to ${g.seats.last} players") + if (g.waits) ", waits for you" else ""
    Row(modifier.clearAndSetSemantics { contentDescription = said }, Arrangement.spacedBy(4.dp), Alignment.CenterVertically) {
        Icon(Ic.person, null, Modifier.size(15.dp), Sea)
        Text(if (two) "${g.seats.first}" else "${g.seats.first}–${g.seats.last}", color = Sea, style = Say.tiny.copy(fontSize = Say.small.fontSize))
        if (g.waits) Icon(Ic.clock, null, Modifier.padding(start = 5.dp).size(15.dp), Sea)
    }
}

/** A friend's table. One tap, and you sit there */
@Composable
private fun InvitationRow(t: Invitation) {
    val shelf = LocalShelf.current
    Row(Modifier.fillMaxWidth().paper(Butter).padding(14.dp, 12.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
        FacePic(t.with.firstOrNull()?.a.orEmpty(), 52.dp)
        Column(Modifier.weight(1f)) {
            Text(Game.named(t.g).name, style = Say.head)
            OneLine("With " + t.with.map { it.name }.spoken(), Say.sub, Soft)
        }
        Pill("Join", "open.${t.g}") { shelf.join(t.code) }
    }
}

/** A game under way */
@Composable
private fun WaitingRow(c: Waiting) {
    val shelf = LocalShelf.current
    var menu by remember { mutableStateOf(false) }
    val where = when (c.g) {
        "golf" -> "Hole ${maxOf(1, c.at)} of ${c.of}"
        "shanghai" -> "Round ${maxOf(1, c.at)} of ${c.of}"
        else -> if (c.over) "It’s over. See who won" else c.name
    }
    Row(Modifier.fillMaxWidth().paper().clickable(role = Role.Button) { shelf.open(c) }.testTag("card.${c.g}").padding(start = 12.dp, top = 12.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Tile(c.g, Modifier.size(58.dp).clip(RoundedCornerShape(14.dp)))
        Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
            Text(Game.named(c.g).name, style = Say.head)
            if (c.with.isNotEmpty()) OneLine("With " + c.with.map { it.name }.spoken(), Say.sub, Soft)
            if (where.isNotEmpty()) OneLine(where, Say.small, Soft)
        }
        if (c.turn && !c.over) Text("Your turn", Modifier.background(Gold, CircleShape).padding(10.dp, 6.dp), style = Say.tiny)
        Box {
            IconButton({ menu = true }, Modifier.testTag("more.${c.g}")) { Icon(Ic.more, "More", tint = Soft) }
            DropdownMenu(menu, { menu = false }, containerColor = Color.White) { DropdownMenuItem({ Text("Take it off this list") }, { menu = false; shelf.drop(c) }, leadingIcon = { Icon(Ic.close, null) }) }
        }
    }
}

// ---------------------------------------------------------------- Play

/** All games: how many are you, and do you have time? */
@Composable
fun PlayTab(room: PaddingValues) = Scroll(room) {
    val shelf = LocalShelf.current
    var many by remember { mutableIntStateOf(0) } // not kept: a forgotten filter hides games the next time
    var slow by remember { mutableStateOf(false) }
    Top("How many are playing?")
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(6.dp)) {
        (1..8).forEach { n ->
            val on = many == n
            Box(Modifier.weight(1f).height(48.dp).paper(if (on) Sea else Color.White, RoundedCornerShape(14.dp)).clickable(role = Role.Button) { many = if (on) 0 else n }.testTag("many.$n").semantics { selected = on }, Alignment.Center) { Text("$n", color = if (on) Color.White else Ink, style = Say.part.copy(fontSize = Say.head.fontSize)) }
        }
    }
    val c = if (slow) Color.White else Ink
    Row(Modifier.fillMaxWidth().paper(if (slow) Sea else Color.White).clickable(role = Role.Button) { slow = !slow }.testTag("slow").semantics { selected = slow }.padding(16.dp, 11.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        Icon(Ic.clock, null, tint = if (slow) Color.White else Sea)
        Column {
            Text("Take your time", color = c, style = Say.head)
            Text("These games wait for you, even for days", color = c, style = Say.small)
        }
    }
    Game.rows.forEach { row ->
        val games = row.games.filter { (many == 0 || it.fits(many)) && (!slow || it.waits) && shelf.on(it) }
        if (games.isNotEmpty()) {
            Heading(row.name, Modifier.padding(top = 6.dp))
            Grid(games, 150.dp, 16.dp, 20.dp) { g, m -> GameTile(g, "game.${g.id}", m) }
        }
    }
}

// ---------------------------------------------------------------- Friends

/** The people you've played with. Nobody else is ever suggested here */
@Composable
fun FriendsTab(room: PaddingValues) = Scroll(room, 600.dp) {
    val shelf = LocalShelf.current
    LaunchedEffect(Unit) { shelf.lookForFriends() }
    Top("Friends")
    if (shelf.friends.isEmpty()) {
        Column(Modifier.align(Alignment.CenterHorizontally).widthIn(max = 340.dp).padding(top = 70.dp), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally) {
            Image(painterResource(R.drawable.ant_mark), null, Modifier.height(120.dp))
            Text("Play with someone, and you find them here again.", style = Say.part, textAlign = TextAlign.Center)
            Chunky("Play with a friend", "pick", enabled = !shelf.offline) { shelf.show(Shelf.Sheet.Invite(emptyList())) }
        }
        return@Scroll
    }
    Column(Modifier.fillMaxWidth().paper()) {
        shelf.friends.forEachIndexed { i, f ->
            if (i > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp))
            Somebody("friend", { shelf.show(Shelf.Sheet.OneFriend(f.id)) }, listOf(f.id), {
                Box {
                    FacePic(f.face.a, 52.dp)
                    if (f.fav) Icon(Ic.star, "Favorite", Modifier.align(Alignment.BottomEnd).offset(4.dp, 2.dp).background(Color.White, CircleShape).padding(1.dp).size(19.dp), Gold)
                }
            }, f.face.name, if (f.days > 0) "Days together: ${f.days}" else "")
        }
    }
    Heading("Groups", Modifier.padding(top = 6.dp))
    Column(Modifier.fillMaxWidth().paper()) {
        shelf.crews.forEach { c ->
            val who = c.members.mapNotNull { shelf.friend(it)?.face }
            Somebody("group", { shelf.open(Shelf.Page.Group(c.id)) }, c.members, { Pile(who) }, c.name, who.map { it.name }.spoken())
            HorizontalDivider(Modifier.padding(horizontal = 14.dp))
        }
        Row(Modifier.fillMaxWidth().clickable(role = Role.Button) { shelf.open(Shelf.Page.Group(null)) }.testTag("newgroup").defaultMinSize(minHeight = 58.dp).padding(horizontal = 14.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
            Icon(Ic.add, null, tint = Pink)
            Text("New group", color = Pink, style = Say.head)
        }
    }
}

@Composable
private fun Somebody(tag: String, tap: () -> Unit, invite: List<String>, pic: @Composable () -> Unit, name: String, line: String) {
    val shelf = LocalShelf.current
    Row(Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = tap).testTag(tag).padding(14.dp, 10.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        pic()
        Column(Modifier.weight(1f)) {
            Text(name, style = Say.head)
            if (line.isNotEmpty()) OneLine(line, Say.small, Soft)
        }
        Pill("Invite", "$tag.invite", !shelf.offline) { shelf.show(Shelf.Sheet.Invite(invite)) }
    }
}

// ---------------------------------------------------------------- Scores

@Composable
fun ScoresTab(room: PaddingValues) = Scroll(room, 600.dp) {
    val s = LocalShelf.current.scores
    Top("Scores")
    Heading("Your best")
    Column(Modifier.fillMaxWidth().paper().padding(14.dp, 6.dp)) {
        if (s.all.games.isEmpty()) Text("Finish a game, and it shows up here.", Modifier.padding(vertical = 10.dp), Soft, style = Say.calm)
        Game.all.forEach { g ->
            val x = s.all.games[g.id] ?: return@forEach
            Line({ Tile(g.id, Modifier.size(46.dp).clip(RoundedCornerShape(11.dp))) }, g.name, "Played ${x.played}, won ${x.won}") {
                if (x.best != null) Column(horizontalAlignment = Alignment.End) {
                    Text("${x.best}", color = Pink, style = Say.part)
                    Text(g.bestName, color = Soft, style = Say.small)
                }
            }
        }
    }
    Heading("Medals")
    Column(Modifier.fillMaxWidth().paper().padding(14.dp, 6.dp)) {
        Scores.medals.forEach { m ->
            val p = s.progress(m.id)
            Line({ Badge(m.icon, p == 1f) }, m.name, m.line) { if (p == 1f) Icon(Ic.checked, "Done", tint = Pink) else if (p > 0) Text("${(p * 100).toInt()}%", color = Soft, style = Say.small) }
        }
    }
    Quiet("Your scores and medals stay on this phone.", Modifier.fillMaxWidth(), true)
}

@Composable
private fun Badge(i: ImageVector, on: Boolean) = Box(Modifier.size(46.dp).background(if (on) Gold else Cream, CircleShape), Alignment.Center) { Icon(i, null, tint = if (on) Ink else Sand) }

@Composable
private fun Line(pic: @Composable () -> Unit, name: String, line: String, end: @Composable () -> Unit) = Row(Modifier.fillMaxWidth().semantics(true) {}.padding(vertical = 8.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
    pic()
    Column(Modifier.weight(1f)) {
        Text(name, style = Say.head)
        Quiet(line)
    }
    end()
}
