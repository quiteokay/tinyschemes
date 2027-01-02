import SwiftUI

struct Root: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        let bg = shelf.now?.bg ?? "#fbf1dd"
        ZStack {
            // The games stay in the window behind the start screen: iOS stops pages that aren't
            VStack(spacing: 0) {
                TableBar(dark: isDark(bg)).opacity(shelf.home ? 0 : 1)
                GamesView(games: shelf.games).ignoresSafeArea(.container, edges: [.bottom, .horizontal])
            }
            .background(Color(hex: bg).ignoresSafeArea())
            .accessibilityHidden(shelf.home)
            .allowsHitTesting(!shelf.home)

            // and the start screen stays too, so that it's where you left it
            Tabs().offset(x: shelf.home ? 0 : -1200).opacity(shelf.home ? 1 : 0).allowsHitTesting(shelf.home).accessibilityHidden(!shelf.home)
            if shelf.busy, shelf.home { ProgressView().controlSize(.large).tint(.pink).padding(26).background(.white, in: RoundedRectangle(cornerRadius: 20)).shadow(radius: 12) }
        }
        .ignoresSafeArea(.keyboard)
        .overlay(alignment: .top) { NoteView() }
        .preferredColorScheme(!shelf.home && isDark(bg) ? .dark : .light)
        .tint(.pink)
        .sheet(item: $shelf.sheet) { s in
            Group {
                switch s {
                case .player(let first): NavigationStack { PlayerSheet(first: first) }
                case .game(let g): GameSheet(game: .named(g))
                case .join: JoinSheet()
                case .people: PeopleSheet()
                case .alerts: AlertsSheet()
                case .paper(let p): PaperSheet(paper: p)
                case .profile: ProfileSheet()
                case .friend(let id): FriendSheet(id: id)
                case .crew(let id): CrewSheet(id: id)
                case .invite(let who): InviteSheet(who: who)
                }
            }
            .overlay(alignment: .top) { NoteView() }
            .environmentObject(shelf).environmentObject(shelf.alerts).tint(.pink).preferredColorScheme(.light)
        }
    }
}

/// A line at the top that goes away by itself
struct NoteView: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        if let t = shelf.note {
            Text(t).font(.round(.callout)).foregroundStyle(.white).multilineTextAlignment(.center)
                .padding(.horizontal, 18).padding(.vertical, 12).background(Color.ink, in: RoundedRectangle(cornerRadius: 18))
                .padding(.horizontal, 24).padding(.top, 8).shadow(radius: 8, y: 3)
                .transition(.move(edge: .top).combined(with: .opacity)).accessibilityIdentifier("note")
        }
    }
}

struct Tabs: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        TabView(selection: $shelf.tab) {
            HomeView().tabItem { Label(tr("Home"), systemImage: "house.fill") }.tag(Shelf.Tab.home).badge(shelf.open.count)
            PlayView().tabItem { Label(tr("Play"), systemImage: "dice.fill") }.tag(Shelf.Tab.play)
            FriendsView().tabItem { Label(tr("Friends"), systemImage: "person.2.fill") }.tag(Shelf.Tab.friends)
            ScoresView().tabItem { Label(tr("Scores"), systemImage: "trophy.fill") }.tag(Shelf.Tab.scores)
        }
        .background(Color.cream.ignoresSafeArea())
    }
}

/// Your picture in the corner, on every tab. Behind it: name, picture, account and settings
struct Corner: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        Button { shelf.sheet = .profile } label: { FacePic(a: shelf.now?.me.a ?? "", size: 46).overlay(Circle().stroke(.white, lineWidth: 3)) }
            .buttonStyle(Squish()).accessibilityLabel(tr("Profile")).accessibilityValue(shelf.now?.me.name ?? "").accessibilityIdentifier("me")
    }
}

/// The heading of a tab, with your picture next to it
struct Heading: View {
    let text: String

    var body: some View {
        HStack(alignment: .center) {
            Text(text).font(.round(.title, .heavy)).foregroundStyle(Color.ink).lineLimit(2).minimumScaleFactor(0.7).accessibilityAddTraits(.isHeader)
            Spacer(minLength: 8)
            Corner()
        }
    }
}

/// Above every game: the way home, the other players, sound
struct TableBar: View {
    @EnvironmentObject private var shelf: Shelf
    let dark: Bool

    var body: some View {
        let t = shelf.now?.game
        ZStack {
            Text(t.map { Game.named($0.g).name } ?? "").font(.round(.headline, .heavy)).lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, 100).accessibilityAddTraits(.isHeader)
            HStack(spacing: 6) {
                Button { shelf.goHome() } label: {
                    HStack(spacing: 5) { Image(systemName: "chevron.backward").fontWeight(.bold); Text(tr(t != nil ? "Home" : shelf.after == .profile ? "Profile" : "Done")).font(.round(.body)) }.frame(minHeight: 44).contentShape(Rectangle())
                }
                .accessibilityIdentifier("home")
                Spacer()
                if let t, !t.people.isEmpty {
                    Button { shelf.sheet = .people } label: { Image(systemName: "person.2.fill").frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel(tr("Players")).accessibilityIdentifier("players")
                }
                if let t, t.gear {
                    Button { shelf.page("gear") } label: { Image(systemName: t.set ? "gearshape.fill" : t.sound ? "speaker.wave.2.fill" : "speaker.slash.fill").frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel(tr(t.set ? "Settings" : t.sound ? "Sound is on" : "Sound is off"))
                }
            }
        }
        .buttonStyle(.plain).foregroundStyle(dark ? .white : Color.ink)
        .padding(.horizontal, 12).frame(height: 44)
    }
}
