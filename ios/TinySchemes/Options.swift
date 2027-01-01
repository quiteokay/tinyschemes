import PhotosUI
import SwiftUI

// The pages behind the profile that have something to choose or to type. They are the app's own; what they change is kept by the games (appLook, appOpt and go in src/app.js)

/// The explanation under a section
private func small(_ t: Text) -> some View { t.font(.round(.footnote, .medium)).foregroundStyle(Color.soft) }

/// Sound, text size, the table and the cards
struct LookView: View {
    @EnvironmentObject private var shelf: Shelf
    @State private var look: Look?
    @State private var picked: PhotosPickerItem?
    @State private var photo: Photo?

    /// What can be chosen, and what is
    struct Look {
        struct Choice: Identifiable, Hashable { let id: String, name: String, color: String }
        let vol: Int, size: Int, col: String, surf: String, back: String, boxes: Bool, hints: Bool, mayi: Int, cols: [Choice], surfs: [Choice], backs: [Choice], photo: UIImage?

        init?(_ json: String) {
            guard let d = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [String: Any] else { return nil }
            func list(_ k: String) -> [Choice] { d.list(k).map { Choice(id: $0.text("k"), name: $0.text("n"), color: $0.text("c")) } }
            vol = d.int("vol"); size = d.int("size"); col = d.text("col"); surf = d.text("surf"); back = d.text("back"); boxes = d.yes("boxes"); hints = d.yes("hints"); mayi = d.int("mayi")
            cols = list("cols"); surfs = list("surfs"); backs = list("backs")
            photo = d.text("photo").split(separator: ",").last.flatMap { Data(base64Encoded: String($0)) }.flatMap(UIImage.init(data:))
        }
    }

    struct Photo: Identifiable, Hashable {
        let id = UUID()
        let image: UIImage
    }

    var body: some View {
        List {
            if let l = look { sound(l); color(l); design(l); cards(l); size(l); shanghai(l) }
        }
        .font(.round(.body, .semibold)).foregroundStyle(Color.ink).scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Sound, table, and cards")).navigationBarTitleDisplayMode(.inline)
        .task { if look == nil { look = Look(await shelf.games.go("look")) } }
        .onChange(of: picked) { _, p in
            guard let p else { return }
            picked = nil
            Task {
                if let d = try? await p.loadTransferable(type: Data.self), let i = await UIImage(data: d)?.byPreparingThumbnail(ofSize: CGSize(width: 1600, height: 1600)) { photo = Photo(image: i) } else { shelf.say(tr("That photo couldn’t be opened. Try another one."), 3.5) }
            }
        }
        .navigationDestination(item: $photo) { p in CropView(image: p.image) { set("photo", "data:image/jpeg;base64," + $0.base64EncodedString()); photo = nil } }
    }

    private func sound(_ l: Look) -> some View {
        Section {
            Picker(tr("Sound effects"), selection: bind(l.vol, "vol")) { ForEach(Array([tr("Off"), tr("Low"), tr("Medium"), tr("High")].enumerated()), id: \.offset) { i, t in Text(t).tag(i) } }.pickerStyle(.segmented).accessibilityIdentifier("sound")
        } header: { Text(tr("Sound effects")) } footer: { small(Text(tr("Off when your phone is on silent"))) }
    }

    private func color(_ l: Look) -> some View {
        Section(tr("Table color")) {
            HStack(spacing: 0) {
                ForEach(l.cols) { c in
                    Button { set("col", c.id) } label: {
                        Circle().fill(Color(hex: c.color)).frame(width: 38, height: 38)
                            .overlay { if c.id == l.col { Image(systemName: "checkmark").font(.headline.bold()).foregroundStyle(.white) } }.frame(maxWidth: .infinity, minHeight: 44).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain).accessibilityLabel(c.name).accessibilityAddTraits(c.id == l.col ? .isSelected : []).accessibilityIdentifier("col.\(c.id)")
                }
            }
        }
    }

