import GameKit
import SwiftUI

/// Best scores and medals: kept on the iPhone, and in Game Center if you're signed in there.
/// The names below ("golf.best", "medal.first") have to exist in App Store Connect, see ios/APP-STORE.md
@MainActor
final class Scores: ObservableObject {
    struct Score: Codable { var played = 0, won = 0; var best: Int? }
    struct Saved: Codable { var games: [String: Score] = [:]; var medals: Set<String> = []; var seen: [String] = [] }

    struct Medal: Identifiable {
        let id: String, name: String, line: String, icon: String
        static let all = [
            Medal(id: "first", name: tr("First win"), line: tr("Win any game"), icon: "star.fill"),
            Medal(id: "together", name: tr("Better together"), line: tr("Finish a game with a friend"), icon: "person.2.fill"),
            Medal(id: "hard", name: tr("Outfoxed Schemer"), line: tr("Win against a hard computer"), icon: "brain.head.profile.fill"),
            Medal(id: "under", name: tr("Below zero"), line: tr("Finish Golf with less than 0 points"), icon: "figure.golf"),
            Medal(id: "five", name: tr("Curious ant"), line: tr("Finish five different games"), icon: "square.grid.2x2.fill"),
            Medal(id: "ten", name: tr("Ten wins"), line: tr("Win ten times"), icon: "crown.fill"),
        ]
    }

    @Published private(set) var all: Saved { didSet { if !Shelf.fresh, let d = try? JSONEncoder().encode(all) { UserDefaults.standard.set(d, forKey: "scores") } } }
    @Published private(set) var center = false

    init() { all = Shelf.fresh ? Saved() : UserDefaults.standard.data(forKey: "scores").flatMap { try? JSONDecoder().decode(Saved.self, from: $0) } ?? Saved() }

    /// Signs in to Game Center. Without it everything else works the same
    func start() {
        guard !Shelf.fresh, GKLocalPlayer.local.authenticateHandler == nil else { return }
        GKLocalPlayer.local.authenticateHandler = { [weak self] screen, error in
            Task { @MainActor in
                if let screen { UIViewController.top?.present(screen, animated: true) }
                if let error { print("TinySchemes: Game Center,", error.localizedDescription) }
                self?.center = GKLocalPlayer.local.isAuthenticated
                self?.send()
            }
        }
    }

    /// A game has ended
    func add(_ o: [String: Any]) {
        let id = o.text("id"), g = Game.named(o.text("g")), won = o.yes("won"), score = o.int("score"), friends = !o.yes("alone"), whole = !o.yes("short")  // the first game of Golf has three holes: it counts as played, not as a record
        var n = all
        guard !n.seen.contains(id) else { return }
        n.seen = Array((n.seen + [id]).suffix(40))
        var s = n.games[g.id] ?? Score()
        s.played += 1
        if won { s.won += 1 }
        if !whole {} else if g.best == .low { s.best = min(s.best ?? score, score) } else if g.best == .high, score > 0 { s.best = max(s.best ?? 0, score) }
        n.games[g.id] = s
        if won { n.medals.insert("first") }
        if won, o.yes("hard") { n.medals.insert("hard") }
        if friends { n.medals.insert("together") }
        if g.id == "golf", whole, score < 0 { n.medals.insert("under") }
        if n.games.count >= 5 { n.medals.insert("five") }
        if n.games.values.reduce(0, { $0 + $1.won }) >= 10 { n.medals.insert("ten") }
        all = n
        send()
    }

    /// Everything again each time: Game Center keeps the best, so nothing played without internet is lost
    private func send() {
        guard GKLocalPlayer.local.isAuthenticated else { return }
        for (g, s) in all.games {
            if let b = s.best { GKLeaderboard.submitScore(b, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [g + ".best"]) { e in if let e { print("TinySchemes: score,", e.localizedDescription) } } }
        }
        let list = Medal.all.map { m -> GKAchievement in
            let a = GKAchievement(identifier: "medal." + m.id)
            a.percentComplete = progress(m.id) * 100
            a.showsCompletionBanner = true
            return a
        }
        GKAchievement.report(list.filter { $0.percentComplete > 0 }) { e in if let e { print("TinySchemes: medal,", e.localizedDescription) } }
    }

    func progress(_ medal: String) -> Double {
        if all.medals.contains(medal) { return 1 }
        if medal == "five" { return min(1, Double(all.games.count) / 5) }
        if medal == "ten" { return min(1, Double(all.games.values.reduce(0) { $0 + $1.won }) / 10) }
        return 0
    }

    func forget() { all = Saved() }

    func open(_ what: GKGameCenterViewControllerState) { GKAccessPoint.shared.trigger(state: what) {} }
}

struct ScoresView: View {
    @EnvironmentObject private var scores: Scores

    var body: some View {
        NavigationStack {
            List {
                Section {
                    if scores.center {
                        Button { scores.open(.leaderboards) } label: { Label(tr("Compare with friends"), systemImage: "list.number") }
                        Button { scores.open(.achievements) } label: { Label(tr("Medals in Game Center"), systemImage: "medal.fill") }
                    } else {
                        Label(tr("Sign in to Game Center in the iPhone’s Settings to compare scores with friends."), systemImage: "gamecontroller.fill").foregroundStyle(Color.soft)
                    }
                } header: { Text(verbatim: "Game Center") }
                Section(tr("Your best")) {
                    if scores.all.games.isEmpty { Text(tr("Finish a game, and it shows up here.")).foregroundStyle(Color.soft) }
                    ForEach(Game.all.filter { scores.all.games[$0.id] != nil }) { g in
                        let s = scores.all.games[g.id] ?? .init()
                        HStack(spacing: 14) {
                            Tile(game: g.id).frame(width: 46).clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                            VStack(alignment: .leading) {
                                Text(g.name).font(.round(.headline))
                                Text(tr("Played %lld, won %lld", s.played, s.won)).font(.round(.footnote, .medium)).foregroundStyle(Color.soft)
                            }
                            Spacer()
                            if let b = s.best { VStack(alignment: .trailing) { Text(b, format: .number).font(.round(.title2, .heavy)).foregroundStyle(Color.pink); Text(g.bestName).font(.round(.caption2, .semibold)).foregroundStyle(Color.soft) } }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
                Section(tr("Medals")) {
                    ForEach(Scores.Medal.all) { m in
                        let p = scores.progress(m.id)
                        HStack(spacing: 14) {
                            Image(systemName: m.icon).font(.title3).foregroundStyle(p == 1 ? Color.ink : Color.sand).frame(width: 46, height: 46).background(p == 1 ? Color.gold : Color.cream, in: Circle())
                            VStack(alignment: .leading) { Text(m.name).font(.round(.headline)); Text(m.line).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) }
                            Spacer()
                            if p == 1 { Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.pink).accessibilityLabel(tr("Done")) } else if p > 0 { Text(p, format: .percent.precision(.fractionLength(0))).font(.round(.caption)).foregroundStyle(Color.soft) }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            .font(.round(.body, .semibold)).scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Scores"))
        }
    }
}
