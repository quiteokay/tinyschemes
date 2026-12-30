import Network
import SafariServices
import SwiftUI
import WebKit

// The web view with the games, and what connects them to the iPhone
@MainActor
final class Game: NSObject, ObservableObject {
    static let shared = Game()
    static let site = "tinyschemes.com"
    static let start = URL(string: "tiny://app/")!

    @Published private(set) var front: Front?
    @Published var playing = false // a game, or one of the games' own windows, is in front of the start screen
    @Published private(set) var toast: String?
    @Published private(set) var online = true
    @AppStorage("haptics") var haptics = true

    let web: WKWebView
    let files = WebFiles()
    private let net = NWPathMonitor()
    private var toastCount = 0
    private var later: [() -> Void] = [] // for when the games are ready
    private let tap = UISelectionFeedbackGenerator()
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)

    private override init() {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(files, forURLScheme: WebFiles.scheme)
        setup.allowsInlineMediaPlayback = true
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.applicationNameForUserAgent = "Version/\(UIDevice.current.systemVersion) Mobile/15E148 Safari/604.1 TinySchemesApp/1.0"
        setup.userContentController.addUserScript(WKUserScript(source: Bridge.script, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        web = WKWebView(frame: .zero, configuration: setup)
        super.init()

        web.configuration.userContentController.add(self, name: "app")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never // the games keep clear of the notch themselves
        #if DEBUG
        web.isInspectable = true // Safari on the Mac > Develop > iPhone
        #endif
        net.pathUpdateHandler = { [weak self] path in
            let up = path.status == .satisfied
            Task { @MainActor in self?.online = up }
        }
        net.start(queue: .main)
        web.load(URLRequest(url: Game.start))
    }

    // ---- from the start screen to the games. The functions are window.TinyApp in src/app.js
    func call(_ code: String, _ values: [String: Any] = [:]) {
        guard front != nil else { return later.append { [weak self] in self?.call(code, values) } }
        web.callAsyncJavaScript(code, arguments: values, in: nil, in: .page) { result in
            if case .failure(let error) = result { print("games:", code, error) }
        }
    }
    func open(_ tile: Front.Tile) {
        playing = true
        call("TinyApp.open(g)", ["g": tile.g])
    }
    func join(_ code: String) { call("TinyApp.join(c)", ["c": code]) }
    func card(_ card: Front.Card, away: Bool = false) { call("TinyApp.card(i, x)", ["i": card.i, "x": away]) }

    // An invite: https://tinyschemes.com/?t=CODE
    func open(_ url: URL) {
        guard url.host == Game.site,
              let code = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "t" })?.value,
              code.range(of: "^[A-Za-z]{4}$", options: .regularExpression) != nil else { return }
        join(code)
    }

    func feel(_ strength: String = "tap") {
        guard haptics else { return }
        switch strength {
        case "heavy": heavy.impactOccurred()
        case "medium": medium.impactOccurred()
        default: tap.selectionChanged()
        }
    }

    #if DEBUG
    // for checking a build without a finger: TINY_DO holds what to do in the games once they are there
    private func try_() {
        guard let code = ProcessInfo.processInfo.environment["TINY_DO"] else { return }
        Task {
            try? await Task.sleep(for: .seconds(2))
            print("TINY_DO", code)
            call(code)
        }
    }
    #endif

    func say(_ text: String) {
        toastCount += 1
        let mine = toastCount
        toast = text
        Task {
            try? await Task.sleep(for: .seconds(text.hasSuffix("…") ? 13 : 3.5))
            if mine == toastCount { toast = nil }
        }
    }

    func picture(_ path: String) -> UIImage? {
        guard let file = files.file(path) else { return nil }
        return UIImage(contentsOfFile: file.path)
    }

    // ---- things that come up in front of everything
    var top: UIViewController? {
        var top = web.window?.rootViewController
        while let next = top?.presentedViewController { top = next }
        return top
    }

    private func share(_ text: String) {
        guard !text.isEmpty, let top else { return }
        let sheet = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = web // needed on the iPad
        sheet.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 1, height: 1)
        top.present(sheet, animated: true)
    }

    // The website's pages, such as "What we store"
    func page(_ path: String) {
        let lang = front?.lang ?? "en"
        if let url = URL(string: "https://\(Game.site)\(path)\(lang == "en" ? "" : "#" + lang)") { show(url) }
    }

    private func show(_ url: URL) {
        if url.scheme == WebFiles.scheme { return page(url.path + "/") }
        if url.scheme == "https" || url.scheme == "http" {
            top?.present(SFSafariViewController(url: url), animated: true)
        } else if url.scheme == "mailto" {
            UIApplication.shared.open(url)
        }
    }
}

extension Game: WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.securityOrigin.host == WebFiles.host, let m = message.body as? [String: Any] else { return }
        switch m["kind"] as? String {
        case "home":
            guard let new = Front(m) else { return }
            let first = front == nil
            if new != front { front = new }
            if playing == new.at { playing = !new.at }
            if playing { toast = nil }
            if first {
                later.forEach { $0() }
                later = []
                Notices.shared.ready()
                #if DEBUG
                try_()
                #endif
            }
        case "share": share(String((m["text"] as? String ?? "").prefix(2000)))
        case "haptic": feel(m["strength"] as? String ?? "tap")
        case "toast": if !playing { say(m["t"] as? String ?? "") }
        case "turns": if front?.push == true { Notices.shared.ask() }
        case "result": Scores.shared.result(game: m["g"] as? String ?? "", won: m["win"] as? Bool ?? false, points: m["n"] as? Int ?? 0, people: m["ppl"] as? Int ?? 1)
        default: break
        }
    }
}

extension Game: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, let frame = action.targetFrame, frame.isMainFrame else { return .allow }
        if url.scheme == WebFiles.scheme { return .allow }
        show(url)
        return .cancel
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { // iOS needed the memory. Games are saved
        playing = false
        webView.load(URLRequest(url: Game.start))
    }
}

extension Game: WKUIDelegate {
    // Links that want a new window
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { show(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        _ = await ask(message, cancel: false)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await ask(message, cancel: true)
    }

    private func ask(_ message: String, cancel: Bool) async -> Bool {
        guard let top else { return false }
        return await withCheckedContinuation { answer in
            let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            if cancel { box.addAction(UIAlertAction(title: String(localized: "Cancel"), style: .cancel) { _ in answer.resume(returning: false) }) }
            box.addAction(UIAlertAction(title: String(localized: "OK"), style: .default) { _ in answer.resume(returning: true) })
            top.present(box, animated: true)
        }
    }
}
