package com.tinyschemes.app

import android.app.Application
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import java.io.IOException
import java.util.Locale
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/** What the whole app knows: what the games are doing right now, which sheet or page is open, who is hidden. The same as Shelf.swift on the iPhone */
class Shelf(private val app: Application) {
    /** Slides up from the bottom */
    sealed interface Sheet {
        /** Before your first table with friends: who are you? */
        data object Hello : Sheet
        data class OneGame(val g: String) : Sheet
        data object Join : Sheet
        data object People : Sheet
        data class OneFriend(val id: String) : Sheet
        data class Invite(val who: List<String>) : Sheet
        data class Report(val who: Face) : Sheet
    }

    /** Fills the screen, with an arrow back at the top */
    sealed interface Page {
        data object Profile : Page
        data object Player : Page
        data object Account : Page
        data object Looks : Page
        data object Players : Page
        data object Feedback : Page
        data object Privacy : Page
        data object Terms : Page
        data class Group(val id: Int?) : Page
    }

    enum class Tab { HOME, PLAY, FRIENDS, SCORES }

    var now by mutableStateOf<Now?>(null)
        private set
    var sheet by mutableStateOf<Sheet?>(null)
        private set
    val pages = mutableStateListOf<Page>()
    var tab by mutableStateOf(Tab.HOME)
        private set

    /** How often somebody tapped the tab they were on: then it scrolls up */
    var ups by mutableIntStateOf(0)
        private set
    var note by mutableStateOf<String?>(null)
        private set
    var busy by mutableStateOf(false)
        private set
    var question by mutableStateOf<Games.Question?>(null)
        private set

    /** What the button under the nickname says */
    var label = OPEN
        private set

    /** The ants people made themselves. They are drawings, so the games send a picture of each one they come across (appInk in src/app.js) */
    val ants = mutableStateMapOf<String, ImageBitmap>()
    private val pics = HashMap<String, ImageBitmap?>()

    private val run = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    val scores = Scores(app)
    private var notes: Job? = null

    /** What you wanted to do when we asked for your nickname */
    private var next: (() -> Unit)? = null

    private var asked: (() -> Unit)? = null

    /** Is the Profile open again when one of the games' own pages closes? */
    private var after = false
    val games = Games(app, ::hear, { question = it }, { open(if (it && hasTerms) Page.Terms else Page.Privacy) })

    val home get() = now?.home ?: true
    val offline get() = now?.offline ?: false
    val fromProfile get() = after

    /** The games that wait, without those with somebody you hid */
    val cards: List<Waiting> get() = now?.let { n -> val gone = n.hidden.map { it.id }.toSet(); n.cards.filter { c -> c.with.none { it.id in gone } } }.orEmpty()
    val open: List<Invitation> get() = now?.open.orEmpty().filter { on(it.g) }

    /** Anthony can give a game a break, for everybody. Games under way go on */
    fun on(g: String) = g !in now?.off.orEmpty()
    fun on(g: Game) = on(g.id)

    /** "There's a new version", until somebody closes it. It's back when the app starts again */
    var older by mutableStateOf(true)
    val friends: List<Friend> get() = now?.friends.orEmpty()

    /** Groups with somebody in them who's still on your list */
    val crews: List<Crew> get() = now?.crews.orEmpty().filter { it.members.isNotEmpty() }

    fun friend(id: String) = friends.find { it.id == id }

    // ---- what the games tell us