    private func design(_ l: Look) -> some View {
        Section(tr("Table design")) {
            HStack(alignment: .top, spacing: 12) {
                ForEach(l.surfs) { s in
                    pick(s, on: s.id == l.surf, "surf") {
                        Color(hex: l.cols.first { $0.id == l.col }?.color ?? "#17707a").overlay { if let i = Pics.get("hartfordcitygames/img/surface-\(s.id).webp") { Image(uiImage: i).resizable().scaledToFill() } }
                            .frame(height: 74).clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                }
            }
            .padding(.vertical, 4)
        }
    }

    private func cards(_ l: Look) -> some View {
        Section {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 84, maximum: 110), spacing: 12, alignment: .top)], spacing: 14) {
                ForEach(l.backs) { b in
                    if b.id == "photo", l.photo == nil {
                        PhotosPicker(selection: $picked, matching: .images) {
                            VStack(spacing: 6) {
                                RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(Color.sand, style: StrokeStyle(lineWidth: 2, dash: [6, 5])).aspectRatio(5 / 7, contentMode: .fit).overlay { Image(systemName: "plus").font(.title2.bold()).foregroundStyle(Color.pink) }
                                Text(b.name).font(.round(.footnote)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.8)
                            }
                        }
                        .buttonStyle(.plain).accessibilityIdentifier("back.photo")
                    } else {
                        pick(b, on: b.id == l.back, "back") {
                            Group { if let i = b.id == "photo" ? l.photo : Pics.get("hartfordcitygames/img/back-\(b.id).webp") { Image(uiImage: i).resizable() } else { Color.sand } }.aspectRatio(5 / 7, contentMode: .fit).clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                        }
                    }
                }
            }
            .padding(.vertical, 4)
            if l.photo != nil {
                PhotosPicker(selection: $picked, matching: .images) { Text(tr("Choose a different photo")) }
                Button(tr("Remove my photo"), role: .destructive) { set("photo", "") }
            }
        } header: { Text(tr("Card design")) } footer: { small(Text(tr("Your photo stays on this phone. Only you see it."))) }
    }

    private func size(_ l: Look) -> some View {
        Section {
            Picker(tr("Text size"), selection: bind(l.size, "size")) { ForEach(Array([tr("Normal"), tr("Large"), tr("Largest")].enumerated()), id: \.offset) { i, t in Text(t).tag(i) } }.pickerStyle(.segmented)
        } header: { Text(tr("Text size")) } footer: { small(Text(tr("For Golf and Shanghai, like the table and the cards"))) }
    }

    private func shanghai(_ l: Look) -> some View {
        Section(tr("Shanghai")) {
            Toggle(isOn: bind(l.boxes, "boxes")) { two(tr("Boxes for sets and runs"), tr("Off leaves more room on the table")) }
            Toggle(isOn: bind(l.hints, "hints")) { two(tr("Hints"), tr("Tells you when you can lay down")) }
            Picker(selection: bind(l.mayi, "mayi")) { ForEach([5, 10, 15], id: \.self) { Text(tr("%lld seconds", $0)).tag($0) } } label: { Text(tr("Time to say “May I?”")) }
        }
    }

    private func set(_ k: String, _ v: Any) { Task { if let l = Look(await shelf.games.go("opt", ["k": k, "v": v])) { look = l } } }

    private func bind<V>(_ v: V, _ k: String) -> Binding<V> { Binding(get: { v }, set: { set(k, $0) }) }

    private func two(_ a: String, _ b: String) -> some View { VStack(alignment: .leading) { Text(a); Text(b).font(.round(.footnote, .medium)).foregroundStyle(Color.soft) } }

    private func pick<P: View>(_ c: Look.Choice, on: Bool, _ k: String, @ViewBuilder _ pic: () -> P) -> some View {
        Button { set(k, c.id) } label: {
            VStack(spacing: 6) {
                pic().padding(3).overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(on ? Color.pink : .clear, lineWidth: 3))
                Text(c.name).font(.round(.footnote)).foregroundStyle(on ? Color.pink : Color.ink).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain).accessibilityLabel(c.name).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("\(k).\(c.id)")
    }
}

/// Drag and zoom a photo into the shape of a card
struct CropView: View {
    let image: UIImage
    let done: (Data) -> Void
    @State private var zoom: CGFloat = 1
    @State private var move = CGSize.zero
    @State private var before: (zoom: CGFloat, move: CGSize)?
    private let card = CGSize(width: 220, height: 308)

