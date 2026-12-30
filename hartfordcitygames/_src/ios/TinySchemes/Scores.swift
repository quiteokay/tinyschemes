import GameKit
import SwiftUI

// Game Center. Only once the player opens it in the settings: its sign-in window would otherwise come up at every start.
// The leaderboards and achievements with these IDs have to exist in App Store Connect
@MainActor
final class Scores: ObservableObject {
    static let shared = Scores()

    @AppStorage("gameCenter") private(set) var on = false
    @AppStorage("wins") private var wins = 0
    private var opening = false

    func start() {
        guard on else { return }
        Task { // not during the launch: signing in can take a while
            try? await Task.sleep(for: .seconds(4))
            signIn()
        }
    }

    func open() {
        on = true
        if GKLocalPlayer.local.isAuthenticated { return GKAccessPoint.shared.trigger(state: .dashboard) {} }
        opening = true
        signIn()
    }

    private func signIn() {
        GKLocalPlayer.local.authenticateHandler = { [weak self] window, error in
            if let window { Game.shared.top?.present(window, animated: true) }
            else if GKLocalPlayer.local.isAuthenticated, self?.opening == true { GKAccessPoint.shared.trigger(state: .dashboard) {} }
            if let error { print("game center:", error.localizedDescription) }
            if window == nil { self?.opening = false }
        }
    }

    func result(game: String, won: Bool, points: Int, people: Int) {
        if won { wins += 1 }
        guard on, GKLocalPlayer.local.isAuthenticated else { return }
        if won { send(wins, to: "wins") }
        if game == "flap" { send(points, to: "gates") }
        var done: [String] = []
        if won { done.append("first_win") }
        if won && game == "golf" { done.append("golf_win") }
        if won && game == "shanghai" { done.append("shanghai_win") }
        if won && game == "xw" { done.append("crossword") }
        if game == "flap" && points >= 10 { done.append("ten_gates") }
        if people > 1 { done.append("together") }
        let list = done.map { id in
            let a = GKAchievement(identifier: "com.tinyschemes.app." + id)
            a.percentComplete = 100
            a.showsCompletionBanner = true
            return a
        }
        if !list.isEmpty { GKAchievement.report(list) { error in if let error { print("game center:", error.localizedDescription) } } }
    }

    private func send(_ score: Int, to board: String) {
        GKLeaderboard.submitScore(score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: ["com.tinyschemes.app." + board]) { error in
            if let error { print("game center:", error.localizedDescription) }
        }
    }
}
