import SwiftUI

/// What the whole app knows: what the games are doing right now, which sheet is open, who is hidden
@MainActor
final class Shelf: ObservableObject {
    static let shared = Shelf()
    /// The tests start with nothing saved, and save nothing
    nonisolated static let fresh = ProcessInfo.processInfo.arguments.contains("-fresh")

    enum Sheet: Hashable, Identifiable {
        case player(first: Bool), game(String), join, people, alerts, privacy
        var id: Self { self }
    }

    @Published private(set) var now: Now?
    @Published var sheet: Sheet?
    @Published private(set) var note: String?
    @Published private(set) var busy = false
    @Published private(set) var hidden: [Person] { didSet { Self.keep(hidden, "hidden") } }
    @Published private(set) var met: [Person] { didSet { Self.keep(met, "met") } }

    let games = Games(), scores = Scores(), alerts = Alerts()
    private var noteTask: Task<Void, Never>?
    private var hadFriends = false

    /// Somebody from a table, so that you can still report or hide them after the game
    struct Person: Codable, Hashable, Identifiable {
        let id: String, name: String, a: String, g: String, code: String
        init(_ f: Face, _ t: Table?) { id = f.id; name = f.name; a = f.a; g = t?.g ?? ""; code = t?.code ?? "" }
    }

    private init() {
        hidden = Self.kept("hidden")
        met = Self.kept("met")
        games.heard = { [weak self] t, o in self?.hear(t, o) }
    }

    /// Show the start screen? Otherwise a game, or one of the games' own pages
    var home: Bool { now?.home ?? true }
    var offline: Bool { now?.offline ?? false }

    /// The games that wait, without those with somebody you hid
    var cards: [Waiting] {
        let gone = Set(hidden.map(\.id))
        return (now?.cards ?? []).filter { c in !c.with.contains { gone.contains($0.id) } }
    }

    // MARK: what the games tell us

    private func hear(_ t: String, _ o: [String: Any]) {
        switch t {
        case "state":
            let n = Now(o), was = now
            if n == was { return }
            withAnimation(.easeInOut(duration: 0.22)) { now = n }
            if n.home != was?.home { busy = false }
            if let g = n.game {
                for p in g.people where !hidden.contains(where: { $0.id == p.id }) { met = Array(([Person(p, g)] + met.filter { $0.id != p.id }).prefix(30)) }
                if g.play, !g.people.isEmpty { hadFriends = true }
            }
            if n.picked { scores.start() }  // Game Center comes after your name, not on top of it
            if was == nil {
                if !n.picked { sheet = .player(first: true) }
                alerts.wake()
            } else if n.home, was?.home == false, hadFriends, alerts.shouldAsk, sheet == nil {
                sheet = .alerts  // after the first game with friends, not before
            }
        case "toast": say(o.text("m"), Double(max(1500, o.int("ms"))) / 1000)
        case "result": scores.add(o)
        case "share": share(o.text("text"))
        case "buzz": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "erased": forgetAll()
        default: break
        }
    }

    // MARK: what the start screen asks for

    func play(_ g: Game, alone: Bool) {
        sheet = nil
        ask("new", ["g": g.id, "alone": alone])
    }

    func open(_ c: Waiting) { ask("card", c.key) }

    func drop(_ c: Waiting) { Task { await games.go("drop", c.key) } }

    func join(_ code: String) {
        let c = String(code.uppercased().filter { $0.isASCII && $0.isLetter }.prefix(4))
        guard c.count == 4 else { return }
        sheet = nil
        ask("join", ["code": c])
    }

    /// An invite: https://tinyschemes.com/?t=CODE
    func open(_ u: URL) {
        if let c = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "t" })?.value { join(c) }
    }

    func goHome() { Task { await games.go("home") } }

    /// The games' own pages ("set", "account") and the button in the bar ("gear")
    func page(_ which: String) { Task { await games.go(which) } }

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
    func hide(_ p: Person) async -> Bool {
        let r = await games.go("hide", ["k": p.id, "on": true])
        guard r == "ok" else { say(r, 3); return false }
        if !hidden.contains(where: { $0.id == p.id }) { hidden.insert(p, at: 0) }
        met.removeAll { $0.id == p.id }
        if now?.game?.people.contains(where: { $0.id == p.id }) == true { sheet = nil; await games.go("home") }
        for c in now?.cards ?? [] where c.with.contains(where: { $0.id == p.id }) { await games.go("drop", c.key) }
        return true
    }

    func show(_ p: Person) async {
        let r = await games.go("hide", ["k": p.id, "on": false])
        if r == "ok" { hidden.removeAll { $0.id == p.id } } else { say(r, 3) }
    }

    /// Answers "ok" or what went wrong
    func report(_ p: Person, why: String, text: String) async -> String {
        await games.go("report", ["k": p.id, "name": p.name, "why": why, "text": String(text.prefix(1000)), "code": p.code, "g": p.g])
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
        games.forget(); scores.forget(); alerts.forget()
        hidden = []; met = []; hadFriends = false; now = nil
    }

    private func share(_ text: String) {
        guard let top = UIViewController.top else { return }
        let s = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        s.popoverPresentationController?.sourceView = top.view
        s.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 60, width: 0, height: 0)
        top.present(s, animated: true)
    }

    nonisolated static func keep<T: Encodable>(_ v: T, _ name: String) {
        if !fresh, let d = try? JSONEncoder().encode(v) { UserDefaults.standard.set(d, forKey: name) }
    }

    nonisolated static func kept<T: Decodable>(_ name: String) -> [T] {
        guard !fresh, let d = UserDefaults.standard.data(forKey: name) else { return [] }
        return (try? JSONDecoder().decode([T].self, from: d)) ?? []
    }
}