    var body: some View {
        VStack(spacing: 18) {
            Text(tr("Drag to move it. Pinch or use the slider to zoom.")).font(.round(.body, .medium)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
            let r = place(card)
            Color.white.frame(width: card.width, height: card.height)
                .overlay { Image(uiImage: image).resizable().frame(width: r.width, height: r.height).position(x: r.midX, y: r.midY) }
                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous)).contentShape(Rectangle())
                .gesture(DragGesture().onChanged { g in start(); move = CGSize(width: before!.move.width + g.translation.width, height: before!.move.height + g.translation.height) }.onEnded { _ in end() }
                    .simultaneously(with: MagnifyGesture().onChanged { g in start(); zoom = min(4, max(1, before!.zoom * g.magnification)) }.onEnded { _ in end() }))
                .accessibilityLabel(tr("Your photo"))
            Slider(value: $zoom, in: 1...4) { Text(tr("Zoom")) }.frame(maxWidth: 260)
            Button(tr("Use this photo")) { if let d = cut() { done(d) } }.buttonStyle(Chunky())
            Spacer(minLength: 0)
        }
        .padding(24).frame(maxWidth: 460).frame(maxWidth: .infinity).background(Color.cream).navigationTitle(tr("Fit your photo")).navigationBarTitleDisplayMode(.inline)
    }

    private func start() { if before == nil { before = (zoom, move) } }
    private func end() { before = nil; let r = place(card); move = CGSize(width: r.midX - card.width / 2, height: r.midY - card.height / 2) }  // forget what went over the edge

    /// Where the photo is on a card of that size. It always covers all of it
    private func place(_ c: CGSize) -> CGRect {
        let k = max(c.width / image.size.width, c.height / image.size.height) * zoom, w = image.size.width * k, h = image.size.height * k, f = c.width / card.width
        let x = min((w - c.width) / 2, max((c.width - w) / 2, move.width * f)), y = min((h - c.height) / 2, max((c.height - h) / 2, move.height * f))
        return CGRect(x: (c.width - w) / 2 + x, y: (c.height - h) / 2 + y, width: w, height: h)
    }

    /// As big as the games want it, with the light line around it that all their cards have
    private func cut() -> Data? {
        let size = CGSize(width: 360, height: 504), f = UIGraphicsImageRendererFormat()
        f.scale = 1
        f.opaque = true
        return UIGraphicsImageRenderer(size: size, format: f).image { _ in
            image.draw(in: place(size))
            UIColor(Color(hex: "#fff6e3")).setStroke()
            let line = UIBezierPath(roundedRect: CGRect(x: 7.2, y: 7.2, width: 345.6, height: 489.6), cornerRadius: 36)
            line.lineWidth = 9
            line.stroke()
        }
        .jpegData(compressionQuality: 0.86)
    }
}

/// Save this player with an email address, or log in with one. A code comes by email, there's no password
struct AccountView: View {
    @EnvironmentObject private var shelf: Shelf
    @State private var email = ""
    @State private var code = ""
    @State private var sent = false
    @State private var busy = false
    @State private var wrong = ""
    @State private var unfinished = false
    @State private var leaving = false
    @State private var deleting = false
    @FocusState private var typing: Bool

    private var saved: String { shelf.now?.email ?? "" }

    var body: some View {
        List {
            if !saved.isEmpty { account } else if sent { enter } else { ask }
        }
        .font(.round(.body, .semibold)).foregroundStyle(Color.ink).scrollContentBackground(.hidden).background(Color.cream)
        .navigationTitle(tr(saved.isEmpty ? "Save account or log in" : "Your account")).navigationBarTitleDisplayMode(.inline)
        .alert(tr("You have an unfinished game"), isPresented: $unfinished) {
            Button(tr("Finish it first"), role: .cancel) {}
            Button(tr("Log in anyway"), role: .destructive) { check(sure: true) }
        } message: { Text(tr("Other people are still playing with you. If you log in now, the computer plays on in your place.")) }
        .alert(tr("Log out on this device?"), isPresented: $leaving) {
            Button(tr("Cancel"), role: .cancel) {}
            Button(tr("Log out")) { run("signout") }
        }
        .alert(tr("Delete your account?"), isPresented: $deleting) {
            Button(tr("Cancel"), role: .cancel) {}
            Button(tr("Delete"), role: .destructive) { run("acctdel") }
        } message: { Text(tr("Your email and saved wins are deleted from our server. This can’t be undone.")) }
    }

    @ViewBuilder private var ask: some View {
        Section {
            TextField(tr("Your email"), text: $email).keyboardType(.emailAddress).textContentType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled().submitLabel(.send).focused($typing).onSubmit { send() }
                .onChange(of: email) { _, _ in wrong = "" }.accessibilityIdentifier("email")
            if !wrong.isEmpty { Text(wrong).font(.round(.subheadline)).foregroundStyle(Color.pink).accessibilityIdentifier("wrong") }
        } footer: { small(Text(tr("We email you a code, there’s no password. If the email already has an account, you’re logged in. If not, your player is saved with it."))) }
        big(tr("Send me a code"), off: email.trimmingCharacters(in: .whitespaces).isEmpty, id: "sendcode") { send() }
        Section { EmptyView() } footer: { small(Text(tr("Get your nickname and wins back on a new phone, or play on your computer too. You never need an account to play."))) }
    }

