import SwiftUI

/// The start screen
struct HomeView: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                header
                if shelf.offline {
                    Label(tr("No internet right now. You can still play alone."), systemImage: "wifi.slash").font(.round(.subheadline)).foregroundStyle(Color.soft).accessibilityIdentifier("offline")
                }
                if !shelf.cards.isEmpty {
                    title(tr("Keep playing"))
                    ForEach(shelf.cards) { WaitingRow(card: $0) }
                }
                Button { shelf.sheet = .join } label: {
                    HStack(spacing: 14) {
                        Image(systemName: "envelope.open.fill").font(.title3).foregroundStyle(Color.pink).frame(width: 30)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(tr("Join with a code")).font(.round(.headline)).foregroundStyle(Color.ink)
                            Text(tr("A friend has a table? Type its 4 letters.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft)
                        }
                        Spacer(minLength: 0)
                        Image(systemName: "chevron.forward").font(.footnote.bold()).foregroundStyle(Color.sand)
                    }
                    .multilineTextAlignment(.leading).padding(16).paper()
                }
                .buttonStyle(Squish()).accessibilityIdentifier("join")
                title(tr("All games"))
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 150, maximum: 240), spacing: 16)], spacing: 20) {
                    ForEach(Game.all) { g in
                        Button { shelf.sheet = .game(g.id) } label: { GameTile(game: g) }.buttonStyle(Squish()).accessibilityIdentifier("game.\(g.id)")
                    }
                }
            }
            .padding(.horizontal, 18).padding(.top, 10).padding(.bottom, 32)
            .frame(maxWidth: 760).frame(maxWidth: .infinity)
        }
        .background(Color.cream.ignoresSafeArea())
    }

    private var header: some View {
        HStack(spacing: 10) {
            Image("Ant").resizable().scaledToFit().frame(height: 46)
            Image("Logo").resizable().scaledToFit().frame(height: 36).frame(maxWidth: 210, alignment: .leading)
            Spacer(minLength: 0)
            Button { shelf.sheet = .player(first: false) } label: { FacePic(a: shelf.now?.me.a ?? "", size: 46).overlay(Circle().stroke(.white, lineWidth: 3)) }
                .accessibilityLabel(tr("Your player: %@", shelf.now?.me.name ?? "")).accessibilityIdentifier("me")
        }
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityElement(children: .contain)
    }

    private func title(_ t: String) -> some View {
        Text(t).font(.round(.title2, .heavy)).foregroundStyle(Color.ink).padding(.bottom, -6).accessibilityAddTraits(.isHeader)
    }
}

struct GameTile: View {
    let game: Game

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Tile(game: game.id)
            VStack(alignment: .leading, spacing: 4) {
                Text(game.name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink).lineLimit(2, reservesSpace: false).minimumScaleFactor(0.8)
                Label(tr(game.alone ? "Alone or with friends" : "With friends"), systemImage: game.alone ? "person.fill" : "person.2.fill").font(.round(.caption, .semibold)).foregroundStyle(Color.soft).lineLimit(1).minimumScaleFactor(0.7)
            }
            .padding(.horizontal, 12).padding(.vertical, 10)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous)).paper()
        .accessibilityElement(children: .combine)
    }
}

/// A game under way
struct WaitingRow: View {
    @EnvironmentObject private var shelf: Shelf
    let card: Waiting

    private var where_: String {
        if card.g == "golf" { return tr("Hole %lld of %lld", max(1, card.at), card.of) }
        if card.g == "shanghai" { return tr("Round %lld of %lld", max(1, card.at), card.of) }
        return card.name
    }

