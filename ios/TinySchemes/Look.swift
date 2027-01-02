import SwiftUI

/// A text that can be translated. The app is in English only for now; the translations wait in ios/translations
func tr(_ text: String, _ values: CVarArg...) -> String {
    let t = NSLocalizedString(text, comment: "")
    return values.isEmpty ? t : String(format: t, arguments: values)
}

extension Sequence where Element == String {
    /// "Ann, Ben, and Cleo". Always like that, also on iPhones set to a region that leaves out the last comma
    var spoken: String { Array(self).formatted(.list(type: .and).locale(Locale(identifier: "en_US"))) }
}

extension Color {
    static let cream = Color(hex: "#fbf1dd"), sand = Color(hex: "#d9ceb6"), ink = Color(hex: "#27343b"), soft = Color(hex: "#5b6a71")
    static let pink = Color(hex: "#d62e67"), berry = Color(hex: "#9c1c48"), gold = Color(hex: "#ffc93c"), sea = Color(hex: "#17707a"), butter = Color(hex: "#fff0c2")

    init(hex: String) {
        let n = UInt32(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: Double(n >> 16 & 255) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255)
    }
}

/// Is white text easier to read on it?
func isDark(_ hex: String) -> Bool {
    let n = UInt32(hex.dropFirst(), radix: 16) ?? 0xffffff
    return 0.3 * Double(n >> 16 & 255) + 0.59 * Double(n >> 8 & 255) + 0.11 * Double(n & 255) < 140
}

extension Font {
    static func round(_ style: TextStyle, _ weight: Weight = .bold) -> Font { .system(style, design: .rounded, weight: weight) }
}

/// The games' big buttons
struct Chunky: ButtonStyle {
    var plain = false
    @Environment(\.isEnabled) private var on

    func makeBody(configuration c: Configuration) -> some View {
        c.label
            .font(.round(.title3, .heavy)).multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, minHeight: 34).padding(.horizontal, 16).padding(.vertical, 10)
            .foregroundStyle(plain ? Color.ink : .white)
            .background(plain ? Color.white : Color.pink, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(plain ? Color.clear : Color.berry).offset(y: c.isPressed ? 1 : 4))
            .offset(y: c.isPressed && !plain ? 3 : 0)
            .opacity(on ? 1 : 0.45)
            .animation(.easeOut(duration: 0.08), value: c.isPressed)
    }
}

/// A small button in a row
struct Pill: ButtonStyle {
    func makeBody(configuration c: Configuration) -> some View {
        c.label.font(.round(.subheadline, .heavy)).foregroundStyle(.white).lineLimit(1).padding(.horizontal, 15).frame(minHeight: 38).background(Color.pink, in: Capsule())
            .contentShape(Rectangle()).scaleEffect(c.isPressed ? 0.95 : 1).animation(.easeOut(duration: 0.1), value: c.isPressed)
    }
}

struct Squish: ButtonStyle {
    func makeBody(configuration c: Configuration) -> some View {
        c.label.scaleEffect(c.isPressed ? 0.96 : 1).animation(.easeOut(duration: 0.1), value: c.isPressed)
    }
}

extension View {
    /// A card or a list: flat, like everywhere on the iPhone. Only the big pink buttons have an edge
    func paper(_ c: Color = .white) -> some View { background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(c)) }
}

/// Pictures from the games themselves
@MainActor enum Pics {
    private static var kept: [String: UIImage] = [:]

    static func get(_ path: String) -> UIImage? {
        if let i = kept[path] { return i }
        guard let i = UIImage(contentsOfFile: Files.root.appendingPathComponent(path).path) else { return nil }
        kept[path] = i
        return i
    }
}

struct Tile: View {
    let game: String

    var body: some View {
        Group {
            if let i = Pics.get("app/tiles/\(game).webp") { Image(uiImage: i).resizable() } else { Color.gold }
        }
        .aspectRatio(1, contentMode: .fit).accessibilityHidden(true)
    }
}

/// The ants people made themselves. They are drawings, so the games send a picture of each one they come across (appInk in src/app.js)
@MainActor final class Ants: ObservableObject {
    static let shared = Ants()
    @Published private(set) var all: [String: UIImage] = [:]
    func add(_ a: String, _ png: String) { if let d = Data(base64Encoded: png), let i = UIImage(data: d) { all[a] = i } }
}

struct FacePic: View {
    let a: String
    var size: CGFloat = 44
    @ObservedObject private var ants = Ants.shared

    init(a: String, size: CGFloat = 44) { self.a = a; self.size = size }

    var body: some View {
        Group {
            if let i = ants.all[a] ?? Pics.get("hartfordcitygames/img/av-\(a).webp") { Image(uiImage: i).resizable().scaledToFill() } else { Image("Ant").resizable().scaledToFit().padding(size * 0.12).background(Color.gold) }
        }
        .frame(width: size, height: size).clipShape(Circle()).accessibilityHidden(true)
    }
}
