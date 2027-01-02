import SwiftUI

/// The people you've played with. Nobody else is ever suggested here
struct FriendsView: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Heading(text: tr("Friends"))
                if shelf.friends.isEmpty { nobody } else {
                    list {
                        ForEach(shelf.friends) { f in
                            row(tap: .friend(f.id), invite: [f.id], id: "friend") { FacePic(a: f.face.a, size: 52).overlay(alignment: .bottomTrailing) { if f.fav { star } } } text: {
                                Text(f.face.name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink)
                                if f.days > 0 { Text(tr("Days together: %lld", f.days)).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) }
                            }
                            if f != shelf.friends.last { Divider() }
                        }
                    }
                    Text(tr("Groups")).font(.round(.title2, .heavy)).foregroundStyle(Color.ink).padding(.top, 6).padding(.bottom, -4).accessibilityAddTraits(.isHeader)
                    list {
                        ForEach(shelf.crews) { c in
                            let who = c.members.compactMap { shelf.friend($0)?.face }
                            row(tap: .crew(c.id), invite: c.members, id: "group") { Pile(faces: who) } text: {
                                Text(c.name).font(.round(.headline, .heavy)).foregroundStyle(Color.ink)
                                Text(who.map(\.name).spoken).font(.round(.footnote, .medium)).foregroundStyle(Color.soft).lineLimit(1)
                            }
                            Divider()
                        }
                        Button { shelf.sheet = .crew(nil) } label: { Label(tr("New group"), systemImage: "plus").font(.round(.headline)).foregroundStyle(Color.pink).frame(maxWidth: .infinity, minHeight: 50, alignment: .leading).contentShape(Rectangle()) }
                            .accessibilityIdentifier("newgroup")
                    }
                }
            }
            .padding(.horizontal, 18).padding(.top, 10).padding(.bottom, 32)
            .frame(maxWidth: 600).frame(maxWidth: .infinity)
        }
        .background(Color.cream.ignoresSafeArea())
        .onAppear { shelf.lookForFriends() }
        .refreshable { shelf.lookForFriends() }
    }

    private var nobody: some View {
        VStack(spacing: 16) {
            Image("Ant").resizable().scaledToFit().frame(height: 120).accessibilityHidden(true)
            Text(tr("Play with someone, and you find them here again.")).font(.round(.title3, .heavy)).foregroundStyle(Color.ink).multilineTextAlignment(.center)
            Button(tr("Play with a friend")) { shelf.sheet = .invite([]) }.buttonStyle(Chunky()).disabled(shelf.offline).accessibilityIdentifier("pick")
        }
        .frame(maxWidth: 340).frame(maxWidth: .infinity).padding(.top, 70)
    }

    private var star: some View { Image(systemName: "star.fill").font(.system(size: 17)).foregroundStyle(Color.gold).shadow(color: .white, radius: 1).shadow(color: .white, radius: 1).offset(x: 4, y: 2).accessibilityLabel(tr("Favorite")) }

    private func list<C: View>(@ViewBuilder _ c: () -> C) -> some View { VStack(spacing: 0, content: c).padding(.horizontal, 14).padding(.vertical, 4).paper() }

    private func row<P: View, T: View>(tap: Shelf.Sheet, invite: [String], id: String, @ViewBuilder pic: () -> P, @ViewBuilder text: () -> T) -> some View {
        HStack(spacing: 12) {
            Button { shelf.sheet = tap } label: {
                HStack(spacing: 12) { pic(); VStack(alignment: .leading, spacing: 2, content: text); Spacer(minLength: 4) }.contentShape(Rectangle())
            }
            .buttonStyle(Squish()).accessibilityIdentifier(id)
            Button(tr("Invite")) { shelf.sheet = .invite(invite) }.buttonStyle(Pill()).disabled(shelf.offline).accessibilityIdentifier(id + ".invite")
        }
        .padding(.vertical, 10)
    }
}

/// Up to three pictures, one over the other
struct Pile: View {
    let faces: [Face]

    var body: some View {
        HStack(spacing: -20) { ForEach(faces.prefix(3)) { FacePic(a: $0.a, size: 42).overlay(Circle().stroke(.white, lineWidth: 3)) } }
    }
}

/// One friend: invite, favorite, hide or report
struct FriendSheet: View {
    @EnvironmentObject private var shelf: Shelf
    let id: String
    @State private var last: Friend?  // still here for a moment when somebody has just been hidden

    var body: some View {
        ScrollView {
            if let f = shelf.friend(id) ?? last {
                VStack(spacing: 14) {
                    FacePic(a: f.face.a, size: 104).overlay(Circle().stroke(.white, lineWidth: 5)).padding(.top, 30)
                    Text(f.face.name).font(.round(.largeTitle, .heavy)).foregroundStyle(Color.ink)
                    if f.days > 0 { Text(tr("Days together: %lld", f.days)).font(.round(.headline)).foregroundStyle(Color.soft) }
                    Button(tr("Invite to a game")) { shelf.sheet = .invite([id]) }.buttonStyle(Chunky()).disabled(shelf.offline).padding(.top, 6)
                    Button { shelf.star(f) } label: { Label(tr(f.fav ? "Favorite" : "Add to favorites"), systemImage: f.fav ? "star.fill" : "star") }.buttonStyle(Chunky(plain: true)).accessibilityIdentifier("star")
                    PersonButtons(person: f.face).padding(.top, 10)
                }
                .padding(.horizontal, 24).padding(.bottom, 24).frame(maxWidth: 460).frame(maxWidth: .infinity)
                .onAppear { last = f }
            }
        }
        .background(Color.cream).presentationBackground(Color.cream).presentationDetents([.height(520), .large]).presentationDragIndicator(.visible)
        .onChange(of: shelf.friend(id) == nil) { _, gone in if gone, shelf.sheet == .friend(id) { shelf.sheet = nil } }
    }
}

