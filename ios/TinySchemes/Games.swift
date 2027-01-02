import SwiftUI
import WebKit

/// The games. They are pages inside the app (ios/_web), so they also work without internet. This class shows them and talks to them:
/// `go` asks the page for something, `heard` is called with what the page tells the app. The other half is ios/tools/bridge.js.
@MainActor
final class Games: NSObject {
    let view: WKWebView
    var heard: ((String, [String: Any]) -> Void)?
    private(set) var ready = false
    private let copy = Copy()
    private var restoring = false
    private static let start = URL(string: "tiny://app/")!

    override init() {
        let c = WKWebViewConfiguration(), test = UserDefaults.standard
        c.setURLSchemeHandler(Files(), forURLScheme: "tiny")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        if Shelf.fresh { c.websiteDataStore = .nonPersistent() }
        let lang = String((Bundle.main.preferredLocalizations.first ?? "en").prefix(2))
        let bridge = ((try? String(contentsOf: Files.root.appendingPathComponent("app/bridge.js"), encoding: .utf8)) ?? "")
            .replacingOccurrences(of: "__LANG__", with: lang)
            .replacingOccurrences(of: "__V__", with: Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "")
            .replacingOccurrences(of: "__SRV__", with: test.string(forKey: "srv") ?? "")  // only the tests use another server
        c.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-stars") {  // for the tests: as if somebody had played Wing by Wing for seven minutes just now
            c.userContentController.addUserScript(WKUserScript(source: "if (window === top && !localStorage.getItem('golf.rate')) localStorage.setItem('golf.rate', JSON.stringify({ flap: { m: 420, at: 3, t: Date.now() } }))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        view = WKWebView(frame: .zero, configuration: c)
        super.init()
        view.configuration.userContentController.add(Ear(self), name: "tiny")
        view.navigationDelegate = self
        view.uiDelegate = self
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.bounces = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.allowsLinkPreview = false
        #if DEBUG
        view.isInspectable = true
        #endif
        view.load(URLRequest(url: Self.start))
    }

    /// Answers "ok", or what went wrong in the phone's language
    @discardableResult
    func go(_ what: String, _ o: [String: Any] = [:]) async -> String {
        for _ in 0..<200 where !ready { try? await Task.sleep(nanoseconds: 50_000_000) }
        do {
            return try await view.callAsyncJavaScript("return await IOSAPP.go(a, o)", arguments: ["a": what, "o": o], in: nil, contentWorld: .page) as? String ?? "ok"
        } catch {
            print("TinySchemes:", what, error)
            return tr("Try again")
        }
    }

    func save() { copy.save() }

    /// Everything about this player goes
    func forget() { copy.clear(); copy.save() }

    fileprivate func hear(_ t: String, _ o: [String: Any]) {
        switch t {
        case "boot":
            if restoring { restoring = false } else if o.yes("empty"), copy.holdsPlayer { restore() }
        case "keep": if !restoring { copy.put(o.text("k"), o["v"] as? String) }
        case "forget": if !restoring { copy.clear() }
        case "log": print("TinySchemes page:", o.text("m"))
        default:
            guard !restoring else { return }
            if t == "state" { ready = true }
            heard?(t, o)
        }
    }

    /// iOS has thrown away what the page had stored: put the app's copy back
    private func restore() {
        restoring = true
        Task {
            _ = try? await view.callAsyncJavaScript("localStorage.clear(); for (var k in all) localStorage.setItem(k, all[k]); location.reload()", arguments: ["all": copy.all], in: nil, contentWorld: .page)
        }
    }

    /// The page may only reach the app through this, and it doesn't keep the app from being closed
    private final class Ear: NSObject, WKScriptMessageHandler {
        weak var games: Games?
        init(_ g: Games) { games = g }

        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
            guard m.frameInfo.securityOrigin.protocol == "tiny", let o = m.body as? [String: Any] else { return }
            games?.hear(o.text("t"), o)
        }
    }
}

extension Games: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = action.request.url else { return .cancel }
        if u.scheme == "tiny" || u.scheme == "about" || u.scheme == "blob" {
            if action.targetFrame?.isMainFrame == true, let p = Paper(rawValue: u.lastPathComponent) { Shelf.shared.sheet = .paper(p); return .cancel }
            return .allow
        }
        if action.navigationType == .linkActivated { away(u) }
        return .cancel  // nothing from anywhere else is ever shown inside the app
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = action.request.url { away(u) }
        return nil
    }

    private func away(_ u: URL) {
        if u.scheme == "tiny" { if let p = Paper(rawValue: u.lastPathComponent) { Shelf.shared.sheet = .paper(p) } } else if ["http", "https", "mailto"].contains(u.scheme) { UIApplication.shared.open(u) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.load(URLRequest(url: Self.start))
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        _ = await ask(message, no: nil)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await ask(message, no: tr("Cancel"))
    }

    private func ask(_ text: String, no: String?) async -> Bool {
        guard let top = UIViewController.top else { return false }
        return await withCheckedContinuation { answer in
            let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
            if let no { a.addAction(UIAlertAction(title: no, style: .cancel) { _ in answer.resume(returning: false) }) }
            a.addAction(UIAlertAction(title: tr("OK"), style: .default) { _ in answer.resume(returning: true) })
            top.present(a, animated: true)
        }
    }
}

