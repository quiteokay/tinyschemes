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
                if let w = shelf.now?.word { Notice(title: nil, text: w.text, id: "say") { shelf.heard() }.id(w.id).transition(.opacity) }
                if shelf.old {
                    Notice(title: tr("There’s a new version"), text: tr("Update TinySchemes to get the newest games and fixes."), id: "old", go: shelf.now?.store) { withAnimation { shelf.oldSeen = true } }.transition(.opacity)
                }
                if shelf.now?.fresh == true { QuickStart() }
                if !shelf.cards.isEmpty {
                    title(tr("Keep playing"))
                    ForEach(shelf.cards) { WaitingRow(card: $0) }
                }
                if !shelf.open.isEmpty {
                    title(tr("Friends are waiting"))
                    ForEach(shelf.open) { InvitationRow(table: $0) }
                }
                if let r = shelf.now?.rate { RateCard(rate: r).id(r.g).transition(.opacity) }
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
                if !new.isEmpty {
                    HStack(alignment: .firstTextBaseline) {
                        title(tr("New to you"))
                        Spacer()
                        Button(tr("All games")) { shelf.tab = .play }.font(.round(.callout)).foregroundStyle(Color.pink).accessibilityIdentifier("all")
                    }
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(alignment: .top, spacing: 14) {
                            ForEach(new) { g in
                                Button { shelf.sheet = .game(g.id) } label: { GameTile(game: g).frame(width: 146) }.buttonStyle(Squish()).accessibilityIdentifier("new.\(g.id)")
                            }
                        }
                        .padding(.horizontal, 18).padding(.bottom, 8)
                    }
                    .padding(.horizontal, -18)
                }
                if shelf.now?.fresh == false {  // somebody new has "Play with a friend" at the top
                    Button { shelf.sheet = .invite([]) } label: { Label(tr("Invite a friend"), systemImage: "person.badge.plus") }
                        .buttonStyle(Chunky()).disabled(shelf.offline).frame(maxWidth: 460).frame(maxWidth: .infinity).accessibilityIdentifier("invite")
                }
            }
            .padding(.horizontal, 18).padding(.top, 10).padding(.bottom, 32)
            .frame(maxWidth: 760).frame(maxWidth: .infinity)
        }
        .background(Color.cream.ignoresSafeArea())
    }

    /// Up to six games you haven't tried yet. Until you've met a friend here, those you can play alone come first
    private var new: [Game] {
        let n = shelf.now, done = n?.played ?? [], alone = shelf.friends.isEmpty && n?.met.isEmpty != false
        return Array(shelf.on(alone ? Game.solo : Game.first).filter { !done.contains($0.id) && !(n?.fresh == true && $0.id == "golf") }.prefix(6))
    }

    private var header: some View {
        HStack(spacing: 10) {
            Image("Ant").resizable().scaledToFit().frame(height: 46)
            Image("Logo").resizable().scaledToFit().frame(height: 36).frame(maxWidth: 210, alignment: .leading)
            Spacer(minLength: 0)
            Corner()
        }
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityElement(children: .contain)
    }

    private func title(_ t: String) -> some View {
        Text(t).font(.round(.title2, .heavy)).foregroundStyle(Color.ink).padding(.bottom, -6).accessibilityAddTraits(.isHeader)
    }
}

/// A few words from us at the top of Home: the message, or that there's a new version. It never stands in the way
private struct Notice: View {
    let title: String?, text: String, id: String
    var go: URL?
    let close: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                if let title { Text(title).font(.round(.headline, .heavy)).foregroundStyle(Color.ink) }
                Text(verbatim: text).font(.round(title == nil ? .headline : .subheadline, title == nil ? .bold : .medium)).foregroundStyle(title == nil ? Color.ink : Color.soft).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier(id)
                if let go { Button(tr("Update")) { UIApplication.shared.open(go) }.buttonStyle(Pill()).padding(.top, 6).accessibilityIdentifier(id + ".go") }
            }
            .padding(.vertical, 12)
            Spacer(minLength: 0)
            Button(action: close) { Image(systemName: "xmark").font(.footnote.bold()).foregroundStyle(Color.soft).frame(width: 44, height: 44).contentShape(Rectangle()) }
                .accessibilityLabel(tr("Close")).accessibilityIdentifier(id + ".x")
        }
        .multilineTextAlignment(.leading).padding(.leading, 16).padding(.trailing, 4).paper(Color.butter).accessibilityElement(children: .contain)
    }
}

