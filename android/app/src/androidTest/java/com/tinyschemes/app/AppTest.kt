package com.tinyschemes.app

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.BySelector
import androidx.test.uiautomator.Direction
import androidx.test.uiautomator.StaleObjectException
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.regex.Pattern
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TestWatcher
import org.junit.runner.Description
import org.junit.runner.RunWith

/** The app on a simulated phone, started by android/tests/phone.sh: it empties the app before each test and runs the game server next to it (ios/tools/devserver.mjs, with Rosa who sits down at every table) */
@RunWith(AndroidJUnit4::class)
class AppTest {
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val phone = UiDevice.getInstance(inst)
    private var what = ""

    @get:Rule
    val watch = object : TestWatcher() {
        override fun starting(d: Description) { what = d.methodName }

        override fun failed(e: Throwable, d: Description) {
            picture("failed")
            File(folder(), "$what.xml").outputStream().use { phone.dumpWindowHierarchy(it) }
        }
    }

    private fun folder() = inst.targetContext.getExternalFilesDir(null)!!

    private fun start(offline: Boolean = false, link: String? = null, real: Boolean = false) {
        val c = inst.context as Context
        val i = if (link == null) c.packageManager.getLaunchIntentForPackage("com.tinyschemes.app")!! else Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage("com.tinyschemes.app")
        c.startActivity(i.putExtra("srv", if (real) "" else if (offline) "http://127.0.0.1:1" else "http://127.0.0.1:8799").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        wait(if (link == null) id("me") else By.pkg("com.tinyschemes.app"), 90)
    }

    private fun picture(name: String) { phone.takeScreenshot(File(folder(), "$what - $name.png")) }

    private fun id(tag: String): BySelector = By.res(tag)

    /** A button in a game's page that begins like this */
    private fun web(text: String): BySelector = By.text(Pattern.compile("^" + Pattern.quote(text) + ".*", Pattern.DOTALL or Pattern.CASE_INSENSITIVE)).clickable(true)

    private fun wait(s: BySelector, seconds: Long = 40): UiObject2 {
        val e = phone.wait(Until.findObject(s), seconds * 1000)
        assertNotNull("$s isn’t there", e)
        return e!!
    }

    private fun there(s: BySelector, seconds: Long = 0) = if (seconds == 0L) phone.hasObject(s) else phone.wait(Until.hasObject(s), seconds * 1000) == true

    private fun gone(s: BySelector, seconds: Long = 30) = assertTrue("$s is still there", phone.wait(Until.gone(s), seconds * 1000) == true)

    /** Waits until it has stopped moving, then taps it */
    private fun tap(s: BySelector, seconds: Long = 40) {
        wait(s, seconds)
        for (i in 0..5) try {
            var e = phone.findObject(s) ?: wait(s, 5)
            var was = e.visibleBounds
            for (k in 0..15) {
                Thread.sleep(150)
                e = phone.findObject(s) ?: continue
                if (e.visibleBounds == was) break
                was = e.visibleBounds
            }
            return e.click()
        } catch (x: StaleObjectException) {
            Thread.sleep(200)
        }
        throw AssertionError("$s never stood still")
    }

    /** In a game's page, further down if the phone is small */
    private fun press(text: String) {
        wait(By.clazz("android.webkit.WebView"))
        there(web(text), 5)
        find(web(text), times = 6)
        tap(web(text))
    }

    private fun tab(name: String) = tap(id("tab.$name"))

    private fun look(ms: Long = 1000) = Thread.sleep(ms)

    /** Scrolls the page until it's on the screen */
    private fun find(s: BySelector, down: Boolean = true, times: Int = 15): UiObject2 {
        for (i in 1..times) {
            try {
                phone.findObject(s)?.let { e -> if (e.visibleBounds.height() > 60 && e.visibleBounds.bottom < phone.displayHeight * 0.9) return e }
            } catch (e: StaleObjectException) { // just drawn anew
                look(200)
                continue
            }
            val h = phone.displayHeight
            val x = phone.displayWidth / 2
            if (down) phone.swipe(x, h * 7 / 10, x, h * 4 / 10, 25) else phone.swipe(x, h * 4 / 10, x, h * 7 / 10, 25)
            look(300)
        }
        return wait(s, 1)
    }

    private fun open(g: String) {
        tab("Play")
        look(300)
        tab("Play") // once more: up to the top
        wait(id("many.1"))
        find(id("game.$g"))
        tap(id("game.$g"))
    }

    private fun play(how: String, first: Boolean = false) {
        tap(id(how))
        if (first) {
            wait(id("name"))
            tap(id("save"))
        }
        wait(id("home"), 60)
    }

    /** Android's Back instead of the arrow. In the middle of a game it asks first */
    private fun home(back: Boolean = false) {
        if (back) phone.pressBack() else tap(id("home"))
        for (i in 0..40) {
            if (there(id("me")) || there(id("tab.Home"))) break
            phone.findObject(web("Leave"))?.let { try { it.click() } catch (e: StaleObjectException) { } }
            look(300)
        }
        wait(id("tab.Home"))
    }

    private fun games(list: List<String>) = list.forEach { g ->
        open(g)
        play("alone")
        look()
        if (g in listOf("heist", "lane", "nertz", "flap", "sol", "crumb", "crawl", "go")) {
            press("Easy")
            look()
            press("Start")
            look(2000)
            listOf("Close", "Got it").forEach { t -> phone.findObject(web(t))?.click() }
            look(2000)
        }
        picture("6 $g")
        home()
    }

    @Test
    fun aloneWithoutInternet() {
        start(offline = true)
        wait(id("new.heist"))
        look()
        wait(id("offline"), 90)
        look(2000)
        picture("1 first start")
        assertFalse("no friends without internet", wait(id("quick.friend")).isEnabled)
        assertFalse("games you can play alone come first", there(id("new.lid")))
        tab("Play")
        look(2000)
        picture("3 play")
        tap(id("many.1"))
        gone(id("game.splash"))
        tap(id("many.1"))
        open("golf")
        wait(id("alone"))
        look()
        picture("4 one game")
        play("alone")
        press("Tee off")
        look(3000)
        picture("5 golf")
        assertFalse(there(id("players")))
        home()
        tab("Home")
        tap(id("card.golf"))
        wait(id("home"))
        look()
        home(back = true)
        wait(id("card.golf"))
        games(listOf("heist", "flap", "xw"))
        tab("Home")
        wait(id("card.heist"))
        look()
        picture("7 games that wait")
    }

    @Test
    fun moreGamesWithoutInternet() {
        start(offline = true)
        games(listOf("lane", "crawl", "go", "nertz", "crumb", "sol", "shanghai", "stack", "says", "spot", "tram"))
    }

    @Test
    fun tutorials() {
        start(offline = true)
        for (g in listOf("moth", "heist", "golf", "cafe", "crawl")) {
            open(g)
            tap(id("learn"))
            wait(web("Next"), 60)
            look()
            picture(g)
            home()
        }
    }

    /** For somebody new: Golf with Tiny, then three holes */
    @Test
    fun playTiny() {
        start(offline = true)
        tap(id("quick.tiny"))
        wait(id("home"), 60)
        wait(web("Next"), 60)
        look()
        picture("1 the lesson")
        home(back = true)
        assertTrue("still somebody new", there(id("quick.tiny"), 10))
    }

    /** Rosa sits down at every table, so the games for two can begin */
    @Test
    fun withAFriend() {
        start()
        for (g in listOf("lid", "hatch", "splash", "moth", "cake", "crumb", "doodle")) {
            open(g)
            play("friends", first = g == "lid")
            wait(id("players"), 60)
            look()
            if (g == "splash") picture("1 waiting room")
            press("Start")
            look(3000)
            if (g != "crumb" && g != "doodle") {
                picture("2 $g, how to play")
                tap(web("I’m ready"))
                look(2500)
            }
            picture("3 $g")
            home()
        }
        tab("Friends")
        wait(id("friend"), 60)
        look()
        picture("4 friends")
        tap(id("friend"))
        tap(id("star"))
        look()
        picture("5 one friend")
        phone.pressBack()
        gone(id("star"))
        tap(id("newgroup"))
        tap(id("member"))
        wait(id("groupname")).text = "Family"
        look()
        picture("6 new group")
        tap(id("savegroup"))
        wait(id("group"))
        look()
        picture("7 friends and groups")
        tap(id("friend.invite"))
        wait(id("with.cake"))
        look()
        picture("8 invite")
        tap(id("with.cake"))
        look(8000)
        picture("9 the invitation")
    }

    @Test
    fun reportAndHide() {
        start()
        open("heist")
        tap(id("friends"))
        wait(id("name"))
        look()
        picture("0 nickname before friends see you")
        tap(id("agree"))
        wait(By.textContains("Be kind"), 60)
        look()
        picture("0 terms")
        phone.pressBack()
        wait(id("name"))
        tap(id("save"))
        wait(id("home"), 60)
        tap(id("players"), 60)
        wait(id("report"))
        look()
        picture("1 players")
        tap(id("report"))
        tap(id("why.A rude name"))
        look()
        picture("2 report")
        tap(id("send"))
        wait(id("note"))
        wait(id("tab.Home"), 60)
        look(1000)
        tab("Home")
        tap(id("me"), 60)
        tap(id("people"))
        wait(id("unhide"))
        look()
        picture("3 hidden players")
        tap(id("unhide"))
        gone(id("unhide"))
    }

    @Test
    fun settings() {
        start()
        tap(id("me"))
        wait(id("player"))
        look()
        picture("1 profile")
        tap(id("player"))
        val n = wait(id("name"))
        n.text = "Mira"
        look()
        picture("2 your player")
        find(id("save"))
        tap(id("save"))
        wait(By.desc("Nickname and picture, Mira"))
        tap(id("look"))
        wait(id("sound.1"))
        look()
        picture("3 sound, table, and cards")
        tap(id("sound.1"))
        find(id("back.photo"))
        look()
        picture("4 card design")
        tap(id("back"))
        tap(id("account"))
        wait(id("email")).text = "not an address"
        tap(id("sendcode"))
        wait(id("wrong"))
        wait(id("email")).text = "mira@example.com"
        tap(id("sendcode"))
        wait(id("emailcode"))
        look()
        picture("5 the code")
        tap(id("back"))
        find(id("privacy"))
        tap(id("privacy"))
        wait(By.textContains("What we store"), 60)
        look()
        picture("6 privacy policy")
        phone.pressBack()
        find(id("terms"))
        find(id("delete"))
        tap(id("delete"))
        tap(By.text("Delete"))
        look(4000)
        wait(id("me"), 60)
        tap(id("me"))
        wait(id("player"))
        assertFalse("nobody called Mira any more", there(By.desc("Nickname and picture, Mira")))
        phone.pressBack()
        // building an ant is one of the games' own pages, and comes back to the profile
        tap(id("me"))
        tap(id("player"))
        find(id("make"))
        tap(id("make"))
        wait(id("home"))
        look(1500)
        picture("7 your own ant")
        home2()
        wait(id("player"))
    }

    private fun home2() = phone.pressBack()

    /** An invite that somebody tapped in a message */
    @Test
    fun invite() {
        start(link = "https://tinyschemes.com/?t=ABCD")
        wait(id("name"), 90)
        look()
        picture("1 who are you")
        tap(id("save"))
        look(4000)
        picture("2 no such table")
        assertEquals("com.tinyschemes.app", phone.currentPackageName)
    }

    /** The real game server lets the app in: the row for an account only shows once it has answered. Nothing is played there */
    @Test
    fun realServer() {
        start(real = true)
        tap(id("me"))
        wait(id("account"), 60)
        assertFalse(there(id("offline")))
    }

    /** The pictures for the store, in the size and with the clean bar that phone.sh sets */
    @Test
    fun store() {
        start()
        open("heist")
        play("alone")
        press("Easy")
        press("Start")
        look(4000)
        phone.findObject(web("Got it"))?.click()
        look(3000)
        picture("heist")
        home()
        for (g in listOf("lane", "crawl", "go", "crumb", "flap")) {
            open(g)
            play("alone")
            press("Easy")
            look(500)
            press("Start")
            look(if (g == "flap") 4500 else 6000)
            listOf("Close", "Got it").forEach { t -> phone.findObject(web(t))?.click() }
            look(if (g == "flap") 0 else 2500)
            if (g == "go") for ((x, y) in listOf(0.5 to 0.5, 0.35 to 0.4, 0.65 to 0.6)) {
                phone.click((phone.displayWidth * x).toInt(), (phone.displayHeight * y).toInt())
                look(700)
                phone.findObject(web("Place"))?.click()
                look(4000)
            }
            picture(g)
            home()
        }
        open("golf")
        play("alone")
        press("Tee off")
        look(6000)
        picture("golf")
        home()
        open("hatch")
        play("friends", first = true)
        wait(id("players"), 60)
        press("Start")
        tap(web("I’m ready"))
        look(5000)
        picture("hatch")
        home()
        tab("Play")
        look(2500)
        picture("play")
        tab("Home")
        look(2500)
        picture("home")
    }

    /** A game is switched off in the middle of playing it: it goes on to its end, but there is no next one. With a friend, and alone */
    @Test
    fun offWhilePlaying() {
        enter()
        try {
            start()
            val began = System.currentTimeMillis()
            open("flap")
            play("friends", first = true)
            wait(id("players"), 60)
            press("Start")
            look(1500)
            teeny("switch", """{"g":"flap","on":false}""")
            wait(web("Play again"), 90) // nobody flaps, so it's over soon
            picture("1 with a friend, over")
            tap(web("Play again"))
            wait(By.textContains("is taking a break"), 30)
            look()
            picture("2 with a friend, no next one")
            home()

            open("stack")
            play("alone")
            press("Start")
            look(2000)
            teeny("switch", """{"g":"stack","on":false}""")
            look(maxOf(0, began + 62_000 - System.currentTimeMillis())) // it asks the server once a minute at most...
            phone.pressHome()
            look(1500)
            inst.context.startActivity(inst.context.packageManager.getLaunchIntentForPackage("com.tinyschemes.app")!!) // ...and when it's back on the screen
            look(3000)
            assertTrue("the game goes on", there(id("home")) && !there(web("Play again")))
            picture("3 alone, it goes on")
            for (i in 0..80) {
                if (there(web("Play again"))) break
                phone.click(phone.displayWidth / 2, phone.displayHeight / 2)
                look(900)
            }
            tap(web("Play again"))
            wait(By.textContains("is taking a break"), 30)
            look()
            picture("4 alone, no next one")
            home()
            tab("Play")
            look()
            tab("Play")
            wait(id("many.1"))
            tap(id("many.1"))
            look()
            assertFalse("not in the list either", there(id("game.stack")) || there(id("game.flap")))
        } finally {
            teeny("switch", """{"g":"flap","on":true}""")
            teeny("switch", """{"g":"stack","on":true}""")
        }
    }

    private var teeny = ""

    private fun enter() {
        val mail = "owner@example.com"
        teeny = teeny("open", """{"email":"$mail","code":"${teeny("code", """{"email":"$mail"}""").getString("code")}"}""").getString("key")
    }

    /** Asks the server on this computer, as Teeny does */
    private fun teeny(what: String, body: String): JSONObject {
        val c = URL("http://127.0.0.1:8799/teeny/$what").openConnection() as HttpURLConnection
        c.requestMethod = "POST"
        c.doOutput = true
        if (teeny.isNotEmpty()) c.setRequestProperty("authorization", "Bearer $teeny")
        c.outputStream.use { it.write(body.toByteArray()) }
        return JSONObject(c.inputStream.bufferedReader().readText())
    }

    /** What Anthony can set for everybody in Teeny: games that are off, a message on Home, and "There's a new version" */
    @Test
    fun switches() {
        enter()
        teeny("switch", """{"g":"golf","on":false}""")
        teeny("switch", """{"g":"lid","on":false}""")
        teeny("say", """{"text":"Back in **10** <b>minutes</b>","mins":30}""")
        teeny("version", """{"app":"android","v":"9.0"}""")
        start()
        wait(By.text("Back in **10** <b>minutes</b>"))
        wait(id("update"))
        look()
        picture("1 home")
        assertFalse("no Golf at the start", there(id("quick.tiny")))
        tap(id("unsay"))
        gone(id("say"))
        tap(id("unolder"))
        gone(id("older"))
        tap(id("quick.friend"))
        wait(id("with.go"))
        assertFalse("not with a friend either", there(id("with.golf")) || there(id("with.lid")))
        phone.pressBack()
        tab("Play")
        wait(id("game.hatch"))
        assertFalse(there(id("game.lid")))
        look()
        picture("2 play")
        open("heist") // the others are as always
        play("alone")
        home()
        teeny("switch", """{"g":"golf","on":true}""")
        teeny("switch", """{"g":"lid","on":true}""")
        teeny("say", """{"text":""}""")
        teeny("version", """{"app":"android","v":""}""")
    }

    /** Turning the phone goes on with the game, upright */
    @Test
    fun turned() {
        start(offline = true)
        open("golf")
        play("alone")
        press("Tee off")
        look(2000)
        phone.setOrientationLandscape()
        look(3000)
        picture("golf, turned")
        assertTrue(there(id("home")))
        assertTrue("upright", phone.displayHeight > phone.displayWidth)
        phone.setOrientationPortrait()
        phone.unfreezeRotation()
    }
}
