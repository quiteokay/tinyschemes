package com.tinyschemes.app

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject

/** Best scores and medals. They stay on this phone */
class Scores(c: Context) {
    data class Score(val played: Int = 0, val won: Int = 0, val best: Int? = null)

    data class Saved(val games: Map<String, Score> = emptyMap(), val medals: Set<String> = emptySet(), val seen: List<String> = emptyList())

    class Medal(val id: String, val name: String, val line: String, val icon: ImageVector)

    private val store = c.getSharedPreferences("scores", Context.MODE_PRIVATE)
    var all by mutableStateOf(read())
        private set

    /** A game has ended */
    fun add(o: JSONObject) {
        val id = o.text("id")
        val g = Game.named(o.text("g"))
        val won = o.yes("won")
        val score = o.optInt("score")
        if (id in all.seen) return
        val was = all.games[g.id] ?: Score()
        val best = when {
            g.best == Game.Best.LOW -> minOf(was.best ?: score, score)
            g.best == Game.Best.HIGH && score > 0 -> maxOf(was.best ?: 0, score)
            else -> was.best
        }
        val games = all.games + (g.id to Score(was.played + 1, was.won + if (won) 1 else 0, best))
        val medals = all.medals.toMutableSet()
        if (won) medals += "first"
        if (won && o.yes("hard")) medals += "hard"
        if (!o.yes("alone")) medals += "together"
        if (g.id == "golf" && score < 0) medals += "under"
        if (games.size >= 5) medals += "five"
        if (games.values.sumOf { it.won } >= 10) medals += "ten"
        keep(Saved(games, medals, (all.seen + id).takeLast(40)))
    }

    fun progress(medal: String): Float = when {
        medal in all.medals -> 1f
        medal == "five" -> all.games.size / 5f
        medal == "ten" -> all.games.values.sumOf { it.won } / 10f
        else -> 0f
    }.coerceAtMost(1f)

    fun forget() {
        all = Saved()
        store.edit { clear() }
    }

    private fun keep(s: Saved) {
        all = s
        val games = JSONObject()
        s.games.forEach { (k, v) -> games.put(k, JSONObject().put("p", v.played).put("w", v.won).apply { v.best?.let { put("b", it) } }) }
        store.edit { putString("all", JSONObject().put("games", games).put("medals", JSONArray(s.medals)).put("seen", JSONArray(s.seen)).toString()) }
    }

    private fun read(): Saved = try {
        val o = JSONObject(store.getString("all", null) ?: "{}")
        val g = o.optJSONObject("games") ?: JSONObject()
        Saved(g.keys().asSequence().associateWith { k -> g.getJSONObject(k).let { Score(it.optInt("p"), it.optInt("w"), if (it.has("b")) it.getInt("b") else null) } }, o.words("medals").toSet(), o.words("seen"))
    } catch (e: Exception) {
        Saved()
    }

    companion object {
        val medals = listOf(
            Medal("first", "First win", "Win any game", Ic.star),
            Medal("together", "Better together", "Finish a game with a friend", Ic.people),
            Medal("hard", "Outfoxed Schemer", "Win against a hard computer", Ic.school),
            Medal("under", "Below zero", "Finish Golf with less than 0 points", Ic.flag),
            Medal("five", "Curious ant", "Finish five different games", Ic.dice),
            Medal("ten", "Ten wins", "Win ten times", Ic.trophy),
        )
    }
}
