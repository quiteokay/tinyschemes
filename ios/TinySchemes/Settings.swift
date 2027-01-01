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
                    NavigationLink { PlayerSheet(first: false) } label: {
                        HStack(spacing: 14) { FacePic(a: shelf.now?.me.a ?? "", size: 52); Text(shelf.now?.me.name ?? "").font(.round(.title3, .heavy)).foregroundStyle(Color.ink) }
                    }
                    .accessibilityLabel(tr("Nickname and picture")).accessibilityValue(shelf.now?.me.name ?? "").accessibilityIdentifier("player")
                    if !mail.isEmpty || shelf.now?.canMail == true {
                        NavigationLink { AccountView() } label: { mail.isEmpty ? row(tr("Save account or log in"), "envelope.fill", tr("Keep your wins, play on any device")) : row(tr("Your account"), "envelope.fill", mail) }.accessibilityIdentifier("account")
                    }
                }
                Section {
                    if shelf.now?.canRing == true {  // only once the game server can send them
                        Toggle(isOn: Binding(get: { alerts.on }, set: { v in Task { await alerts.turn(v) } })) { Label(tr("“It’s your turn” messages"), systemImage: "bell.fill") }.accessibilityIdentifier("alerts")
                        if alerts.blocked, let u = URL(string: UIApplication.openSettingsURLString) { Link(tr("Notifications are off for this app. Open the iPhone’s Settings"), destination: u).font(.round(.footnote)) }
                    }
                    NavigationLink { LookView() } label: { row(tr("Sound, table, and cards"), "paintpalette.fill") }.accessibilityIdentifier("look")
                    if UIApplication.shared.supportsAlternateIcons { NavigationLink { IconView() } label: { row(tr("App icon"), "app.fill") }.accessibilityIdentifier("icon") }
                    NavigationLink { PlayersView() } label: { row(tr("Report or hide a player"), "person.crop.circle.badge.exclamationmark") }.accessibilityIdentifier("people")
                }
                if shelf.now?.rated == true || shelf.now?.allRatings == true {
                    Section {
                        if shelf.now?.rated == true { page("rates") { row(tr("Your ratings"), "star.fill", tr("Change the stars you gave")) } }
                        if shelf.now?.allRatings == true { page("rall") { row("Everyone’s ratings", "chart.bar.fill", "Only your account has this") } }  // for one person
                    }
                }
                Section {
                    if shelf.now?.canMail == true { NavigationLink { FeedbackView() } label: { row(tr("Send feedback"), "questionmark.bubble.fill", tr("A problem, an idea, a question")) }.accessibilityIdentifier("feedback") }
                    else if let u = URL(string: "mailto:" + Self.mail) { Link(destination: u) { row(tr("Write to us"), "questionmark.bubble.fill", Self.mail) } }
                    NavigationLink { PrivacyView() } label: { row(tr("Privacy policy"), "hand.raised.fill") }.accessibilityIdentifier("privacy")
                }
                Section {
                    Button(role: .destructive) { sure = true } label: { Label(tr("Delete everything about me"), systemImage: "trash.fill").foregroundStyle(Color.pink) }.accessibilityIdentifier("delete")
                } footer: {
                    Text(verbatim: "TinySchemes " + (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "") + " (" + (Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "") + ")").frame(maxWidth: .infinity).padding(.top, 8)
                }
            }
            .font(.round(.body, .semibold)).scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Profile")).navigationBarTitleDisplayMode(.inline)
            .toolbar { Button(tr("Done")) { shelf.sheet = nil }.accessibilityIdentifier("done") }
        }
        .presentationDragIndicator(.visible)
        .task { await shelf.games.go("ratings") }
        .alert(tr("Delete everything about you?"), isPresented: $sure) {
            Button(tr("Cancel"), role: .cancel) {}
            Button(tr("Delete"), role: .destructive) { Task { let r = await shelf.games.go("erase"); if r != "ok" { shelf.say(r, 3.5) } } }
        } message: { Text(tr("Your player, your saved games, your scores, and your account are gone for good, here and on our server.")) }
    }

    private var mail: String { shelf.now?.email ?? "" }

    /// One of the games' own pages. It closes this sheet, and the way back opens it again
    private func page<L: View>(_ which: String, @ViewBuilder _ label: () -> L) -> some View {
        Button { shelf.page(which, from: .profile) } label: { HStack { label(); Spacer(minLength: 4); Image(systemName: "chevron.forward").font(.footnote.bold()).foregroundStyle(Color(.tertiaryLabel)) } }.accessibilityIdentifier(which)
    }

    private func row(_ t: String, _ icon: String, _ more: String = "") -> some View {
        Label { VStack(alignment: .leading) { Text(t).foregroundStyle(Color.ink); if !more.isEmpty { Text(verbatim: more).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) } } } icon: { Image(systemName: icon).foregroundStyle(Color.pink) }
    }
}

/// The privacy policy is inside the app, so it's there without internet too
struct PrivacySheet: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        NavigationStack {
            PrivacyView().toolbar { Button(tr("Done")) { shelf.sheet = shelf.now?.picked == false ? .player(first: true) : nil }.accessibilityIdentifier("close") }
        }
    }
}

struct PrivacyView: View {
    var body: some View { PrivacyPage().background(Color.cream).ignoresSafeArea(edges: .bottom).navigationTitle(tr("Privacy policy")).navigationBarTitleDisplayMode(.inline) }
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
        let wait = context.coordinator.wait
        wait.translatesAutoresizingMaskIntoConstraints = false
        v.addSubview(wait)
        NSLayoutConstraint.activate([wait.centerXAnchor.constraint(equalTo: v.centerXAnchor), wait.centerYAnchor.constraint(equalTo: v.centerYAnchor)])
        context.coordinator.load(v)
        return v
    }

    func updateUIView(_ v: WKWebView, context: Context) {}
    func makeCoordinator() -> Links { Links() }

    final class Links: NSObject, WKNavigationDelegate {
        /// Turns until the page is there, so that it's never just empty
        let wait = UIActivityIndicatorView(style: .large)
        private var there = false, tries = 0

        func load(_ v: WKWebView) {
            tries += 1
            there = false
            wait.startAnimating()
            let now = tries
            if let u = URL(string: "tiny://app/app/privacy/") { v.load(URLRequest(url: u)) }
            Task { [weak self, weak v] in
                try? await Task.sleep(nanoseconds: 8_000_000_000)
                if let self, let v, !there, tries == now { again(v) }
            }
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let u = action.request.url else { return .cancel }
            if u.scheme == "tiny" { return u.path.hasSuffix("/privacy") ? .allow : .cancel }
            if action.navigationType == .linkActivated, ["http", "https", "mailto"].contains(u.scheme) { _ = await UIApplication.shared.open(u) }
            return .cancel
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            there = true
            wait.stopAnimating()
        }

        // iOS can end the page's process when memory is short: then it starts again
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { again(webView) }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: any Error) {
            if !there, (error as NSError).code != NSURLErrorCancelled { again(webView) }  // cancelled: that was us, starting again
        }

        private func again(_ v: WKWebView) {
            guard tries < 5 else { return wait.stopAnimating() }
            print("TinySchemes: the privacy page starts again")
            load(v)
        }
    }
}
