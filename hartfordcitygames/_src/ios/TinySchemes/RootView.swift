import SwiftUI
import WebKit

struct RootView: View {
    @ObservedObject var game: Game

    private var locale: Locale { Locale(identifier: game.front?.lang == "zh" ? "zh-Hans" : game.front?.lang ?? Locale.current.identifier) }

    var body: some View {
        ZStack {
            Color.cream.ignoresSafeArea()
            GameWebView(web: game.web)
                .ignoresSafeArea()
                .accessibilityHidden(!game.playing)
            if !game.playing {
                HomeView(game: game)
                    .background(Color.cream.ignoresSafeArea())
                    .transition(.move(edge: .leading).combined(with: .opacity))
            }
            if game.front == nil { LaunchCover() }
        }
        .animation(.easeInOut(duration: 0.28), value: game.playing)
        .animation(.easeOut(duration: 0.25), value: game.front == nil)
        .environment(\.locale, locale)
        .environment(\.layoutDirection, game.front?.lang == "ar" ? .rightToLeft : .leftToRight)
        .tint(.pink)
    }
}

// The same picture as the launch screen, until the games are ready
struct LaunchCover: View {
    var body: some View {
        ZStack {
            Color.cream
            Image("LaunchIcon")
        }
        .ignoresSafeArea()
    }
}

struct GameWebView: UIViewRepresentable {
    let web: WKWebView
    func makeUIView(context: Context) -> WKWebView { web }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