/// Which game? Only those that fit so many people, or all of them if it isn't for somebody on your list. Then the table opens, and the share sheet with the invitation
struct InviteSheet: View {
    @EnvironmentObject private var shelf: Shelf
    let who: [String]

    var body: some View {
        let faces = who.compactMap { shelf.friend($0)?.face }
        ScrollView {
            VStack(spacing: 16) {
                Text(tr(who.isEmpty ? "Play with a friend" : "What do you want to play?")).font(.round(.title, .heavy)).foregroundStyle(Color.ink).multilineTextAlignment(.center).padding(.top, 30)
                if !faces.isEmpty { HStack(spacing: 10) { Pile(faces: faces); Text(tr("With %@", faces.map(\.name).spoken)).font(.round(.headline)).foregroundStyle(Color.soft) } }
                if who.isEmpty {
                    Text(tr("Pick a game. Then you send your friend the link.")).font(.round(.body, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
                    let slow = shelf.on(Game.pair.filter(\.waits)), quick = shelf.on(Game.pair.filter { !$0.waits })
                    if !slow.isEmpty {
                        part(tr("Take turns, even days apart"), "clock.fill")
                        grid(slow)
                    }
                    if !quick.isEmpty {
                        part(tr("Play at the same time"), "person.2.fill")
                        grid(quick)
                    }
                } else { grid(shelf.on(Game.all.filter { $0.fits(who.count + 1) })) }
            }
            .padding(.horizontal, 20).padding(.bottom, 24).frame(maxWidth: 560).frame(maxWidth: .infinity)
        }
        .background(Color.cream).presentationBackground(Color.cream).presentationDragIndicator(.visible)
    }

    private func part(_ t: String, _ icon: String) -> some View {
        Label(t, systemImage: icon).font(.round(.headline, .heavy)).foregroundStyle(Color.ink).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 4).accessibilityAddTraits(.isHeader)
    }

    private func grid(_ games: [Game]) -> some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 100, maximum: 150), spacing: 12, alignment: .top)], spacing: 16) {
            ForEach(games) { g in
                Button { shelf.invite(to: g, empty: who.isEmpty) } label: {
                    VStack(spacing: 6) {
                        Tile(game: g.id).clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                        Text(g.name).font(.round(.footnote, .heavy)).foregroundStyle(Color.ink).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8)
                    }
                }
                .buttonStyle(Squish()).accessibilityIdentifier("with.\(g.id)")
            }
        }
    }
}

/// Make a group, or change one
struct CrewSheet: View {
    @EnvironmentObject private var shelf: Shelf
    let id: Int?
    @State private var name = ""
    @State private var members: [String] = []
    @State private var sure = false

    var body: some View {
        NavigationStack {
            List {
                Section(tr("Name of the group")) {
                    TextField(tr("Game night"), text: $name).font(.round(.title3)).submitLabel(.done).onChange(of: name) { _, n in if n.count > 20 { name = String(n.prefix(20)) } }.accessibilityIdentifier("groupname")
                }
                Section {
                    ForEach(shelf.friends) { f in
                        let on = members.contains(f.id)
                        Button { pick(f.id) } label: {
                            HStack(spacing: 12) {
                                FacePic(a: f.face.a)
                                Text(f.face.name).font(.round(.headline)).foregroundStyle(Color.ink)
                                Spacer()
                                Image(systemName: on ? "checkmark.circle.fill" : "circle").font(.title2).foregroundStyle(on ? Color.pink : Color.sand)
                            }
                        }
                        .accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("member")
                    }
                } footer: { Text(tr("A table has 8 seats, so 7 friends at most")) }
                if id != nil { Section { Button(tr("Delete this group"), role: .destructive) { sure = true } } }
            }
            .scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr(id == nil ? "New group" : "Change the group")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(tr("Cancel")) { shelf.sheet = nil } }
                ToolbarItem(placement: .confirmationAction) { Button(tr("Save")) { shelf.save(crew: id, name: name, members: members) }.disabled(members.isEmpty).accessibilityIdentifier("savegroup") }
            }
            .alert(tr("Delete this group?"), isPresented: $sure) {
                Button(tr("Cancel"), role: .cancel) {}
                Button(tr("Delete"), role: .destructive) { shelf.save(crew: id, name: name, members: []) }
            } message: { Text(tr("Your friends stay on your list.")) }
        }
        .onAppear { if let c = shelf.crews.first(where: { $0.id == id }) { name = c.name; members = c.members } }
    }

    private func pick(_ k: String) {
        if let i = members.firstIndex(of: k) { members.remove(at: i) } else if members.count < 7 { members.append(k) }
    }
}
