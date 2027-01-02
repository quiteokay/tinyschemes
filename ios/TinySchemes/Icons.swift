import SwiftUI

/// An icon for the Home Screen. iOS only allows icons that come with the app, so these are the ready ants and not the one you made.
/// The list is the same as READY in hartfordcitygames/_src/src/ants.js; ios/tools/icons.py draws the icons and checks it
struct AppIcon: Identifiable, Hashable {
    let name: String, ant: String
    /// Its name in the asset catalog. nil: the usual icon
    var file: String? { ant.isEmpty ? nil : "Icon-" + name.capitalized.replacingOccurrences(of: " ", with: "") }
    var id: String { ant }

    static let all: [AppIcon] = [
        AppIcon(name: "Tiny", ant: ""),
        AppIcon(name: tr("Classic"), ant: "antsahaaa"),
        AppIcon(name: tr("Chef"), ant: "antsbbbcl"),
        AppIcon(name: tr("Royal"), ant: "antsfjcaa"),
        AppIcon(name: tr("Spy"), ant: "antskldke"),
        AppIcon(name: tr("Pilot"), ant: "antsahebh"),
        AppIcon(name: tr("Pirate"), ant: "antscgfla"),
        AppIcon(name: tr("Astronaut"), ant: "antsafgfa"),
        AppIcon(name: tr("Cowboy"), ant: "antsjkhma"),
        AppIcon(name: tr("Flowers"), ant: "antsejipb"),
        AppIcon(name: tr("Painter"), ant: "antsgamgf"),
        AppIcon(name: tr("Wizard"), ant: "antsfithi"),
        AppIcon(name: tr("Party ant"), ant: "antshcsbc"),
        AppIcon(name: tr("Bookworm"), ant: "antsieajp"),
        AppIcon(name: tr("Sleepyhead"), ant: "antslbrek"),
        AppIcon(name: tr("Sailor"), ant: "antsgdpda"),
        AppIcon(name: tr("Sweetheart"), ant: "antsddvij"),
    ]
}

/// A page of the profile: pick one, and iOS says that it has changed
struct IconView: View {
    @EnvironmentObject private var shelf: Shelf
    @State private var now = UIApplication.shared.alternateIconName

    var body: some View {
        ScrollView {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 92, maximum: 130), spacing: 14, alignment: .top)], spacing: 18) {
                ForEach(AppIcon.all) { i in
                    let on = now == i.file
                    Button { Task { await pick(i) } } label: {
                        VStack(spacing: 7) {
                            picture(i).frame(width: 78, height: 78).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                                .padding(5).overlay(RoundedRectangle(cornerRadius: 23, style: .continuous).stroke(on ? Color.pink : .clear, lineWidth: 4))
                            Text(i.name).font(.round(.footnote, .heavy)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.8)
                        }
                    }
                    .buttonStyle(Squish()).accessibilityLabel(i.name).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("icon." + i.name)
                }
            }
            .padding(20).frame(maxWidth: 560).frame(maxWidth: .infinity)
        }
        .background(Color.cream).navigationTitle(tr("App icon")).navigationBarTitleDisplayMode(.inline)
    }

    /// The games have sent a picture of each ready ant already (appInk in src/app.js)
    @ViewBuilder private func picture(_ i: AppIcon) -> some View {
        if i.ant.isEmpty, let p = Pics.get("app/icon-192.png") { Image(uiImage: p).resizable().scaledToFill() } else { AntSquare(a: i.ant) }
    }

    private func pick(_ i: AppIcon) async {
        guard now != i.file else { return }
        do {
            try await UIApplication.shared.setAlternateIconName(i.file)
            now = i.file
        } catch {
            print("TinySchemes: app icon,", error.localizedDescription)
            shelf.say(tr("That didn’t work. Please try again"), 3)
        }
    }
}

private struct AntSquare: View {
    let a: String
    @ObservedObject private var ants = Ants.shared

    init(a: String) { self.a = a }

    var body: some View {
        if let i = ants.all[a] { Image(uiImage: i).resizable().scaledToFill() } else { Color.gold }
    }
}
