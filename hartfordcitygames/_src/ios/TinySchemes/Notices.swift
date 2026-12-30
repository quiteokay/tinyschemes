import SwiftUI
import UserNotifications

// "It's your turn". The game server sends it through Apple when a table waits for this player and the app is closed (server/src/push.js)
@MainActor
final class Notices: NSObject, ObservableObject {
    static let shared = Notices()

    @AppStorage("notices") private var wanted = true // the switch in the settings
    @Published private(set) var status = UNAuthorizationStatus.notDetermined
    private var token = UserDefaults.standard.string(forKey: "token") ?? ""
    #if DEBUG
    private let kind = "dev"
    #else
    private let kind = "live"
    #endif

    var on: Bool { wanted && status == .authorized }

    func start() {
        Task {
            await refresh()
            if on { UIApplication.shared.registerForRemoteNotifications() }
        }
    }

    private func refresh() async { status = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus }

    // Asked once, when a game with other people begins: that's when it makes sense
    func ask() {
        Task {
            await refresh()
            if wanted && status == .notDetermined { await allow() }
        }
    }

    private func allow() async {
        _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
        await refresh()
        if status == .authorized { UIApplication.shared.registerForRemoteNotifications() }
    }

    func turn(_ on: Bool) {
        wanted = on
        guard on else { return tell() }
        Task {
            await refresh()
            if status == .notDetermined { return await allow() }
            if status == .authorized { return UIApplication.shared.registerForRemoteNotifications() }
            // switched off for the app: only the player can change that, in the iPhone's settings
            if let url = URL(string: UIApplication.openNotificationSettingsURLString) { await UIApplication.shared.open(url) }
        }
    }

    func registered(_ new: String) {
        token = new
        UserDefaults.standard.set(new, forKey: "token")
        tell()
    }

    func ready() { if !token.isEmpty { tell() } }

    private func tell() {
        guard !token.isEmpty else { return }
        Game.shared.call("TinyApp.device(t, e, off)", ["t": token, "e": kind, "off": !wanted])
    }

    // The app is open: whatever was waiting has been seen
    func seen() {
        let center = UNUserNotificationCenter.current()
        center.setBadgeCount(0)
        center.removeAllDeliveredNotifications()
        Task { await refresh() }
    }
}

extension Notices: UNUserNotificationCenterDelegate {
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [] }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        guard let code = response.notification.request.content.userInfo["t"] as? String else { return }
        await MainActor.run { Game.shared.join(code) }
    }
}