/// For somebody new: straight into a first game, alone or with a friend. The same as on the website (startCard in src/app.js), and it goes away once a game has begun
private struct QuickStart: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        VStack(spacing: 16) {
            if !shelf.on([.named("golf")]).isEmpty {
                Button { shelf.quick() } label: {
                    face(tr("Play Tiny"), tr(shelf.now?.taught == true ? "Three quick holes of Golf" : "Learn Golf in 2 minutes, then play three quick holes")) {
                        Image("Ant").resizable().scaledToFit().padding(9).frame(width: 74, height: 74).background(.white, in: Circle())
                    }
                }
                .buttonStyle(Chunky()).accessibilityIdentifier("quick.tiny")
            }
            Button { shelf.sheet = .invite([]) } label: {
                face(tr("Play with a friend"), tr("Pick a game and send a link")) {
                    let me = shelf.now?.me.a ?? "", other = shelf.now?.ready.dropFirst(3).first { $0 != me } ?? ""
                    ZStack {
                        FacePic(a: me, size: 50).offset(x: -12, y: -9)
                        FacePic(a: other, size: 50).overlay(Circle().stroke(.white, lineWidth: 3)).offset(x: 12, y: 9)
                    }
                    .frame(width: 74, height: 70)
                }
            }
            .buttonStyle(Chunky(plain: true)).disabled(shelf.offline).accessibilityIdentifier("quick.friend")
        }
        .frame(maxWidth: 460).frame(maxWidth: .infinity)
    }

    private func face<P: View>(_ t: String, _ line: String, @ViewBuilder _ pic: () -> P) -> some View {
        HStack(spacing: 14) {
            pic().accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(t).font(.round(.title2, .heavy))
                Text(line).font(.round(.subheadline, .semibold)).opacity(0.9)
            }
            Spacer(minLength: 0)
        }
        .multilineTextAlignment(.leading).accessibilityElement(children: .combine)
    }
}

/// One to three stars for the last game, and a note if they like. Only Anthony sees them
private struct RateCard: View {
    @EnvironmentObject private var shelf: Shelf
    let rate: Rate
    @State private var text = ""
    @State private var sending = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 14) {
                Tile(game: rate.g).frame(width: 64, height: 64).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous)).accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 4) {
                    Text(tr("How was %@?", Game.named(rate.g).name)).font(.round(.headline, .heavy)).foregroundStyle(Color.ink)
                    HStack(spacing: 4) {
                        ForEach(1...3, id: \.self) { n in
                            Button { Task { await shelf.games.go("rate", ["n": n]) } } label: {
                                Image(systemName: rate.stars >= n ? "star.fill" : "star").font(.title2).foregroundStyle(rate.stars >= n ? Color.pink : Color.soft).frame(width: 44, height: 40)
                            }
                            .buttonStyle(Squish()).accessibilityLabel(n == 1 ? tr("1 star") : tr("%lld stars", n)).accessibilityAddTraits(rate.stars == n ? .isSelected : []).accessibilityIdentifier("star.\(n)")
                        }
                    }
                    .padding(.leading, -8)
                }
                Spacer(minLength: 0)
                Button { Task { await shelf.games.go("unrate") } } label: { Image(systemName: "xmark").font(.footnote.bold()).foregroundStyle(Color.soft).frame(width: 44, height: 44) }
                    .accessibilityLabel(tr("Close")).accessibilityIdentifier("unrate").frame(maxHeight: .infinity, alignment: .top)
            }
            if rate.stars > 0 {
                TextField(tr("Want to add anything? (optional)"), text: $text, axis: .vertical).lineLimit(2...5).font(.round(.body, .medium))
                    .padding(12).background(Color.cream, in: RoundedRectangle(cornerRadius: 14, style: .continuous)).accessibilityIdentifier("ratetext")
                    .onChange(of: text) { _, t in if t.count > 500 { text = String(t.prefix(500)) } }
                Button(tr("Done")) {
                    sending = true
                    Task {
                        let r = await shelf.games.go("rated", ["text": text])
                        sending = false
                        shelf.say(r == "ok" ? tr("Thank you!") : r, 2.5)
                    }
                }
                .buttonStyle(Chunky()).disabled(sending).accessibilityIdentifier("rated")
                Text(tr("Only we see this. The other players don’t.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).frame(maxWidth: .infinity)
            }
        }
        .padding(16).paper().accessibilityElement(children: .contain)
    }
}

