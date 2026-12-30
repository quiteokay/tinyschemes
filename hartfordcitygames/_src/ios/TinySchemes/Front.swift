import Foundation

// What the games tell the start screen: who is playing, what can be continued, whose table is open. Already in the player's language (front() in src/app.js)
struct Front: Decodable, Equatable {
    struct Card: Decodable, Equatable, Identifiable {
        let i: Int // position, to tap it
        let t: String // title
        let s: String // small text
        let b: String // button
        let pic: String
        let hot: Bool // somebody is waiting, or it's my turn
        let x: Bool // can be put away
        var id: String { "\(i) \(t) \(s)" }
    }
    struct Tile: Decodable, Equatable, Identifiable {
        let g: String, t: String, s: String, pic: String
        var id: String { g }
        var worksOffline: Bool { ["golf", "shanghai"].contains(g) }
    }
    struct Friend: Decodable, Equatable, Identifiable {
        let pic: String, n: String, w: Int
        var id: String { n + pic }
    }

    let at: Bool // the games are on their home page, so the start screen may show
    let me: String
    let pic: String
    let picked: Bool // has chosen a name
    let email: String
    let mail: Bool // the server can send emails
    let push: Bool // the server can send notifications
    let lang: String
    let vol: Int
    let v: String
    let cards: [Card]
    let tiles: [Tile]
    let stand: [Friend]

    init?(_ message: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: message), let front = try? JSONDecoder().decode(Front.self, from: data) else { return nil }
        self = front
    }
}