extension UIViewController {
    /// Whatever is in front
    static var top: UIViewController? {
        let w = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
        var v = w?.rootViewController
        while let p = v?.presentedViewController, !p.isBeingDismissed { v = p }
        return v
    }
}

struct GamesView: UIViewRepresentable {
    let games: Games
    func makeUIView(context: Context) -> WKWebView { games.view }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// Hands the pages, pictures and sounds in ios/_web to the web view. Nothing is loaded from a website.
final class Files: NSObject, WKURLSchemeHandler {
    nonisolated static let root = Bundle.main.bundleURL.appendingPathComponent("_web", isDirectory: true)
    private static let kinds = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "json": "application/json", "svg": "image/svg+xml", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "mp3": "audio/mpeg", "m4a": "audio/mp4", "wav": "audio/wav", "woff2": "font/woff2", "txt": "text/plain; charset=utf-8"]

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        let u = task.request.url ?? Files.root, asked = URLComponents(url: u, resolvingAgainstBaseURL: false)?.path ?? "/"
        var file = Files.root.appendingPathComponent(asked).standardizedFileURL
        var folder: ObjCBool = false
        if FileManager.default.fileExists(atPath: file.path, isDirectory: &folder), folder.boolValue { file.appendPathComponent("index.html") }
        guard file.path.hasPrefix(Files.root.standardizedFileURL.path + "/"), let all = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            answer(task, u, 404, Data(), [:])
            return
        }
        let kind = ["Content-Type": Files.kinds[file.pathExtension] ?? "application/octet-stream", "Cache-Control": "no-cache", "Accept-Ranges": "bytes"]
        // sounds are asked for in pieces: "bytes=0-1"
        if let r = task.request.value(forHTTPHeaderField: "Range"), r.hasPrefix("bytes="), !all.isEmpty {
            let ends = r.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false).map { Int($0) }
            let from = min(max(0, ends.first.flatMap { $0 } ?? 0), all.count - 1), to = min(max(from, (ends.count > 1 ? ends[1] : nil) ?? all.count - 1), all.count - 1)
            answer(task, u, 206, all.subdata(in: from..<(to + 1)), kind.merging(["Content-Range": "bytes \(from)-\(to)/\(all.count)"]) { $1 })
        } else {
            answer(task, u, 200, all, kind)
        }
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}  // every answer is complete before this could be called

    private func answer(_ task: any WKURLSchemeTask, _ u: URL, _ status: Int, _ d: Data, _ h: [String: String]) {
        guard let r = HTTPURLResponse(url: u, statusCode: status, httpVersion: "HTTP/1.1", headerFields: h.merging(["Content-Length": "\(d.count)"]) { $1 }) else { return }
        task.didReceive(r)
        task.didReceive(d)
        task.didFinish()
    }
}

/// A second copy of the saved games and the player, in the app's own folder (so it's also in the iPhone's backup)
@MainActor
private final class Copy {
    private(set) var all: [String: String] = [:]
    private var later: Task<Void, Never>?
    private let file: URL = {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent("games.json")
    }()

    init() {
        if !Shelf.fresh, let d = try? Data(contentsOf: file) { all = (try? JSONDecoder().decode([String: String].self, from: d)) ?? [:] }
    }

    var holdsPlayer: Bool { all["golf.me"] != nil }

    func put(_ k: String, _ v: String?) {
        guard !k.isEmpty, all[k] != v else { return }
        all[k] = v
        guard later == nil else { return }
        later = Task { try? await Task.sleep(nanoseconds: 1_500_000_000); self.save() }
    }

    func clear() { all = [:] }

    func save() {
        later?.cancel()
        later = nil
        if !Shelf.fresh, let d = try? JSONEncoder().encode(all) { try? d.write(to: file, options: .atomic) }
    }
}
