import SwiftUI

/// What the whole app knows: what the games are doing right now, which sheet is open, who is hidden
@MainActor
final class Shelf: ObservableObject {
    static let shared = Shelf()
    /// The tests start with nothing saved, and save nothing
    nonisolated static let fresh = ProcessInfo.processInfo.arguments.contains("-fresh")

    enum Sheet: Hashable, Identifiable {
        case player(first: Bool), game(String), join, people, alerts, paper(Paper), profile, friend(String), crew(Int?), invite([String])
        var id: Self { self }
    }

    @Published private(set) var now: Now?
    @Published var sheet: Sheet? { didSet { if sheet != .player(first: true) { next = nil } } }  // closed without a nickname: nothing happens
    enum Tab: Hashable { case home, play, friends, scores }
    @Published var tab = Tab.home
    /// What opens again when one of the games' own pages closes
    @Published private(set) var after: Sheet?
    @Published private(set) var note: String?
    @Published private(set) var busy = false

    let games = Games(), scores = Scores(), alerts = Alerts()
    private var noteTask: Task<Void, Never>?
    private var hadFriends = false
    /// What you wanted to do when we asked for your nickname
    private var next: (() -> Void)?
    /// What the button under the nickname says
    private(set) var label = "Open the table"

    private init() {
        games.heard = { [weak self] t, o in self?.hear(t, o) }
    }

    /// Show the start screen? Otherwise a game, or one of the games' own pages
    var home: Bool { now?.home ?? true }
    var offline: Bool { now?.offline ?? false }

    /// The games that wait, without those with somebody you hid
    var cards: [Waiting] {
        let gone = Set((now?.hidden ?? []).map(\.id))
        return (now?.cards ?? []).filter { c in !c.with.contains { gone.contains($0.id) } }
    }

    /// Without the games that take a break. Until we know, all of them
    func on(_ games: [Game]) -> [Game] { games.filter { now?.off.contains($0.id) != true } }

    /// "There's a new version", until somebody puts it away. It's back with the next start of the app
    var old: Bool { now?.old == true && !oldSeen }
    @Published var oldSeen = false

    /// Friends' tables that wait for players
    var open: [Invitation] { (now?.open ?? []).filter { now?.off.contains($0.g) != true } }
    var friends: [Friend] { now?.friends ?? [] }
    /// Groups with somebody in them who's still on your list
    var crews: [Crew] { (now?.crews ?? []).filter { !$0.members.isEmpty } }
    func friend(_ id: String) -> Friend? { friends.first { $0.id == id } }

    // MARK: what the games tell us

    private func hear(_ t: String, _ o: [String: Any]) {
        switch t {
        case "state":
            let n = Now(o), was = now
            if n == was { return }
            withAnimation(.easeInOut(duration: 0.22)) { now = n }
            games.view.accessibilityElementsHidden = n.home  // VoiceOver doesn't read the page behind the start screen
            if n.home != was?.home { busy = false }
            if case .game(let id) = sheet, n.off.contains(id) { sheet = nil }
            if let g = n.game, g.play, !g.people.isEmpty { hadFriends = true }
            if n.home, !n.fresh { scores.start() }  // Game Center comes after your first game, not on top of the first screen
            if was == nil {
                alerts.wake()
                if let go = next { next = nil; friendly("Join the table", go) }  // a link opened the app
            } else if n.home, was?.home == false, n.picked, next != nil {
                named()  // back from the page to build your ant
            } else if n.home, was?.home == false, let s = after {
                after = nil
                sheet = s
            } else if n.home, was?.home == false, hadFriends, n.canRing, alerts.shouldAsk, sheet == nil {
                sheet = .alerts  // after the first game with friends, not before
            }
        case "toast": say(o.text("m"), Double(max(1500, o.int("ms"))) / 1000)
        case "ant": Ants.shared.add(o.text("a"), o.text("png"))
        case "result": scores.add(o)
        case "share": share(o.text("text"))
        case "buzz": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "erased": forgetAll()
        case "withf": sheet = .invite([])  // "Play with a friend" after the first game
        case "out": now = nil  // logged out: the next thing we hear comes from somebody new
        default: break
        }
    }

    // MARK: what the start screen asks for

    func play(_ g: Game, alone: Bool) {
        sheet = nil
        if alone { ask("new", ["g": g.id, "alone": true]) } else { friendly { [self] in ask("new", ["g": g.id, "alone": false]) } }
    }

    /// The first game for somebody new: Tiny teaches Golf, then three holes against Tiny
    func quick() { ask("quick", [:]) }

    /// Other people are about to see you: asks for your nickname first, if you haven't picked one
    private func friendly(_ what: String = "Open the table", _ go: @escaping () -> Void) {
        if now?.picked == true { return go() }
        label = what
        next = go
        if now != nil { sheet = .player(first: true) }
    }

