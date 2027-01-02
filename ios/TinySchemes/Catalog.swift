import Foundation

/// The games on the start screen. The games themselves are in ios/_web, made by ios/tools/bundle.py
struct Game: Identifiable, Hashable {
    enum Best { case low, high }  // is a low or a high score the good one? nil: only wins count
    let id: String, name: String, line: String
    var seats = 2...8
    var alone = true
    var computer = true  // alone means: against the computer
    var waits = false  // for days, so nobody has to be there at the same time
    var lesson = false  // has a tutorial
    var best: Best?
    var bestName = ""

    /// Can that many people play it?
    func fits(_ people: Int) -> Bool { people == 1 ? alone : seats.contains(people) }

    /// The rows are the same as on the website (ROWS in hartfordcitygames/_src/public/build.py), the numbers too (GM in src/app.js)
    struct Row: Identifiable {
        let name: String, games: [Game]
        var id: String { name }
    }
    static let rows: [Row] = [
        Row(name: tr("On the same team"), games: [
            Game(id: "lid", name: tr("Lidlocked"), line: tr("Somebody shut the lid. Every lock needs all of you to open."), alone: false),
            Game(id: "hatch", name: tr("Hatch Night"), line: tr("An egg hatches tonight. Fetch its blanket and breakfast, together."), seats: 2...2, alone: false),
            Game(id: "splash", name: tr("Splash Brigade"), line: tr("Lay the pipes together, before the water comes."), alone: false),
            Game(id: "moth", name: tr("Moth Ahoy"), line: tr("One steers the boat, the others light the way."), alone: false, lesson: true),
            Game(id: "cake", name: tr("Cake Parade"), line: tr("Carry one long cake across the picnic blanket."), alone: false),
            Game(id: "flap", name: tr("Wing by Wing"), line: tr("Fly the same course at the same time. Who gets the farthest?"), seats: 1...8, best: .high, bestName: tr("Most gates")),
            Game(id: "xw", name: tr("Crossword"), line: tr("Solve it alone, or together in your own colors."), seats: 1...8, computer: false, waits: true),
        ]),
        Row(name: tr("Cards and board games"), games: [
            Game(id: "heist", name: tr("Picnic Heist"), line: tr("Send your ants to the picnic, and get home before the bear wakes up."), seats: 2...6, waits: true, lesson: true),
            Game(id: "golf", name: tr("Golf"), line: tr("Nine holes with cards. The lowest score wins."), seats: 2...6, waits: true, lesson: true, best: .low, bestName: tr("Fewest points")),
            Game(id: "go", name: tr("Go"), line: tr("Two colors of stones. Surround more of the board than the other one."), seats: 2...2, waits: true, lesson: true),
            Game(id: "shanghai", name: tr("Shanghai"), line: tr("Collect sets and runs for seven rounds."), seats: 2...6, waits: true, lesson: true, best: .low, bestName: tr("Fewest points")),
            Game(id: "crawl", name: tr("Crawly Sixes"), line: tr("Crazy Eights for ants. Lay trails of cards, and be the first with none left."), seats: 2...6, waits: true, lesson: true),
            Game(id: "nertz", name: tr("Nertz"), line: tr("Everybody at once, no turns. Be the first to lose 13 cards."), seats: 2...6),
            Game(id: "sol", name: tr("Double Solitaire"), line: tr("Everybody at once, with the piles in the middle shared."), seats: 2...4),
            Game(id: "lane", name: tr("Lemonade Lane"), line: tr("Pick a spot, name your price, and hope for sunshine."), seats: 2...6, waits: true, lesson: true),
        ]),
        Row(name: tr("Party games"), games: [
            Game(id: "crumb", name: tr("Crumb of Truth"), line: tr("Fill the gap in a strange but true sentence, and find the real answer."), waits: true),
            Game(id: "doodle", name: tr("Doodle Post"), line: tr("Draw a secret word, and guess what the others drew."), alone: false, waits: true),
            Game(id: "tram", name: tr("Tram Dash"), line: tr("Dodge the trams on the way to the market."), seats: 1...8, best: .high, bestName: tr("Most points")),
            Game(id: "cafe", name: tr("Café Spies"), line: tr("One-word clues lead your friends to the hidden spies."), alone: false, waits: true, lesson: true),
            Game(id: "spot", name: tr("Spot the Difference"), line: tr("Something has changed. Who sees it first?"), seats: 1...8),
            Game(id: "stack", name: tr("Sachertorte Stack"), line: tr("One cake, and everybody adds a layer."), seats: 1...8, best: .high, bestName: tr("Tallest cake")),
            Game(id: "says", name: tr("Ankeruhr Says"), line: tr("Repeat what Vienna’s golden clock shows you."), seats: 1...8, best: .high, bestName: tr("Longest parade")),
        ]),
    ]
    static let all = rows.flatMap { $0.games }
    /// In this order the start screen offers those you haven't tried
    static let first = ["go", "crawl", "nertz", "lane", "crumb", "lid", "hatch", "heist", "splash", "golf", "doodle", "moth", "tram", "cake", "flap", "cafe", "xw", "sol", "shanghai", "stack", "spot", "says"].map { Game.named($0) }

