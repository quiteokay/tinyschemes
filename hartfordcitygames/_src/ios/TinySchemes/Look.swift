import SwiftUI

// Colors, letters and shapes, the same as in the games
extension Color {
    static let cream = Color("LaunchBackground")
    static let ink = Color(red: 0.153, green: 0.204, blue: 0.231)
    static let soft = Color(red: 0.357, green: 0.416, blue: 0.443)
    static let pink = Color("AccentColor")
    static let edge = Color(red: 0.918, green: 0.863, blue: 0.749)
    static let butter = Color(red: 1, green: 0.941, blue: 0.761)
}

extension Font {
    static func title(_ size: CGFloat) -> Font { .custom("Baloo2-ExtraBold", size: size, relativeTo: .title2) }
    static func text(_ size: CGFloat, heavy: Bool = false) -> Font { .custom(heavy ? "Nunito-ExtraBold" : "Nunito-Bold", size: size, relativeTo: .body) }
}

struct Panel: ViewModifier {
    var color = Color.white
    var radius: CGFloat = 24
    func body(content: Content) -> some View {
        content
            .background(color, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .background(RoundedRectangle(cornerRadius: radius, style: .continuous).fill(Color.edge).offset(y: 4))
    }
}
extension View {
    func panel(_ color: Color = .white, radius: CGFloat = 24) -> some View { modifier(Panel(color: color, radius: radius)) }
}

struct PinkButton: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.text(17, heavy: true))
            .foregroundStyle(.white)
            .padding(.horizontal, 16)
            .frame(minHeight: 46)
            .background(Color.pink.opacity(enabled ? 1 : 0.45), in: RoundedRectangle(cornerRadius: 15, style: .continuous))
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.spring(duration: 0.2), value: configuration.isPressed)
    }
}

struct Press: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.spring(duration: 0.2), value: configuration.isPressed)
    }
}

// A picture that belongs to the games
struct Picture: View {
    let path: String
    var body: some View {
        if let image = Game.shared.picture(path) { Image(uiImage: image).resizable().scaledToFit() } else { Color.edge }
    }
}
