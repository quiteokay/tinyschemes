import SwiftUI

struct SettingsView: View {
    @ObservedObject var game: Game
    @ObservedObject private var notices = Notices.shared
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                if let front = game.front {
                    Section {
                        row("Your player", front.me, icon: "person.crop.circle") { go("TinyApp.name()") }
                        if !front.email.isEmpty { row("Your account", front.email, icon: "envelope") { go("TinyApp.account()") } }
                        else if front.mail {
                            row("Save your account", icon: "envelope") { go("TinyApp.account()") }
                            row("Have an account? Log in", icon: "key") { go("TinyApp.login()") }
                        }
                        row("Game Center", icon: "trophy") { dismiss(); Scores.shared.open() }
                    }
                    Section {
                        if front.push { Toggle(isOn: Binding(get: { notices.on }, set: { notices.turn($0) })) { label("Tell me when it’s my turn", icon: "bell") } }
                        Toggle(isOn: Binding(get: { front.vol > 0 }, set: { game.call("TinyApp.volume(v); TinyApp.refresh()", ["v": $0 ? 2 : 0]) })) { label("Sounds", icon: "speaker.wave.2") }
                        Toggle(isOn: $game.haptics) { label("Vibration", icon: "iphone.radiowaves.left.and.right") }
                        row("Table, cards and language", icon: "paintpalette") { go("TinyApp.settings()") }
                    }
                    Section {
                        row("Hide or report someone", icon: "hand.raised") { go("TinyApp.people()") }
                        if front.mail { row("Send feedback", icon: "bubble.left") { go("TinyApp.feedback()") } }
                        row("Help", icon: "questionmark.circle") { game.page("/app/support/") }
                        row("Privacy: what we store", icon: "lock") { game.page("/app/privacy/") }
                    } footer: {
                        Text(verbatim: "TinySchemes \(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "") (\(front.v))").frame(maxWidth: .infinity).padding(.top, 8)
                    }
                }
            }
            .font(.text(17))
            .scrollContentBackground(.hidden)
            .background(Color.cream)
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .tint(.pink)
    }

    private func label(_ text: LocalizedStringKey, icon: String) -> some View {
        Label { Text(text) } icon: { Image(systemName: icon).foregroundStyle(Color.pink) }
    }

    private func row(_ text: LocalizedStringKey, _ value: String = "", icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack {
                label(text, icon: icon)
                Spacer()
                Text(verbatim: value).foregroundStyle(Color.soft).lineLimit(1)
                Image(systemName: "chevron.forward").font(.system(size: 13, weight: .semibold)).foregroundStyle(Color.edge)
            }
        }
        .foregroundStyle(Color.ink)
    }

    // to one of the games' own windows
    private func go(_ call: String) {
        dismiss()
        game.call(call)
    }
}