    var body: some View {
        HStack(spacing: 0) {
            Button { shelf.open(card) } label: {
                HStack(spacing: 14) {
                    Tile(game: card.g).frame(width: 58).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    VStack(alignment: .leading, spacing: 3) {
                        Text(Game.named(card.g).name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink)
                        let names = card.with.map(\.name).formatted(.list(type: .and))
                        if !names.isEmpty { Text(tr("With %@", names)).font(.round(.subheadline, .medium)).foregroundStyle(Color.soft).lineLimit(1) }
                        if !where_.isEmpty { Text(where_).font(.round(.caption, .semibold)).foregroundStyle(Color.soft).lineLimit(1) }
                    }
                    Spacer(minLength: 4)
                    if card.turn { Text(tr("Your turn")).font(.round(.caption, .heavy)).foregroundStyle(Color.ink).padding(.horizontal, 10).padding(.vertical, 6).background(Color.gold, in: Capsule()) }
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(Squish()).accessibilityIdentifier("card.\(card.g)")
            Menu {
                Button(tr("Take it off this list"), systemImage: "xmark", role: .destructive) { shelf.drop(card) }
            } label: { Image(systemName: "ellipsis").fontWeight(.bold).foregroundStyle(Color.soft).frame(width: 40, height: 44).contentShape(Rectangle()) }
                .accessibilityLabel(tr("More"))
        }
        .padding(.leading, 12).padding(.trailing, 4).padding(.vertical, 12).paper()
    }
}

/// One game: what it is, and how you'd like to play
struct GameSheet: View {
    @EnvironmentObject private var shelf: Shelf
    let game: Game

    var body: some View {
        ScrollView {
            VStack(spacing: 14) {
                Tile(game: game.id).frame(width: 128).clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous)).padding(.top, 26)
                Text(game.name).font(.round(.largeTitle, .heavy)).foregroundStyle(Color.ink).multilineTextAlignment(.center)
                Text(game.line).font(.round(.body, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center).padding(.bottom, 6)
                if game.alone {
                    Button(tr(game.computer ? "Play against Tiny" : "Play alone")) { shelf.play(game, alone: true) }.buttonStyle(Chunky()).accessibilityIdentifier("alone")
                }
                Button(tr("Play with friends")) { shelf.play(game, alone: false) }.buttonStyle(Chunky(plain: game.alone)).disabled(shelf.offline).accessibilityIdentifier("friends")
                Text(shelf.offline ? tr("You need internet to play with friends.") : tr("Only people with your invite or the code can join.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center).padding(.top, 4)
            }
            .padding(.horizontal, 24).padding(.bottom, 24).frame(maxWidth: 460).frame(maxWidth: .infinity)
        }
        .background(Color.cream).presentationBackground(Color.cream).presentationDetents([.height(510), .large]).presentationDragIndicator(.visible)
    }
}

struct JoinSheet: View {
    @EnvironmentObject private var shelf: Shelf
    @State private var code = ""
    @FocusState private var typing: Bool

    var body: some View {
        VStack(spacing: 16) {
            Text(tr("Join with a code")).font(.round(.title, .heavy)).foregroundStyle(Color.ink).padding(.top, 30)
            Text(tr("Type the 4 letters from your friend’s phone.")).font(.round(.body, .medium)).foregroundStyle(Color.soft)
            TextField("", text: $code, prompt: Text(verbatim: "ABCD").foregroundStyle(Color.sand))
                .font(.system(size: 44, weight: .heavy, design: .rounded)).tracking(10).multilineTextAlignment(.center).foregroundStyle(Color.pink)
                .textInputAutocapitalization(.characters).autocorrectionDisabled().keyboardType(.asciiCapable).focused($typing).submitLabel(.join).onSubmit { shelf.join(code) }
                .padding(.vertical, 10).background(.white, in: RoundedRectangle(cornerRadius: 18)).environment(\.layoutDirection, .leftToRight)
                .onChange(of: code) { _, c in
                    let ok = String(c.uppercased().filter { $0.isASCII && $0.isLetter }.prefix(4))
                    if ok != c { code = ok }
                }
                .accessibilityLabel(tr("Code")).accessibilityIdentifier("code")
            Button(tr("Join")) { shelf.join(code) }.buttonStyle(Chunky()).disabled(code.count < 4).accessibilityIdentifier("go")
            Spacer(minLength: 0)
        }
        .multilineTextAlignment(.center).padding(.horizontal, 24).frame(maxWidth: 460).frame(maxWidth: .infinity)
        .background(Color.cream).presentationBackground(Color.cream).presentationDetents([.height(330)]).presentationDragIndicator(.visible)
        .onAppear { typing = true }
    }
}

/// Name and picture. The first thing in a new app, later behind your picture on the start screen
struct PlayerSheet: View {
    @EnvironmentObject private var shelf: Shelf
    let first: Bool
    @State private var name = ""
    @State private var a = ""
    @State private var wrong = ""
    private static let faces = ["tinychef", "tinyroyal", "tinyspy", "tinypilot", "tinypirate", "tinyastro", "tinycowboy", "tinyflower", "dog", "cat", "bear", "rabbit", "raccoon", "owl", "fox", "moose"]

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                FacePic(a: a, size: 104).overlay(Circle().stroke(.white, lineWidth: 5)).padding(.top, 28)
                Text(tr(first ? "Hello! Who’s playing?" : "Your player")).font(.round(.title, .heavy)).foregroundStyle(Color.ink)
                TextField(tr("Your name"), text: $name)
                    .font(.round(.title2, .heavy)).multilineTextAlignment(.center).foregroundStyle(Color.ink).textContentType(.nickname).autocorrectionDisabled().submitLabel(.done).onSubmit(save)
                    .padding(.vertical, 12).background(.white, in: RoundedRectangle(cornerRadius: 18)).onChange(of: name) { _, n in wrong = ""; if n.count > 12 { name = String(n.prefix(12)) } }
                    .accessibilityIdentifier("name")
                if !wrong.isEmpty { Text(wrong).font(.round(.subheadline)).foregroundStyle(Color.pink) }
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 62), spacing: 12)], spacing: 12) {
                    ForEach(Array(Self.faces.enumerated()), id: \.element) { i, f in
                        Button { a = f } label: { FacePic(a: f, size: 62).overlay(Circle().stroke(a == f ? Color.pink : .clear, lineWidth: 4)) }
                            .buttonStyle(Squish()).accessibilityLabel(tr("Picture %lld", i + 1)).accessibilityAddTraits(a == f ? .isSelected : [])
                    }
                }
                Button(tr(first ? "Let’s play!" : "Save"), action: save).buttonStyle(Chunky()).disabled(name.trimmingCharacters(in: .whitespaces).isEmpty).accessibilityIdentifier("save")
                Text(tr("Players at your table see your name and picture. You don’t need an account.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
                if first { Button(tr("Privacy policy")) { shelf.sheet = .privacy }.font(.round(.footnote)) }
            }
            .padding(.horizontal, 24).padding(.bottom, 28).frame(maxWidth: 460).frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Color.cream).presentationBackground(Color.cream).presentationDragIndicator(.visible)
        .onAppear { if a.isEmpty { a = shelf.now?.me.a ?? ""; name = shelf.now?.me.name ?? "" } }
        .onDisappear { if first, shelf.now?.picked == false { Task { await shelf.games.go("me", ["name": name, "a": a]) } } }
    }

    private func save() {
        Task {
            let r = await shelf.games.go("me", ["name": name.trimmingCharacters(in: .whitespaces), "a": a])
            if r == "ok" { shelf.sheet = nil } else { wrong = r == "rude" ? tr("Please pick a friendlier name.") : r }
        }
    }
}