struct GameTile: View {
    let game: Game

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Tile(game: game.id)
            VStack(alignment: .leading, spacing: 4) {
                Text(game.name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink).lineLimit(2, reservesSpace: true).minimumScaleFactor(0.8)
                HowMany(game: game)
            }
            .padding(.horizontal, 12).padding(.vertical, 10)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous)).paper()
        .accessibilityElement(children: .combine)
    }
}

/// "2–8", and a clock if the game waits for you
struct HowMany: View {
    let game: Game

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "person.fill").imageScale(.small)
            Text(verbatim: game.seats.count == 1 ? "\(game.seats.lowerBound)" : "\(game.seats.lowerBound)–\(game.seats.upperBound)").environment(\.layoutDirection, .leftToRight)
            if game.waits { Image(systemName: "clock.fill").imageScale(.small).padding(.leading, 5) }
        }
        .font(.round(.footnote, .heavy)).foregroundStyle(Color.sea)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel((game.seats.count == 1 ? tr("Two players") : tr("%lld to %lld players", game.seats.lowerBound, game.seats.upperBound)) + (game.waits ? ", " + tr("waits for you") : ""))
    }
}

/// A friend's table. One tap, and you sit there
struct InvitationRow: View {
    @EnvironmentObject private var shelf: Shelf
    let table: Invitation

