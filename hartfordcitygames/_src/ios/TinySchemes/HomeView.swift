import SwiftUI

struct HomeView: View {
    @ObservedObject var game: Game
    @State private var code = ""
    @State private var settings = false
    @Environment(\.horizontalSizeClass) private var size
    @FocusState private var typing: Bool

    var body: some View {
        ScrollView {
            VStack(spacing: 18) {
                header
                if !game.online { offline }
                ForEach(game.front?.cards ?? []) { CardRow(card: $0, game: game) }
                joinPanel
                games
                if let stand = game.front?.stand, stand.count > 1 { standings(stand) }
                footer
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 24)
            .frame(maxWidth: 640)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.immediately)
        .overlay(alignment: .topTrailing) { gear }
        .overlay(alignment: .top) { toast }
        .foregroundStyle(Color.ink)
        .sheet(isPresented: $settings) { SettingsView(game: game) }
        .onAppear {
            game.call("TinyApp.refresh()")
            #if DEBUG
            if ProcessInfo.processInfo.environment["TINY_SETTINGS"] != nil { settings = true }
            #endif
        }
    }

    private var header: some View {
        VStack(spacing: 4) {
            Image("Ant").resizable().scaledToFit().frame(height: 86).accessibilityHidden(true)
            Image("Logo").resizable().scaledToFit().frame(height: 66).accessibilityLabel("TinySchemes").accessibilityAddTraits(.isHeader)
            Text("Making giant distances a little tinier.")
                .font(.text(17, heavy: true))
                .multilineTextAlignment(.center)
                .padding(.top, 4)
            if let front = game.front, front.picked {
                Button { leave("TinyApp.name()") } label: {
                    HStack(spacing: 9) {
                        Picture(path: front.pic).frame(width: 36, height: 36).clipShape(Circle())
                        Text(verbatim: front.me).font(.text(17, heavy: true))
                    }
                    .padding(.leading, 5).padding(.trailing, 16).padding(.vertical, 5)
                    .panel(radius: 24)
                }
                .buttonStyle(Press())
                .accessibilityHint(Text("Your player"))
                .padding(.top, 8)
            }
        }
        .padding(.top, 10)
    }

    private var gear: some View {
        Button { settings = true } label: {
            Image(systemName: "gearshape.fill")
                .font(.system(size: 21, weight: .semibold))
                .frame(width: 46, height: 46)
                .panel(radius: 16)
        }
        .buttonStyle(Press())
        .accessibilityLabel(Text("Settings"))
        .padding(.trailing, 16)
        .padding(.top, 8)
    }

