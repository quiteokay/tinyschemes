package com.tinyschemes.app

import androidx.compose.runtime.Immutable
import org.json.JSONArray
import org.json.JSONObject

/** The games on the start screen: the same list as in ios/TinySchemes/Catalog.swift (android/tests/same.py compares them). The games themselves are in ios/_web */
@Immutable
data class Game(
    val id: String,
    val name: String,
    val line: String,
    val seats: IntRange = 2..8,
    val alone: Boolean = true,
    val computer: Boolean = true, // alone means: against the computer
    val waits: Boolean = false, // for days, so nobody has to be there at the same time
    val lesson: Boolean = false, // has a tutorial
    val best: Best? = null, // is a low or a high score the good one? null: only wins count
    val bestName: String = "",
) {
    enum class Best { LOW, HIGH }

    class Row(val name: String, val games: List<Game>)

    /** Can that many people play it? */
    fun fits(people: Int) = if (people == 1) alone else people in seats

    companion object {
        val rows = listOf(
            Row("On the same team", listOf(
                Game("lid", "Lidlocked", "Somebody shut the lid. Every lock needs all of you to open.", alone = false),
                Game("hatch", "Hatch Night", "An egg hatches tonight. Fetch its blanket and breakfast, together.", seats = 2..2, alone = false),
                Game("splash", "Splash Brigade", "Lay the pipes together, before the water comes.", alone = false),
                Game("moth", "Moth Ahoy", "One steers the boat, the others light the way.", alone = false, lesson = true),
                Game("cake", "Cake Parade", "Carry one long cake across the picnic blanket.", alone = false),
                Game("flap", "Wing by Wing", "Fly the same course at the same time. Who gets the farthest?", seats = 1..8, best = Best.HIGH, bestName = "Most gates"),
                Game("xw", "Crossword", "Solve it alone, or together in your own colors.", seats = 1..8, computer = false, waits = true),
            )),
            Row("Cards and board games", listOf(
                Game("heist", "Picnic Heist", "Send your ants to the picnic, and get home before the bear wakes up.", seats = 2..6, waits = true, lesson = true),
                Game("golf", "Golf", "Nine holes with cards. The lowest score wins.", seats = 2..6, waits = true, lesson = true, best = Best.LOW, bestName = "Fewest points"),
                Game("shanghai", "Shanghai", "Collect sets and runs for seven rounds.", seats = 2..6, waits = true, lesson = true, best = Best.LOW, bestName = "Fewest points"),
                Game("crawl", "Crawly Sixes", "Crazy Eights for ants. Lay trails of cards, and be the first with none left.", seats = 2..6, waits = true, lesson = true),
                Game("go", "Go", "Surround more of the board than the other one. Small boards take a few minutes.", seats = 2..2, waits = true, lesson = true),
                Game("nertz", "Nertz", "Everybody at once, no turns. Be the first to lose 13 cards.", seats = 2..6),
                Game("sol", "Double Solitaire", "Everybody at once, with the piles in the middle shared.", seats = 2..4),
                Game("lane", "Lemonade Lane", "Pick a spot, name your price, and hope for sunshine.", seats = 2..6, waits = true, lesson = true),
            )),
            Row("Party games", listOf(
                Game("crumb", "Crumb of Truth", "Fill the gap in a strange but true sentence, and find the real answer.", waits = true),
                Game("doodle", "Doodle Post", "Draw a secret word, and guess what the others drew.", alone = false, waits = true),
                Game("tram", "Tram Dash", "Dodge the trams on the way to the market.", seats = 1..8, best = Best.HIGH, bestName = "Most points"),
                Game("cafe", "Café Spies", "One-word clues lead your friends to the hidden spies.", alone = false, waits = true, lesson = true),
                Game("spot", "Spot the Difference", "Something has changed. Who sees it first?", seats = 1..8),
                Game("stack", "Sachertorte Stack", "One cake, and everybody adds a layer.", seats = 1..8, best = Best.HIGH, bestName = "Tallest cake"),
                Game("says", "Ankeruhr Says", "Repeat what Vienna’s golden clock shows you.", seats = 1..8, best = Best.HIGH, bestName = "Longest parade"),
            )),
        )
        val all = rows.flatMap { it.games }

        fun named(id: String) = all.find { it.id == id } ?: Game(id, id, "")

        /** In this order the start screen offers those you haven't tried */
        val first = listOf("go", "crawl", "nertz", "lane", "crumb", "lid", "hatch", "heist", "splash", "golf", "doodle", "moth", "tram", "cake", "flap", "cafe", "xw", "sol", "shanghai", "stack", "spot", "says").map(::named)

        /** And in this one until you've met a friend: first what works alone, and calm games before the fast ones */
        val solo = listOf("crawl", "lane", "heist", "crumb", "golf", "go", "flap", "tram", "xw", "sol", "stack", "spot", "says", "nertz", "shanghai", "lid", "hatch", "splash", "doodle", "moth", "cake", "cafe").map(::named)

        /** To play with a friend */
        val pair = listOf("golf", "go", "crumb", "heist", "crawl", "lane", "doodle", "shanghai", "xw", "cafe", "flap", "lid", "splash", "tram", "moth", "cake", "sol", "spot", "hatch", "nertz", "stack", "says").map(::named)
    }
}

// ---- what the page tells us

fun JSONObject.text(k: String): String = if (isNull(k)) "" else optString(k)

