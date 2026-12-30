import Foundation
import WebKit

// The games are part of the app, in the folder Web (made by bundle.py). Their pages live at tiny://app/
final class WebFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "tiny"
    static let host = "app"

    private let root = Bundle.main.bundleURL.appendingPathComponent("Web", isDirectory: true).standardizedFileURL
    private let types = ["html": "text/html; charset=utf-8", "svg": "image/svg+xml", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "mp3": "audio/mpeg", "woff2": "font/woff2", "json": "application/json", "txt": "text/plain; charset=utf-8"]

    // A picture from the games, for the app's own screens: "/app/tiles/golf.webp"
    func file(_ path: String) -> URL? {
        var file = root.appendingPathComponent(path).standardizedFileURL
        if file.pathExtension.isEmpty { file.appendPathComponent("index.html") }
        return file.path.hasPrefix(root.path + "/") ? file : nil
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = url.host == WebFiles.host ? self.file(url.path) : nil
        let data = file.flatMap { try? Data(contentsOf: $0) }
        let type = types[file?.pathExtension ?? ""] ?? "application/octet-stream"
        let head = HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": type, "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-store"
        ])
        guard let head else { return task.didFailWithError(URLError(.badServerResponse)) }
        task.didReceive(head)
        task.didReceive(data ?? Data())
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