    private var offline: some View {
        Label("No internet. You can still play Golf and Shanghai against the computer.", systemImage: "wifi.slash")
            .font(.text(15))
            .foregroundStyle(.white)
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.ink, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private var joinPanel: some View {
        VStack(spacing: 10) {
            Text("Join with a code").font(.title(23))
            Text("Got 4 letters from someone? Type them here.").font(.text(15)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
            HStack(spacing: 10) {
                TextField(text: $code, prompt: Text(verbatim: "ABCD")) { Text("Join with a code") }
                    .font(.title(24))
                    .kerning(5)
                    .multilineTextAlignment(.center)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                    .keyboardType(.asciiCapable)
                    .submitLabel(.go)
                    .focused($typing)
                    .onSubmit(join)
                    .onChange(of: code) { _, new in code = String(new.uppercased().filter { $0.isASCII && $0.isLetter }.prefix(4)) }
                    .frame(height: 50)
                    .background(Color.cream, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .environment(\.layoutDirection, .leftToRight)
                Button("Join", action: join).buttonStyle(PinkButton()).disabled(code.count < 4)
            }
        }
        .padding(16)
        .panel()
    }

    private var games: some View {
        let tiles = game.front?.tiles ?? []
        return VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 0) {
                Text("Pick a game").font(.title(23))
                Text("Play on your own, or with people anywhere.").font(.text(15)).foregroundStyle(Color.soft)
            }
            .padding(.horizontal, 4)
            if let big = tiles.first { TileView(tile: big, wide: true, game: game) }
            let small = Array(tiles.dropFirst()), n = size == .regular ? 5 : 3
            Grid(horizontalSpacing: 12, verticalSpacing: 16) {
                ForEach(Array(stride(from: 0, to: small.count, by: n)), id: \.self) { row in
                    GridRow {
                        ForEach(row..<(row + n), id: \.self) { i in
                            if i < small.count { TileView(tile: small[i], wide: false, game: game) } else { Color.clear.gridCellUnsizedAxes(.vertical) }
                        }
                    }
                }
            }
        }
    }

    private func standings(_ stand: [Front.Friend]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Wins together").font(.title(23))
                Spacer()
                Button("See all") { leave("TinyApp.wins()") }.font(.text(16, heavy: true))
            }
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3), spacing: 12) {
                ForEach(stand) { friend in
                    VStack(spacing: 2) {
                        Picture(path: friend.pic).frame(width: 52, height: 52).clipShape(Circle())
                        Text(verbatim: String(friend.w)).font(.title(22))
                        Text(verbatim: friend.n).font(.text(14)).lineLimit(1)
                    }
                }
            }
        }
        .padding(16)
        .panel()
    }

    private var footer: some View {
        VStack(spacing: 4) {
            Image("Pair").resizable().scaledToFit().frame(maxWidth: 270).accessibilityHidden(true)
            Text("Keep in touch. Keep it fun.").font(.text(16, heavy: true))
        }
        .padding(.top, 10)
    }

    @ViewBuilder private var toast: some View {
        if let text = game.toast {
            Text(verbatim: text)
                .font(.text(16, heavy: true))
                .foregroundStyle(.white)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 18).padding(.vertical, 11)
                .background(Color.ink, in: Capsule())
                .padding(.horizontal, 24).padding(.top, 8)
                .transition(.move(edge: .top).combined(with: .opacity))
        }
    }

    private func join() {
        guard code.count == 4 else { return }
        typing = false
        game.feel()
        game.join(code)
        code = ""
    }

    // to one of the games' own windows
    private func leave(_ call: String) {
        game.feel()
        game.call(call)
    }
}

// A saved game, or a table that is waiting
struct CardRow: View {
    let card: Front.Card
    let game: Game

    var body: some View {
        HStack(spacing: 12) {
            Picture(path: card.pic).frame(width: 54, height: 54).clipShape(Circle())
            VStack(alignment: .leading, spacing: 1) {
                Text(verbatim: card.t).font(.text(17, heavy: true))
                Text(verbatim: card.s).font(.text(14)).foregroundStyle(Color.soft)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button { game.feel(); game.card(card) } label: { Text(verbatim: card.b) }.buttonStyle(PinkButton())
            if card.x {
                Button { game.card(card, away: true) } label: { Image(systemName: "xmark").font(.system(size: 15, weight: .bold)).frame(width: 30, height: 44) }
                    .foregroundStyle(Color.soft)
                    .accessibilityLabel(Text("Put away"))
            }
        }
        .padding(12)
        .panel(card.hot ? .butter : .white)
    }
}

struct TileView: View {
    let tile: Front.Tile
    let wide: Bool
    @ObservedObject var game: Game

    private var off: Bool { !game.online && !tile.worksOffline }

    var body: some View {
        Button { game.feel("medium"); game.open(tile) } label: {
            Group {
                if wide {
                    HStack(spacing: 14) {
                        picture.frame(width: 100, height: 100)
                        words(.leading).frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .padding(8)
                } else {
                    VStack(spacing: 7) {
                        picture
                        words(.center)
                        Spacer(minLength: 0)
                    }
                    .padding(7).padding(.bottom, 4)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .panel(radius: 22)
            .opacity(off ? 0.55 : 1)
        }
        .buttonStyle(Press())
        .disabled(off)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }

    private var picture: some View { Picture(path: tile.pic).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)) }

    private func words(_ side: TextAlignment) -> some View {
        VStack(alignment: side == .leading ? .leading : .center, spacing: 1) {
            Text(verbatim: tile.t).font(.title(wide ? 21 : 16))
            Group { if off { Text("Needs internet") } else { Text(verbatim: tile.s) } }.font(.text(wide ? 15 : 12.5)).foregroundStyle(Color.soft)
        }
        .multilineTextAlignment(side)
        .lineLimit(3)
        .minimumScaleFactor(0.8)
    }
}