/** The page says 1, 0, true or false */
fun JSONObject.yes(k: String): Boolean = when (val v = opt(k)) {
    is Boolean -> v
    is Number -> v.toInt() != 0
    else -> false
}

fun <T> JSONObject.list(k: String, f: (JSONObject) -> T): List<T> = optJSONArray(k)?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map(f) }.orEmpty()

fun JSONObject.words(k: String): List<String> = optJSONArray(k)?.let { a: JSONArray -> (0 until a.length()).map { a.optString(it) } }.orEmpty()

/** Somebody at a table */
@Immutable
data class Face(val id: String, val name: String, val a: String, val ai: Boolean = false) {
    constructor(d: JSONObject) : this(d.text("k"), d.text("name"), d.text("a"), d.yes("ai"))
}

/** A game that waits on the start screen */
@Immutable
data class Waiting(val id: String, val g: String, val turn: Boolean, val with: List<Face>, val join: String, val room: String, val at: Int, val of: Int, val name: String, val over: Boolean) {
    constructor(d: JSONObject) : this(d.text("id"), d.text("g"), d.yes("turn"), d.list("with", ::Face), d.text("join"), d.text("room"), d.optInt("at"), d.optInt("of"), d.text("name"), d.yes("fin"))

    /** What the games need to open it again, or to put it away */
    fun key(): JSONObject = JSONObject().put("id", id).put("g", g).apply {
        if (join.isNotEmpty()) put("join", join)
        if (room.isNotEmpty()) put("room", room)
    }
}

/** A friend's table that still waits for players */
@Immutable
data class Invitation(val id: String, val g: String, val code: String, val with: List<Face>) {
    constructor(d: JSONObject) : this(d.text("id"), d.text("g"), d.text("code"), d.list("with", ::Face))
}

/** Somebody you've played with */
@Immutable
data class Friend(val face: Face, val days: Int, val fav: Boolean) {
    constructor(d: JSONObject) : this(Face(d), d.optInt("days"), d.yes("fav"))

    val id get() = face.id
}

/** People you often play with, under one name */
@Immutable
data class Crew(val id: Int, val name: String, val members: List<String>) {
    constructor(d: JSONObject) : this(d.optInt("i"), d.text("n"), d.words("m"))
}

/** The quiet question on the start screen after a decent try: how was it? (rateCard in app.js decides when) */
@Immutable
data class Rate(val g: String, val stars: Int) {
    constructor(d: JSONObject) : this(d.text("g"), d.optInt("n"))
}

/** The table on the screen */
@Immutable
data class Table(val g: String, val code: String, val people: List<Face>, val play: Boolean, val gear: Boolean, val set: Boolean, val sound: Boolean) {
    constructor(d: JSONObject) : this(d.text("g"), d.text("code"), d.list("people", ::Face), d.yes("play"), d.yes("gear"), d.yes("set"), d.yes("sound"))
}

/** A short message from Anthony, for the top of the start screen */
@Immutable
data class Notice(val id: Long, val text: String) {
    constructor(d: JSONObject) : this(d.optLong("id"), d.text("text"))
}

/** This version is older than the one in the store. store: its page there, or nothing while nobody knows it */
@Immutable
data class Older(val store: String?) {
    constructor(d: JSONObject) : this(d.text("url").takeIf { it == STORE || it.startsWith("$STORE&") })

    private companion object {
        const val STORE = "https://play.google.com/store/apps/details?id=com.tinyschemes.app"
    }
}

/** What the games say about themselves whenever something changes (appState in hartfordcitygames/_src/src/app.js) */
@Immutable
data class Now(
    val me: Face,
    val picked: Boolean,
    val email: String,
    val canMail: Boolean,
    val offline: Boolean,
    val home: Boolean,
    val fresh: Boolean, // somebody new...
    val taught: Boolean, // ...and whether they know Golf
    val bg: String,
    val game: Table?,
    val cards: List<Waiting>,
    val hidden: List<Face>,
    val met: List<Face>, // people from earlier tables, newest first
    val open: List<Invitation>,
    val friends: List<Friend>,
    val crews: List<Crew>,
    val played: Set<String>,
    val ready: List<String>,
    val rate: Rate?,
    val rated: Boolean,
    val off: Set<String>, // games that are taking a break
    val notice: Notice?,
    val older: Older?,
) {
    constructor(d: JSONObject) : this(
        Face(d.optJSONObject("me") ?: JSONObject()), d.yes("picked"), d.text("email"), d.yes("canMail"), d.yes("offline"), d.text("at") == "home", d.yes("fresh"), d.yes("taught"),
        d.text("bg").ifEmpty { "#fbf1dd" }, d.optJSONObject("game")?.let(::Table), d.list("cards", ::Waiting), d.list("hid", ::Face), d.list("met", ::Face), d.list("open", ::Invitation),
        d.list("pals", ::Friend), d.list("groups", ::Crew), d.words("played").toSet(), d.words("ready"), d.optJSONObject("rate")?.let(::Rate), d.yes("rated"),
        d.words("off").toSet(), d.optJSONObject("say")?.let(::Notice)?.takeIf { it.text.isNotBlank() }, d.optJSONObject("old")?.let(::Older),
    )
}

/** "Ann, Ben, and Cleo" */
fun List<String>.spoken(): String = when (size) {
    0 -> ""
    1 -> first()
    2 -> "${first()} and ${last()}"
    else -> dropLast(1).joinToString(", ") + ", and " + last()
}
