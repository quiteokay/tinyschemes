import SwiftUI
import UserNotifications

/// "It's your turn", when you aren't in the app. The game server sends it through Apple (hartfordcitygames/_src/server/src/push.js)
@MainActor
final class Alerts: ObservableObject {
    @Published private(set) var on = !Shelf.fresh && UserDefaults.standard.bool(forKey: "alerts.on") { didSet { if !Shelf.fresh { UserDefaults.standard.set(on, forKey: "alerts.on") } } }
    @Published private(set) var blocked = false
    private var address = ""

    /// Ask once, after a first game with friends. Later it's in Settings
    var shouldAsk: Bool { !Shelf.fresh && !on && !UserDefaults.standard.bool(forKey: "alerts.asked") }
    func asked() { if !Shelf.fresh { UserDefaults.standard.set(true, forKey: "alerts.asked") } }

    func turn(_ yes: Bool) async {
        asked()
        guard yes else {
            on = false
            if !address.isEmpty { await Shelf.shared.games.go("push", ["token": address, "dev": Self.testing, "on": false]) }
            UIApplication.shared.unregisterForRemoteNotifications()
            return
        }
        on = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])) ?? false
        blocked = !on
        if on { UIApplication.shared.registerForRemoteNotifications() }
    }

    /// Each time the app opens: is it still allowed? Apple may also have given this iPhone a new address
    func wake() {
        guard on || blocked else { return }
        Task {
            let ok = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus != .denied
            if on, ok { UIApplication.shared.registerForRemoteNotifications(); UNUserNotificationCenter.current().removeAllDeliveredNotifications(); try? await UNUserNotificationCenter.current().setBadgeCount(0) }
            if on, !ok { on = false; blocked = true }
            if ok { blocked = false }
        }
    }

    func got(_ token: Data) {
        address = token.map { String(format: "%02x", $0) }.joined()
        guard on else { return }
        Task { await Shelf.shared.games.go("push", ["token": address, "dev": Self.testing, "on": true]) }
    }

    func forget() {
        on = false; blocked = false; address = ""
        UserDefaults.standard.removeObject(forKey: "alerts.asked")
        UIApplication.shared.unregisterForRemoteNotifications()
    }

    /// Apps started from Xcode get their messages from Apple's test service, those from TestFlight and the App Store from the real one
    private static let testing: Bool = {
        guard let u = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"), let d = try? Data(contentsOf: u) else { return false }
        return String(decoding: d, as: UTF8.self).range(of: "<key>aps-environment</key>\\s*<string>development</string>", options: .regularExpression) != nil
    }()
}

struct AlertsSheet: View {
    @EnvironmentObject private var shelf: Shelf
    @EnvironmentObject private var alerts: Alerts

    var body: some View {
        VStack(spacing: 14) {
            Image(systemName: "bell.badge.fill").font(.system(size: 52)).foregroundStyle(Color.gold, Color.pink).padding(.top, 34).accessibilityHidden(true)
            Text(tr("Shall we tell you when it’s your turn?")).font(.round(.title2, .heavy)).foregroundStyle(Color.ink)
            Text(tr("Some games wait for you for days. You get one message when a friend joins your table or it’s your turn. No ads.")).font(.round(.body, .medium)).foregroundStyle(Color.soft)
            Spacer(minLength: 0)
            Button(tr("Yes, tell me")) { Task { await alerts.turn(true); shelf.sheet = nil } }.buttonStyle(Chunky())
            Button(tr("No, thanks")) { shelf.sheet = nil }.font(.round(.body)).padding(.vertical, 12)
        }
        .multilineTextAlignment(.center).padding(.horizontal, 24).frame(maxWidth: 460).frame(maxWidth: .infinity)
        .presentationBackground(Color.cream).presentationDetents([.height(430)])
        .onDisappear { alerts.asked() }
    }
}