    @ViewBuilder private var enter: some View {
        Section {
            TextField(tr("6-digit code"), text: $code).font(.round(.title2, .heavy)).keyboardType(.numberPad).textContentType(.oneTimeCode).focused($typing).accessibilityIdentifier("emailcode")
                .onChange(of: code) { _, c in
                    let d = String(c.filter { $0.isASCII && $0.isNumber }.prefix(6))
                    if d != c { code = d } else if d.count == 6 { check() } else if !d.isEmpty { wrong = "" }
                }
            if !wrong.isEmpty { Text(wrong).font(.round(.subheadline)).foregroundStyle(Color.pink).accessibilityIdentifier("wrong") }
        } footer: { small(Text(tr("We sent it to %@. Nothing there? Look in the spam folder.", email))) }
        big(tr("OK"), off: code.count < 6, id: "codego") { check() }
        Section {
            Button(tr("Send a new code")) { code = ""; send() }.disabled(busy)
            Button(tr("Use a different email")) { code = ""; wrong = ""; sent = false }.disabled(busy)
        }
    }

    @ViewBuilder private var account: some View {
        Section { Text(verbatim: saved).textSelection(.enabled) } footer: { small(Text(tr("On another phone or computer, open TinySchemes and log in with this email."))) }
        Section {
            Button(tr("Log out on this device")) { leaving = true }
            Button(tr("Delete my account"), role: .destructive) { deleting = true }
        }
        .disabled(busy)
    }

    private func big(_ t: String, off: Bool, id: String, _ act: @escaping () -> Void) -> some View {
        Section { Button(t, action: act).buttonStyle(Chunky()).disabled(off || busy).accessibilityIdentifier(id).listRowInsets(EdgeInsets(top: 0, leading: 0, bottom: 5, trailing: 0)).listRowBackground(Color.clear) }
    }

    private func send() {
        guard !busy else { return }
        busy = true; wrong = ""; email = email.trimmingCharacters(in: .whitespaces)
        Task {
            let r = await shelf.games.go("mail", ["email": email])
            busy = false
            if r == "ok" { sent = true; typing = true } else { wrong = r }
        }
    }

    private func check(sure: Bool = false) {
        guard !busy, code.count == 6 else { return }
        busy = true; wrong = ""
        Task {
            let r = await shelf.games.go("code", ["code": code, "sure": sure])
            busy = false
            if r == "ask" { unfinished = true } else if r != "ok" { wrong = r } else { typing = false }
        }
    }

    private func run(_ what: String) {
        busy = true
        Task {
            let r = await shelf.games.go(what)
            busy = false
            if r != "ok" { shelf.say(r, 3.5) } else { email = ""; code = ""; sent = false }
        }
    }
}

/// A message to us, through our own server, so it works without an email app too
struct FeedbackView: View {
    @EnvironmentObject private var shelf: Shelf
    @Environment(\.dismiss) private var dismiss
    @State private var text = ""
    @State private var email = ""
    @State private var busy = false
    @State private var wrong = ""

    var body: some View {
        List {
            Section(tr("What happened, or what would you like?")) { TextField("", text: $text, axis: .vertical).lineLimit(5...12).accessibilityLabel(tr("Your message")).accessibilityIdentifier("feedbacktext") }
            Section {
                TextField(tr("Your email"), text: $email).keyboardType(.emailAddress).textContentType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
                if !wrong.isEmpty { Text(wrong).font(.round(.subheadline)).foregroundStyle(Color.pink) }
            } header: { Text(tr("Your email, if you’d like an answer")) } footer: { small(Text(tr("We also get your nickname, app version, phone type, and your current or last game, so we can find the problem."))) }
            Section {
                Button(tr("Send")) {
                    busy = true; wrong = ""
                    Task {
                        let r = await shelf.games.go("feedback", ["text": text, "email": email])
                        busy = false
                        if r == "ok" { shelf.say(tr("Thank you! Your message is on its way."), 4); dismiss() } else { wrong = r }
                    }
                }
                .buttonStyle(Chunky()).disabled(busy || text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty).listRowInsets(EdgeInsets(top: 0, leading: 0, bottom: 5, trailing: 0)).listRowBackground(Color.clear)
            }
        }
        .font(.round(.body, .semibold)).foregroundStyle(Color.ink).scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Send feedback")).navigationBarTitleDisplayMode(.inline)
        .onAppear { if email.isEmpty { email = shelf.now?.email ?? "" } }
    }
}