    private fun hear(t: String, o: JSONObject) {
        when (t) {
            "state" -> {
                val n = Now(o)
                val was = now
                if (n == was) return
                now = n
                if (n.home != was?.home) busy = false
                if (was == null) {
                    next?.let { go -> next = null; friendly(JOIN, go) } // a link opened the app
                } else if (n.home && !was.home && n.picked && next != null) {
                    named() // back from the page to build your ant
                } else if (n.home && !was.home && after) {
                    after = false
                    open(Page.Profile)
                }
            }
            "toast" -> say(o.text("m"), maxOf(1500, o.optInt("ms")).toLong())
            "ant" -> try {
                val d = Base64.decode(o.text("png"), Base64.DEFAULT)
                BitmapFactory.decodeByteArray(d, 0, d.size)?.let { ants[o.text("a")] = it.asImageBitmap() }
            } catch (e: IllegalArgumentException) {
                // no picture then: the yellow circle with an ant stays
            }
            "result" -> scores.add(o)
            "share" -> share(o.text("text"))
            "buzz" -> games.view?.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY)
            "erased" -> forget()
            "withf" -> show(Sheet.Invite(emptyList())) // "Play with a friend" after the first game
            "out" -> now = null // logged out: the next thing we hear comes from somebody new
        }
    }

    // ---- sheets and pages

    fun go(t: Tab) { if (t == tab) ups++ else tab = t }

    fun show(s: Sheet?) {
        if (s != Sheet.Hello) next = null // closed without a nickname: nothing happens
        sheet = s
    }

    fun open(p: Page) {
        show(null)
        if (pages.lastOrNull() != p) pages.add(p)
    }

    fun close(p: Page) {
        if (pages.lastOrNull() != p) return
        pages.removeAt(pages.lastIndex)
        val go = asked ?: return
        asked = null
        show(Sheet.Hello)
        next = go
    }

    /** The privacy policy or the terms, from the question for your nickname. Closing it comes back there */
    fun read(p: Page) {
        asked = next ?: {}
        open(p)
    }

    fun answer(q: Games.Question, yes: Boolean) {
        if (question === q) question = null
        q.answer(yes)
    }

    // ---- what the start screen asks for

    fun play(g: Game, alone: Boolean) {
        show(null)
        val go = { ask("new", "g" to g.id, "alone" to alone) }
        if (alone) go() else friendly(OPEN, go)
    }

    /** The first game for somebody new: Tiny teaches Golf, then three holes against Tiny */
    fun quick() = ask("quick")

    /** Other people are about to see you: asks for your nickname first, if you haven't picked one */
    private fun friendly(what: String, go: () -> Unit) {
        if (now?.picked == true) return go()
        label = what
        if (now != null) show(Sheet.Hello)
        next = go
    }

    /** You have a nickname now: on with what you wanted to do */
    fun named() {
        val go = next
        show(null)
        go?.invoke()
    }

    fun open(c: Waiting) = ask("card", c.key())

    /** The tutorial on its own, without a table. Works without internet */
    fun learn(g: Game) {
        show(null)
        ask("learn", "g" to g.id)
    }

    /** Opens a table, and then the share sheet with the invitation. empty: without Tiny, because a friend is coming */
    fun invite(g: Game, empty: Boolean) {
        show(null)
        friendly(OPEN) { ask("invite", "g" to g.id, "empty" to empty) }
    }

    fun star(f: Friend) = tell("fav", "k" to f.id)

    /** A new group (id: null), a changed one, or one without members: that deletes it */
    fun save(id: Int?, name: String, members: List<String>) = tell("group", "i" to (id ?: -1), "n" to name, "m" to JSONArray(members))

    fun lookForFriends() = tell("friends")

    /** Puts the message away. The games remember it, until there is another one */
    fun unsay() = tell("unsay")

    fun drop(c: Waiting) { run.launch { games.go("drop", c.key()) } }

    fun join(code: String) {
        val c = code.uppercase(Locale.ROOT).filter { it in 'A'..'Z' }.take(4)
        if (c.length < 4) return
        show(null)
        friendly(JOIN) { ask("join", "code" to c) }
    }

    /** A link to tinyschemes.com. With ?t=CODE it's an invite, without it just opens the app */
    fun open(u: Uri) {
        if (u.isHierarchical) u.getQueryParameter("t")?.let { pages.clear(); join(it) }
    }

    fun goHome() = tell("home")

    /** The games' own pages ("player", "rates") and the button in the bar ("gear") */
    fun page(which: String, back: Boolean = false) {
        val go = next
        show(null)
        next = go // building an ant on the way to a table
        pages.clear()
        after = back
        tell(which)
    }

    private fun ask(what: String, vararg o: Pair<String, Any>) = ask(what, with(o))

    private fun ask(what: String, o: JSONObject) {
        busy = true
        pages.clear()
        run.launch {
            val r = games.go(what, o)
            if (r != "ok") say(r, 3000)
            delay(5000) // looking for a table takes a moment
            busy = false
        }
    }

    private fun tell(what: String, vararg o: Pair<String, Any>) { run.launch { games.go(what, with(o)) } }

    suspend fun go(what: String, vararg o: Pair<String, Any>): String = games.go(what, with(o))

    private fun with(o: Array<out Pair<String, Any>>) = JSONObject().apply { o.forEach { (k, v) -> put(k, v) } }

    fun say(text: String, ms: Long = 2600) {
        busy = false
        note = text
        notes?.cancel()
        notes = run.launch {
            delay(ms)
            note = null
        }
    }

    // ---- other people

    /** Neither of you sees the other's tables any more. If you're at one together, you leave it */
    fun hide(p: Face) {
        run.launch {
            val r = go("hide", "k" to p.id, "on" to true)
            if (r != "ok") return@launch say(r, 3000)
            leave(p)
            say("${p.name} is hidden.")
        }
    }

    private suspend fun leave(p: Face) {
        if (now?.game?.people?.any { it.id == p.id } == true) {
            show(null)
            games.go("home")
        }
        now?.cards?.filter { c -> c.with.any { it.id == p.id } }?.forEach { games.go("drop", it.key()) }
    }

    fun unhide(p: Face) {
        run.launch {
            val r = go("hide", "k" to p.id, "on" to false)
            if (r != "ok") say(r, 3000)
        }
    }

    /** Sends us an email, and hides them too. Answers "ok" or what went wrong */
    suspend fun report(p: Face, why: String, text: String): String {
        val r = go("report", "k" to p.id, "name" to p.name, "why" to why, "text" to text.take(400), "code" to now?.game?.code.orEmpty(), "g" to now?.game?.g.orEmpty())
        if (r == "ok") leave(p)
        return r
    }

    // ---- the rest

    fun sleep() = tell("sleep")

    fun wake() { if (now != null) tell("wake") }

    private fun forget() {
        scores.forget()
        show(null)
        pages.clear()
        now = null
        after = false
        tab = Tab.HOME
    }

    private fun share(text: String) {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
        app.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Pictures from the games themselves */
    fun pic(path: String): ImageBitmap? = pics.getOrPut(path) {
        try { app.assets.open(path).use { BitmapFactory.decodeStream(it) }?.asImageBitmap() } catch (e: IOException) { null }
    }

    /** The website's terms of use come with the games, once they are written */
    val hasTerms = try { app.assets.open("app/terms/index.html").close(); true } catch (e: IOException) { false }

    private companion object {
        const val OPEN = "Open the table"
        const val JOIN = "Join the table"
    }
}
