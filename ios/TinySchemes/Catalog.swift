import Foundation

/// The games on the start screen. The games themselves are in ios/_web, made by ios/tools/bundle.py
struct Game: Identifiable, Hashable {
    enum Best { case low, high }  // is a low or a high score the good one? nil: only wins count
    let id: String, name: String, line: String
    var alone = true
    var computer = true  // alone means: against the computer
    var best: Best?
    var bestName = ""

    static let all = [
        Game(id: "golf", name: tr("Golf"), line: tr("Nine holes with cards. The lowest score wins."), best: .low, bestName: tr("Fewest points")),
        Game(id: "shanghai", name: tr("Shanghai"), line: tr("Collect sets and runs for seven rounds."), best: .low, bestName: tr("Fewest points")),
        Game(id: "harbor", name: tr("Harbor & Hearth"), line: tr("Settle the islands, gather goods and trade.")),
        Game(id: "xw", name: tr("Crossword"), line: tr("Solve it alone, or together in your own colors."), computer: false),
        Game(id: "cafe", name: tr("Café Spies"), line: tr("One-word clues lead your friends to the hidden spies."), alone: false),
        Game(id: "flap", name: tr("Flock Party"), line: tr("Fly the same course at the same time. Who gets the farthest?"), best: .high, bestName: tr("Most gates")),
        Game(id: "stack", name: tr("Sachertorte Stack"), line: tr("One cake, and everybody adds a layer."), best: .high, bestName: tr("Tallest cake")),
        Game(id: "says", name: tr("Ankeruhr Says"), line: tr("Repeat what Vienna’s golden clock shows you."), best: .high, bestName: tr("Longest parade")),
        Game(id: "spot", name: tr("Spot the Difference"), line: tr("Something has changed. Who sees it first?")),
        Game(id: "tram", name: tr("Tram Dash"), line: tr("Dodge the trams on the way to the market."), best: .high, bestName: tr("Most points")),
    ]

    static func named(_ id: String) -> Game { all.first { $0.id == id } ?? Game(id: id, name: id, line: "") }
}

/// Somebody at a table
struct Face: Hashable, Identifiable {
    let id: String, name: String, a: String
    var ai = false

    init(id: String, name: String, a: String, ai: Bool = false) { self.id = id; self.name = name; self.a = a; self.ai = ai }

    init(_ d: [String: Any]) { self.init(id: d.text("k"), name: d.text("name"), a: d.text("a"), ai: d.yes("ai")) }
}

/// A game that waits on the start screen
struct Waiting: Hashable, Identifiable {
    let id: String, g: String, turn: Bool, with: [Face], join: String, room: String, at: Int, of: Int, name: String

    init(_ d: [String: Any]) {
        id = d.text("id"); g = d.text("g"); turn = d.yes("turn"); with = d.list("with").map(Face.init); join = d.text("join"); room = d.text("room"); name = d.text("name"); at = d.int("at"); of = d.int("of")
    }

    /// What the games need to open it again, or to put it away
    var key: [String: Any] {
        var o: [String: Any] = ["id": id, "g": g]
        if !join.isEmpty { o["join"] = join }
        if !room.isEmpty { o["room"] = room }
        return o
    }
}

/// The table on the screen
struct Table: Hashable {
    let g: String, code: String, people: [Face], play: Bool, gear: Bool, set: Bool, sound: Bool

    init(_ d: [String: Any]) {
        g = d.text("g"); code = d.text("code"); people = d.list("people").map(Face.init); play = d.yes("play"); gear = d.yes("gear"); set = d.yes("set"); sound = d.yes("sound")
    }
}

/// What the games say about themselves whenever something changes (appState in hartfordcitygames/_src/src/app.js)
struct Now: Equatable {
    let me: Face, picked: Bool, email: String, canMail: Bool, offline: Bool, home: Bool, bg: String, game: Table?, cards: [Waiting], hidden: [Face], met: [Face]

    init(_ d: [String: Any]) {
        me = Face(d["me"] as? [String: Any] ?? [:]); picked = d.yes("picked"); email = d.text("email"); canMail = d.yes("canMail"); offline = d.yes("offline"); home = d.text("at") == "home"
        bg = d.text("bg").isEmpty ? "#fbf1dd" : d.text("bg"); game = (d["game"] as? [String: Any]).map(Table.init); cards = d.list("cards").map(Waiting.init)
        hidden = d.list("hid").map(Face.init); met = d.list("met").map(Face.init)  // people from earlier tables, newest first
    }
}

extension Dictionary where Key == String, Value == Any {
    func text(_ k: String) -> String { self[k] as? String ?? "" }
    func int(_ k: String) -> Int { (self[k] as? NSNumber)?.intValue ?? 0 }
    func yes(_ k: String) -> Bool { (self[k] as? NSNumber)?.boolValue ?? false }
    func list(_ k: String) -> [[String: Any]] { self[k] as? [[String: Any]] ?? [] }
}