    /// And in this one until you've met a friend: first what works alone, and calm games before the fast ones (newRow in src/app.js)
    static let solo = ["crawl", "lane", "heist", "crumb", "golf", "go", "flap", "tram", "xw", "sol", "stack", "spot", "says", "nertz", "shanghai", "lid", "hatch", "splash", "doodle", "moth", "cake", "cafe"].map { Game.named($0) }
    /// To play with a friend (friendSheet in src/app.js)
    static let pair = ["golf", "go", "crumb", "heist", "crawl", "lane", "doodle", "shanghai", "xw", "cafe", "flap", "lid", "splash", "tram", "moth", "cake", "sol", "spot", "hatch", "nertz", "stack", "says"].map { Game.named($0) }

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

/// A friend's table that still waits for players
struct Invitation: Hashable, Identifiable {
    let id: String, g: String, code: String, with: [Face]

    init(_ d: [String: Any]) { id = d.text("id"); g = d.text("g"); code = d.text("code"); with = d.list("with").map(Face.init) }
}

/// Somebody you've played with
struct Friend: Hashable, Identifiable {
    let face: Face, days: Int, fav: Bool
    var id: String { face.id }

    init(_ d: [String: Any]) { face = Face(d); days = d.int("days"); fav = d.yes("fav") }
}

/// People you often play with, under one name
struct Crew: Hashable, Identifiable {
    let id: Int, name: String, members: [String]

    init(_ d: [String: Any]) { id = d.int("i"); name = d.text("n"); members = d["m"] as? [String] ?? [] }
}

/// The quiet question on the start screen after a decent try: how was it? (rateCard in app.js decides when)
struct Rate: Hashable {
    let g: String, stars: Int

    init(_ d: [String: Any]) { g = d.text("g"); stars = d.int("n") }
}

/// The table on the screen
struct Table: Hashable {
    let g: String, code: String, people: [Face], play: Bool, gear: Bool, set: Bool, sound: Bool

    init(_ d: [String: Any]) {
        g = d.text("g"); code = d.text("code"); people = d.list("people").map(Face.init); play = d.yes("play"); gear = d.yes("gear"); set = d.yes("set"); sound = d.yes("sound")
    }
}

/// The message on Home that Anthony can write in Teeny, for everybody
struct Word: Hashable, Identifiable {
    let id: Int, text: String

    init?(_ d: [String: Any]?) {
        guard let d, !d.text("text").isEmpty else { return nil }
        id = d.int("id"); text = String(d.text("text").prefix(140))
    }
}

/// What the games say about themselves whenever something changes (appState in hartfordcitygames/_src/src/app.js)
struct Now: Equatable {
    let me: Face, picked: Bool, email: String, canMail: Bool, canRing: Bool, offline: Bool, home: Bool, fresh: Bool, taught: Bool, bg: String, game: Table?, cards: [Waiting], hidden: [Face], met: [Face], open: [Invitation], friends: [Friend], crews: [Crew], played: Set<String>, ready: [String], rate: Rate?, rated: Bool, off: Set<String>, word: Word?, old: Bool, store: URL?

    init(_ d: [String: Any]) {
        me = Face(d["me"] as? [String: Any] ?? [:]); picked = d.yes("picked"); email = d.text("email"); canMail = d.yes("canMail"); canRing = d.yes("canRing"); offline = d.yes("offline"); home = d.text("at") == "home"; fresh = d.yes("fresh"); taught = d.yes("taught")  // somebody new, and whether they know Golf
        bg = d.text("bg").isEmpty ? "#fbf1dd" : d.text("bg"); game = (d["game"] as? [String: Any]).map(Table.init); cards = d.list("cards").map(Waiting.init)
        hidden = d.list("hid").map(Face.init); met = d.list("met").map(Face.init)  // people from earlier tables, newest first
        open = d.list("open").map(Invitation.init); friends = d.list("pals").map(Friend.init); crews = d.list("groups").map(Crew.init); played = Set(d["played"] as? [String] ?? []); ready = d["ready"] as? [String] ?? []
        rate = (d["rate"] as? [String: Any]).map(Rate.init); rated = d.yes("rated")
        // from the server, once the page has asked it (nowAsk in app.js): games that take a break, a message, and whether this version is an old one
        off = Set(d["off"] as? [String] ?? []); word = Word(d["say"] as? [String: Any])
        let o = d["old"] as? [String: Any], u = o?.text("url") ?? ""
        old = o != nil; store = u.hasPrefix("https://apps.apple.com/") ? URL(string: u) : nil  // nothing but the App Store ever opens
    }
}

extension Dictionary where Key == String, Value == Any {
    func text(_ k: String) -> String { self[k] as? String ?? "" }
    func int(_ k: String) -> Int { (self[k] as? NSNumber)?.intValue ?? 0 }
    func yes(_ k: String) -> Bool { (self[k] as? NSNumber)?.boolValue ?? false }
    func list(_ k: String) -> [[String: Any]] { self[k] as? [[String: Any]] ?? [] }
}
