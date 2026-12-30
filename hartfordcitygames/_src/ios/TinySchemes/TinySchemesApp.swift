import AVFoundation
import SwiftUI
import UserNotifications

@main
struct TinySchemesApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    @StateObject private var game = Game.shared
    @Environment(\.scenePhase) private var phase

    init() {
        // Follows the silent switch, and lets the player's own music carry on
        try? AVAudioSession.sharedInstance().setCategory(.ambient, options: .mixWithOthers)
    }

    var body: some Scene {
        WindowGroup {
            RootView(game: game)
                .onOpenURL { game.open($0) }
        }
        .onChange(of: phase) { _, now in
            if now == .active { Notices.shared.seen() }
        }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = Notices.shared // before the launch is over, so a tapped notification isn't lost
        Notices.shared.start()
        Scores.shared.start()
        return true
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        Notices.shared.registered(token.map { String(format: "%02x", $0) }.joined())
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        print("notifications:", error.localizedDescription)
    }
}