    var body: some View {
        HStack(spacing: 14) {
            FacePic(a: table.with.first?.a ?? "", size: 52)
            VStack(alignment: .leading, spacing: 3) {
                Text(Game.named(table.g).name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink)
                Text(tr("With %@", table.with.map(\.name).spoken)).font(.round(.subheadline, .medium)).foregroundStyle(Color.soft).lineLimit(1)
            }
            Spacer(minLength: 4)
            Button(tr("Join")) { shelf.join(table.code) }.buttonStyle(Pill()).accessibilityIdentifier("open.\(table.g)")
        }
        .padding(.horizontal, 14).padding(.vertical, 12).paper(Color.butter)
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
                        let names = card.with.map(\.name).spoken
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
                Text(game.line).font(.round(.body, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
                HowMany(game: game).padding(.bottom, 6)
                if game.alone {
                    Button(tr(game.computer ? "Play against Tiny" : "Play alone")) { shelf.play(game, alone: true) }.buttonStyle(Chunky()).accessibilityIdentifier("alone")
                }
                Button(tr("Play with friends")) { shelf.play(game, alone: false) }.buttonStyle(Chunky(plain: game.alone)).disabled(shelf.offline).accessibilityIdentifier("friends")
                Text(shelf.offline ? tr("You need internet to play with friends.") : tr("Friends you’ve played with see your table. Everyone else needs your invite or the code.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center).padding(.top, 4)
                if game.lesson {
                    Button { shelf.learn(game) } label: { Label(tr(game.id == "go" ? "Seven tiny lessons" : "Tiny teaches you in 2 minutes"), systemImage: "graduationcap.fill").font(.round(.callout)).frame(minHeight: 44) }.accessibilityIdentifier("learn")
                }
            }
            .padding(.horizontal, 24).padding(.bottom, 24).frame(maxWidth: 460).frame(maxWidth: .infinity)
        }
        .background(Color.cream).presentationBackground(Color.cream).presentationDetents([.height(600), .large]).presentationDragIndicator(.visible)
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
                    let ok = String(c.filter { $0.isASCII && $0.isLetter }.prefix(4))  // small letters stay as typed: changing every one of them can swallow the next when somebody types fast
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

/// Nickname and picture. It comes before your first table with friends, later it's a page of the profile
struct PlayerSheet: View {
    @EnvironmentObject private var shelf: Shelf
    @Environment(\.dismiss) private var dismiss
    let first: Bool
    @State private var name = ""
    @State private var a = ""
    @State private var wrong = ""
    /// The ready ants, and first the one you have, if it's your own
    private var faces: [String] {
        let ready = shelf.now?.ready ?? [], mine = shelf.now?.me.a ?? ""
        return mine.isEmpty || ready.contains(mine) ? ready : [mine] + ready
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                FacePic(a: a, size: 104).overlay(Circle().stroke(.white, lineWidth: 5)).padding(.top, 28)
                Text(tr(first ? "Hello! Who’s playing?" : "Your player")).font(.round(.title, .heavy)).foregroundStyle(Color.ink)
                VStack(alignment: .leading, spacing: 6) {
                    Text(tr("Nickname")).font(.round(.footnote)).foregroundStyle(Color.soft).padding(.leading, 6).accessibilityHidden(true)
                    TextField(tr("Nickname"), text: $name)
                        .font(.round(.title2, .heavy)).multilineTextAlignment(.center).foregroundStyle(Color.ink).textContentType(.nickname).autocorrectionDisabled().submitLabel(.done).onSubmit { save() }
                        .padding(.vertical, 12).background(.white, in: RoundedRectangle(cornerRadius: 18)).onChange(of: name) { _, n in wrong = ""; if n.count > 12 { name = String(n.prefix(12)) } }
                        .accessibilityIdentifier("name")
                }
                if !wrong.isEmpty { Text(wrong).font(.round(.subheadline)).foregroundStyle(Color.pink) }
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 62), spacing: 12)], spacing: 12) {
                    ForEach(Array(faces.enumerated()), id: \.element) { i, f in
                        Button { a = f } label: { FacePic(a: f, size: 62).overlay(Circle().stroke(a == f ? Color.pink : .clear, lineWidth: 4)) }
                            .buttonStyle(Squish()).accessibilityLabel(tr("Picture %lld", i + 1)).accessibilityAddTraits(a == f ? .isSelected : [])
                    }
                }
                Button { save(then: "player") } label: { Label(tr("Make your own: color, hat, face, and more"), systemImage: "paintbrush.pointed.fill").font(.round(.callout)).frame(minHeight: 44) }
                    .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty).accessibilityIdentifier("make")
                if first {
                    NavigationLink { PaperView(paper: .terms) } label: { (Text(tr("By playing with others, you agree to our") + " ") + Text(tr("Terms")).underline()).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).frame(minHeight: 32) }.accessibilityIdentifier("agree")
                }
                Button(tr(first ? shelf.label : "Save")) { save() }.buttonStyle(Chunky()).disabled(name.trimmingCharacters(in: .whitespaces).isEmpty).accessibilityIdentifier("save")
                Text(tr("Players at your table see your nickname and picture. You don’t need an account.")).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
                if first { NavigationLink(tr("Privacy policy")) { PaperView(paper: .privacy) }.font(.round(.footnote)) }
            }
            .padding(.horizontal, 24).padding(.bottom, 28).frame(maxWidth: 460).frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Color.cream).navigationBarTitleDisplayMode(.inline).presentationBackground(Color.cream).presentationDragIndicator(.visible)
        .onAppear { if a.isEmpty { a = shelf.now?.me.a ?? ""; name = shelf.now?.me.name ?? "" } }
    }

    /// then: a page of the games to go on with
    private func save(then page: String? = nil) {
        Task {
            let r = await shelf.games.go("me", ["name": name.trimmingCharacters(in: .whitespaces), "a": a])
            if r == "ok" { if let page { shelf.page(page, from: first ? nil : .profile) } else if first { shelf.named() } else { dismiss() } } else { wrong = r == "rude" ? tr("Please pick a friendlier name.") : r }
        }
    }
}