    /// You have a nickname now: on with what you wanted to do
    func named() {
        let go = next
        sheet = nil
        go?()
    }

    func open(_ c: Waiting) { ask("card", c.key) }

    /// The tutorial on its own, without a table. Works without internet
    func learn(_ g: Game) {
        sheet = nil
        ask("learn", ["g": g.id])
    }

    /// Opens a table, and then the share sheet with the invitation. empty: without Tiny, because a friend is coming
    func invite(to g: Game, empty: Bool) {
        sheet = nil
        friendly { [self] in ask("invite", ["g": g.id, "empty": empty]) }
    }

    func star(_ f: Friend) { Task { await games.go("fav", ["k": f.id]) } }

    /// A new group (id: nil), a changed one, or one without members: that deletes it
    func save(crew id: Int?, name: String, members: [String]) {
        sheet = nil
        Task { await games.go("group", ["i": id ?? -1, "n": name, "m": members]) }
    }

    func lookForFriends() { Task { await games.go("friends") } }

    func drop(_ c: Waiting) { Task { await games.go("drop", c.key) } }

    func join(_ code: String) {
        let c = String(code.uppercased().filter { $0.isASCII && $0.isLetter }.prefix(4))
        guard c.count == 4 else { return }
        sheet = nil
        friendly("Join the table") { [self] in ask("join", ["code": c]) }
    }

    /// A link to tinyschemes.com, tapped in Messages for example. With ?t=CODE it's an invite, without it just opens the app
    func open(_ u: URL) {
        if let c = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "t" })?.value { join(c) }
    }

    /// Puts the message on Home away. The page remembers which one
    func heard() { Task { await games.go("unsay") } }

    func goHome() { Task { await games.go("home") } }

    /// The games' own pages ("player", "rates") and the button in the bar ("gear")
    func page(_ which: String, from: Sheet? = nil) {
        let go = next
        sheet = nil
        next = go  // building an ant on the way to a table
        after = from
        Task { await games.go(which) }
    }

    private func ask(_ what: String, _ o: [String: Any]) {
        busy = true
        Task {
            let r = await games.go(what, o)
            if r != "ok" { say(r, 3) }
            try? await Task.sleep(nanoseconds: 5_000_000_000)  // looking for a table takes a moment
            busy = false
        }
    }

    func say(_ text: String, _ seconds: Double = 2.6) {
        busy = false
        withAnimation(.spring(duration: 0.3)) { note = text }
        UIAccessibility.post(notification: .announcement, argument: text)
        noteTask?.cancel()
        noteTask = Task {
            try? await Task.sleep(nanoseconds: UInt64(seconds * 1e9))
            if !Task.isCancelled { withAnimation { note = nil } }
        }
    }

    // MARK: other people

    /// Neither of you sees the other's tables any more. If you're at one together, you leave it
    func hide(_ p: Face) async -> Bool {
        let r = await games.go("hide", ["k": p.id, "on": true])
        guard r == "ok" else { say(r, 3); return false }
        await leave(p)
        return true
    }

    private func leave(_ p: Face) async {
        if now?.game?.people.contains(where: { $0.id == p.id }) == true { sheet = nil; await games.go("home") }
        for c in now?.cards ?? [] where c.with.contains(where: { $0.id == p.id }) { await games.go("drop", c.key) }
    }

    func show(_ p: Face) async {
        let r = await games.go("hide", ["k": p.id, "on": false])
        if r != "ok" { say(r, 3) }
    }

    /// Sends us an email, and hides them too. Answers "ok" or what went wrong
    func report(_ p: Face, why: String, text: String) async -> String {
        let r = await games.go("report", ["k": p.id, "name": p.name, "why": why, "text": String(text.prefix(400)), "code": now?.game?.code ?? "", "g": now?.game?.g ?? ""])
        if r == "ok" || r.contains("won’t see this player") { await leave(p) }  // the server hides them in any case, even if the report didn't reach us
        return r
    }

    // MARK: the rest

    func sleep() {
        let task = UIApplication.shared.beginBackgroundTask()
        Task {
            await games.go("sleep")
            games.save()
            UIApplication.shared.endBackgroundTask(task)
        }
    }

    func wake() {
        Task { await games.go("wake") }
        if now != nil { alerts.wake() }
    }

    private func forgetAll() {
        games.forget(); scores.forget(); alerts.forget(); next = nil
        hadFriends = false; now = nil; after = nil; tab = .home
    }

    private func share(_ text: String) {
        guard let top = UIViewController.top else { return }
        let s = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        s.popoverPresentationController?.sourceView = top.view
        s.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 60, width: 0, height: 0)
        top.present(s, animated: true)
    }
}
