import SwiftUI
import UserNotifications

@main
struct TinySchemesApp: App {
    @UIApplicationDelegateAdaptor(Delegate.self) private var delegate
    @Environment(\.scenePhase) private var phase
    @StateObject private var shelf = Shelf.shared

    var body: some Scene {
        WindowGroup {
            Root()
                .environmentObject(shelf)
                .environmentObject(shelf.scores)
                .environmentObject(shelf.alerts)
                .onOpenURL { shelf.open($0) }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { if let u = $0.webpageURL { shelf.open(u) } }
        }
        .onChange(of: phase) { _, now in
            if now == .background { shelf.sleep() } else if now == .active { shelf.wake() }
        }
    }
}

/// Only for "It's your turn": Apple tells the app its push address here, and which message somebody tapped
final class Delegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        Shelf.shared.alerts.got(deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        print("TinySchemes: no push address,", error.localizedDescription)
    }

    // the app is open: show it, unless that table is on the screen already
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        let code = notification.request.content.userInfo["code"] as? String ?? ""
        DispatchQueue.main.async { done(Shelf.shared.now?.game?.code == code ? [] : [.banner, .list, .sound]) }
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) {
        let code = response.notification.request.content.userInfo["code"] as? String ?? ""
        DispatchQueue.main.async { Shelf.shared.join(code); done() }
    }
}
