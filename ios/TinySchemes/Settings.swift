import SwiftUI
import WebKit

/// Behind your picture: who you are, and the settings for the whole app
struct ProfileSheet: View {
    @EnvironmentObject private var shelf: Shelf
    @EnvironmentObject private var alerts: Alerts
    @State private var sure = false
    static let mail = "games@tinyschemes.com"

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button { shelf.sheet = .player(first: false) } label: {
                        HStack(spacing: 14) {
                            FacePic(a: shelf.now?.me.a ?? "", size: 52)
                            VStack(alignment: .leading) { Text(shelf.now?.me.name ?? "").font(.round(.title3, .heavy)).foregroundStyle(Color.ink); Text(tr("Name and picture")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) }
                        }
                    }
                    .accessibilityIdentifier("player")
                }
                Section {
                    Toggle(isOn: Binding(get: { alerts.on }, set: { v in Task { await alerts.turn(v) } })) { Label(tr("“It’s your turn” messages"), systemImage: "bell.fill") }.accessibilityIdentifier("alerts")
                    if alerts.blocked, let u = URL(string: UIApplication.openSettingsURLString) { Link(tr("Notifications are off for this app. Open the iPhone’s Settings"), destination: u).font(.round(.footnote)) }
                    Button { shelf.page("set") } label: { row(tr("Sound, table and cards"), "paintpalette.fill") }.accessibilityIdentifier("look")
                    NavigationLink { PlayersView() } label: { Label(tr("Report or hide a player"), systemImage: "person.crop.circle.badge.exclamationmark") }.accessibilityIdentifier("people")
                }
                Section {
                    if shelf.now?.canMail == true || shelf.now?.email.isEmpty == false {
                        Button { shelf.page("account") } label: { row(tr(shelf.now?.email.isEmpty == false ? "Your account" : "Keep your wins on another phone"), "envelope.fill") }.accessibilityIdentifier("account")
                    }
                    Button(role: .destructive) { sure = true } label: { Label(tr("Delete everything about me"), systemImage: "trash.fill").foregroundStyle(Color.pink) }.accessibilityIdentifier("delete")
                } footer: { Text(tr("You never need an account to play.")) }
                Section {
                    Button { shelf.sheet = .privacy } label: { row(tr("Privacy policy"), "hand.raised.fill") }.accessibilityIdentifier("privacy")
                    if let u = URL(string: "mailto:" + Self.mail) { Link(destination: u) { row(tr("Write to us"), "questionmark.bubble.fill", Self.mail) } }
                } footer: {
                    Text(verbatim: "TinySchemes " + (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "") + " (" + (Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "") + ")").frame(maxWidth: .infinity).padding(.top, 8)
                }
            }
            .font(.round(.body, .semibold)).scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Profile")).navigationBarTitleDisplayMode(.inline)
            .toolbar { Button(tr("Done")) { shelf.sheet = nil }.accessibilityIdentifier("done") }
        }
        .presentationDragIndicator(.visible)
        .confirmationDialog(tr("Delete everything about you?"), isPresented: $sure, titleVisibility: .visible) {
            Button(tr("Delete"), role: .destructive) { Task { let r = await shelf.games.go("erase"); if r != "ok" { shelf.say(r, 3.5) } } }
        } message: { Text(tr("Your player, your saved games, your scores and your account are gone for good, here and on our server.")) }
    }

    private func row(_ t: String, _ icon: String, _ more: String = "") -> some View {
        Label { VStack(alignment: .leading) { Text(t).foregroundStyle(Color.ink); if !more.isEmpty { Text(verbatim: more).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) } } } icon: { Image(systemName: icon) }
    }
}

/// The privacy policy is inside the app, so it's there without internet too
struct PrivacySheet: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        NavigationStack {
            PrivacyPage().background(Color.cream).ignoresSafeArea(edges: .bottom).navigationTitle(tr("Privacy policy")).navigationBarTitleDisplayMode(.inline)
                .toolbar { Button(tr("Done")) { shelf.sheet = shelf.now?.picked == false ? .player(first: true) : shelf.home ? .profile : nil }.accessibilityIdentifier("close") }
        }
    }
}

private struct PrivacyPage: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Files(), forURLScheme: "tiny")
        c.websiteDataStore = .nonPersistent()
        let v = WKWebView(frame: .zero, configuration: c)
        v.navigationDelegate = context.coordinator
        v.isOpaque = false
        v.backgroundColor = .clear
        v.accessibilityIdentifier = "privacy page"
        let lang = String((Bundle.main.preferredLocalizations.first ?? "en").prefix(2))
        if let u = URL(string: "tiny://app/app/privacy/" + (lang == "en" ? "" : "#" + lang)) { v.load(URLRequest(url: u)) }
        return v
    }

    func updateUIView(_ v: WKWebView, context: Context) {}
    func makeCoordinator() -> Links { Links() }

    final class Links: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let u = action.request.url else { return .cancel }
            if u.scheme == "tiny" { return u.path.hasSuffix("/privacy") ? .allow : .cancel }
            if action.navigationType == .linkActivated, ["http", "https", "mailto"].contains(u.scheme) { _ = await UIApplication.shared.open(u) }
            return .cancel
        }
    }
}
