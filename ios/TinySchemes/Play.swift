import SwiftUI

/// All games: how many are you, and do you have time?
struct PlayView: View {
    @EnvironmentObject private var shelf: Shelf
    @State private var many = 0
    @State private var slow = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Heading(text: tr("How many are playing?"))
                HStack(spacing: 6) {
                    ForEach(1...8, id: \.self) { n in
                        Button { many = many == n ? 0 : n } label: { Text(n, format: .number).font(.round(.title3, .heavy)).frame(maxWidth: .infinity, minHeight: 44).foregroundStyle(many == n ? .white : Color.ink).background(many == n ? Color.sea : .white, in: RoundedRectangle(cornerRadius: 14, style: .continuous)) }
                            .buttonStyle(Squish()).accessibilityAddTraits(many == n ? .isSelected : []).accessibilityIdentifier("many.\(n)")
                    }
                }
                .environment(\.layoutDirection, .leftToRight)
                Button { slow.toggle() } label: {
                    HStack(spacing: 12) {
                        Image(systemName: "clock.fill").font(.title3).foregroundStyle(slow ? .white : Color.sea)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(tr("Take your time")).font(.round(.headline))
                            Text(tr("These games wait for you, even for days")).font(.round(.footnote, .medium)).opacity(0.85)
                        }
                        Spacer(minLength: 0)
                    }
                    .multilineTextAlignment(.leading).foregroundStyle(slow ? .white : Color.ink).padding(.horizontal, 16).padding(.vertical, 11).paper(slow ? Color.sea : .white)
                }
                .buttonStyle(Squish()).accessibilityAddTraits(slow ? .isSelected : []).accessibilityIdentifier("slow")
                ForEach(Game.rows) { row in
                    let games = shelf.on(row.games).filter { (many == 0 || $0.fits(many)) && (!slow || $0.waits) }
                    if !games.isEmpty {
                        Text(row.name).font(.round(.title2, .heavy)).foregroundStyle(Color.ink).padding(.top, 6).padding(.bottom, -4).accessibilityAddTraits(.isHeader)
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 150, maximum: 240), spacing: 16)], spacing: 20) {
                            ForEach(games) { g in
                                Button { shelf.sheet = .game(g.id) } label: { GameTile(game: g) }.buttonStyle(Squish()).accessibilityIdentifier("game.\(g.id)")
                            }
                        }
                    }
                }
            }
            .animation(.easeInOut(duration: 0.2), value: many).animation(.easeInOut(duration: 0.2), value: slow)
            .padding(.horizontal, 18).padding(.top, 10).padding(.bottom, 32)
            .frame(maxWidth: 760).frame(maxWidth: .infinity)
        }
        .background(Color.cream.ignoresSafeArea())
        .onDisappear { many = 0; slow = false }  // or a forgotten filter hides games the next time
    }
}
