import XCTest

/// The app on a simulated iPhone. The tests with friends need the game server on this Mac:
///     FRIEND=1 node ios/tools/devserver.mjs 8799
final class TinySchemesUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUp() { continueAfterFailure = false }

    /// What was on the screen when something went wrong
    override func record(_ issue: XCTIssue) {
        if app != nil { picture("failed"); print("SCREEN " + app.debugDescription.replacingOccurrences(of: "\n", with: "\nSCREEN ")) }
        super.record(issue)
    }

    private func start(offline: Bool = false, port: Int = 8799, _ more: [String] = []) {
        app = XCUIApplication()
        app.launchArguments = ["-srv", "http://127.0.0.1:\(offline ? 1 : port)"] + more + ["-fresh"]
        app.launch()
        XCTAssert(app.buttons["me"].firstMatch.waitForExistence(timeout: 60), "the start screen, with nothing in front of it")
    }

    // The waits are long because GitHub's Macs can be very slow. They only cost time when something is missing
    private func picture(_ name: String) {
        let a = XCTAttachment(screenshot: UIDevice.current.userInterfaceIdiom == .pad || UIScreen.main.bounds.width > 500 ? XCUIScreen.main.screenshot() : app.screenshot())  // on an iPad the app is a window, and its own picture would be cut off
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    private func tap(_ e: XCUIElement, _ seconds: TimeInterval = 60, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssert(e.waitForExistence(timeout: seconds), "\(e) isn’t there", file: file, line: line)
        settle(e)
        e.tap()
    }

    /// Waits until it has stopped moving: a sheet that still slides in or out swallows the tap
    private func settle(_ e: XCUIElement) {
        var was = CGRect.null
        for _ in 0..<20 {
            let now = e.frame
            if now == was, e.isHittable { return }
            was = now
            usleep(250_000)
        }
    }

    /// The first time with friends we ask for a nickname. "Let’s play!" under the one you get
    private func save() {
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 60), "asks for a nickname before friends see you")
        away(app.buttons["save"], "the nickname’s sheet closes")
    }

    /// Taps a button that closes its own sheet. On a slow Mac a tap can get lost: then it taps once more, and a picture tells about it
    private func away(_ e: XCUIElement, _ what: String, file: StaticString = #filePath, line: UInt = #line) {
        tap(e, file: file, line: line)
        if !gone(e, 15) {
            picture("needed a second tap, \(what)")
            if e.exists { e.tap() }
        }
        XCTAssert(gone(e), what, file: file, line: line)
    }

    /// "Play against Tiny" or "Play with friends"
    private func play(_ how: String, first: Bool = false) {
        away(app.buttons[how], "the game’s sheet closes")
        if first { save() }
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 60), "a table opens")
    }

    /// Finds a game under Play, further down if need be
    private func open(_ g: String) {
        tab("Play")
        let e = app.buttons["game." + g]
        XCTAssert(app.buttons["many.1"].waitForExistence(timeout: 60))
        for _ in 0..<8 where !(e.exists && e.isHittable) { app.swipeUp() }
        XCTAssert(e.exists, "\(g) is under Play")
        settle(e)
        e.tap()
    }

    private func tab(_ name: String) { tap(app.tabBars.buttons[name]) }

    /// Back to the start screen. In the middle of a game it asks first
    private func home(from g: String) {
        tap(app.buttons["home"])
        let leave = app.webViews.buttons["Leave"].firstMatch
        for _ in 0..<40 where !me.isHittable { if leave.exists { tap(leave); break }; usleep(250_000) }
        XCTAssert(me.waitForExistence(timeout: 60), "back from \(g)")
        settle(me)
        for _ in 0..<2 { app.swipeDown(velocity: .fast) }
    }

    private var me: XCUIElement { app.buttons["me"].firstMatch }

    /// A button in a game's page that begins like this
    private func web(_ text: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", text)).firstMatch }

    private func gone(_ e: XCUIElement, _ seconds: TimeInterval = 40) -> Bool {
        XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: e)], timeout: seconds) == .completed
    }

    func test1AloneWithoutInternet() {
        start(offline: true)
        XCTAssert(app.buttons["new.crawl"].waitForExistence(timeout: 60), "the newest game is new to you")
        sleep(1)
        picture("1 first start")
        XCTAssert(app.descendants(matching: .any)["offline"].firstMatch.waitForExistence(timeout: 60), "says that there is no internet")
        XCTAssertFalse(app.buttons["quick.friend"].isEnabled, "no friends without internet")
        XCTAssertFalse(app.buttons["new.lid"].exists, "games you can play alone come first")
        tab("Play")
        sleep(1)
        picture("3 play")
        tap(app.buttons["many.1"])
        XCTAssert(gone(app.buttons["game.splash"]), "nobody can play that alone")
        tap(app.buttons["many.1"])
        open("golf")
        XCTAssert(app.buttons["alone"].waitForExistence(timeout: 60))
        sleep(1)
        picture("4 one game")
        play("alone")
        tap(app.webViews.buttons["Tee off!"])
        XCTAssert(gone(app.webViews.buttons["Tee off!"]), "the cards are dealt")
        sleep(2)
        picture("5 golf")
        XCTAssertFalse(app.buttons["players"].exists)
        home(from: "golf")
        tab("Home")
        tap(app.buttons["card.golf"])
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 60), "the game is still there")
        home(from: "golf")
        XCTAssert(app.buttons["card.golf"].waitForExistence(timeout: 60))
        games(["heist", "flap", "tram", "xw"])
        tab("Home")
        XCTAssert(app.buttons["card.heist"].waitForExistence(timeout: 60))
        sleep(1)
        picture("7 games that wait")
    }

    func test5MoreGamesWithoutInternet() {
        start(offline: true)
        games(["go", "crawl", "lane", "nertz", "crumb", "sol", "shanghai", "stack", "says", "spot"])
    }

    /// Opens each of them, looks at it and goes home
    private func games(_ list: [String]) {
        for g in list {
            open(g)
            play("alone")
            sleep(1)
            if ["heist", "go", "crawl", "lane", "nertz", "flap", "sol"].contains(g) {
                tap(app.webViews.buttons["Easy"].firstMatch)
                sleep(1)
                tap(web("Start"))
                sleep(2)
                for ok in ["Close", "Got it"] where app.webViews.buttons[ok].firstMatch.exists { app.webViews.buttons[ok].firstMatch.tap() }
                sleep(2)
            }
            picture("6 \(g)")
            home(from: g)
        }
    }

    /// The tutorials, from the app's own button
    func test6Tutorials() {
        start(offline: true)
        for g in ["moth", "heist", "golf", "cafe", "crawl", "go"] {
            open(g)
            tap(app.buttons["learn"])
            tap(app.webViews.buttons[g == "go" ? "Lessons" : "Next"].firstMatch)
            sleep(1)
            picture("learn \(g)")
            tap(app.buttons["home"])
            XCTAssert(me.waitForExistence(timeout: 60), "back from the tutorial")
            settle(me)
            for _ in 0..<2 { app.swipeDown(velocity: .fast) }
        }
    }

    /// Rosa sits down at every table, so the games for two can begin
    func test7TogetherWithAFriend() {
        start()
        for g in ["lid", "hatch", "splash", "moth", "cake", "crumb", "doodle"] {
            open(g)
            play("friends", first: g == "lid")
            XCTAssert(app.buttons["players"].waitForExistence(timeout: 60), "Rosa has sat down")
            sleep(1)
            if g == "splash" { picture("1 waiting room") }
            tap(web("Start"))
            sleep(3)
            if g == "doodle" {
                let w = app.webViews.firstMatch
                func at(_ x: Double, _ y: Double) -> XCUICoordinate { w.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
                picture("2 doodle, words to pick")
                at(0.5, 0.64).tap()
                sleep(1)
                at(0.3, 0.55).press(forDuration: 0.05, thenDragTo: at(0.7, 0.7))
                at(0.7, 0.55).press(forDuration: 0.05, thenDragTo: at(0.3, 0.7))
                sleep(1)
            } else if g != "crumb" {  // that one begins at once
                picture("2 \(g), how to play")
                tap(web("I’m ready"))
                sleep(2)
            }
            picture("3 \(g)")
            home(from: g)
        }
        tab("Friends")
        XCTAssert(app.staticTexts["Rosa"].firstMatch.waitForExistence(timeout: 60), "Rosa is a friend now")
        sleep(1)
        picture("4 friends")
        tap(app.buttons["friend"].firstMatch)
        tap(app.buttons["star"])
        sleep(1)
        picture("5 one friend")
        app.swipeDown(velocity: .fast)
        tap(app.buttons["newgroup"])
        tap(app.buttons["member"].firstMatch)
        app.textFields["groupname"].tap()
        app.textFields["groupname"].typeText("Family")
        picture("6 new group")
        tap(app.buttons["savegroup"])
        XCTAssert(app.staticTexts["Family"].waitForExistence(timeout: 60), "the group is there")
        sleep(1)
        picture("7 friends and groups")
        tap(app.buttons["friend.invite"].firstMatch)
        sleep(1)
        picture("8 invite")
        tap(app.buttons["with.cake"])
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 60), "a table opens")
        sleep(5)
        picture("9 the invitation")
    }

    func test2ReportAndHide() {
        start()
        open("heist")
        away(app.buttons["friends"], "the game’s sheet closes")
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 60))
        sleep(1)
        picture("0 nickname before friends see you")
        tap(app.buttons["agree"].firstMatch)
        XCTAssert(app.webViews["terms page"].staticTexts["Be kind"].firstMatch.waitForExistence(timeout: 60), "the terms")
        sleep(1)
        picture("0a terms")
        tap(app.navigationBars.buttons.element(boundBy: 0))
        save()
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 60), "a table opens")
        tap(app.buttons["players"])  // Rosa has sat down
        XCTAssert(app.staticTexts["Rosa"].waitForExistence(timeout: 60))
        picture("1 players")
        tap(app.buttons["report"])
        tap(app.buttons["why.A rude name"])
        picture("2 report")
        tap(app.buttons["send"])
        XCTAssert(app.staticTexts["note"].waitForExistence(timeout: 60), "says thank you")
        XCTAssert(me.waitForExistence(timeout: 60), "and leaves the table, because she’s hidden now")
        tap(me)
        XCTAssertFalse(app.switches["alerts"].exists, "no switch for messages the server can’t send yet")
        tap(app.buttons["people"])
        XCTAssert(app.staticTexts["Rosa"].waitForExistence(timeout: 60))
        picture("3 hidden players")
        tap(app.buttons["Show again"])
        XCTAssert(gone(app.buttons["Show again"]))
    }

    func test3Settings() {
        start()
        sleep(1)
        tab("Scores")
        sleep(1)
        picture("1 scores")
        tab("Friends")
        XCTAssert(app.buttons["pick"].waitForExistence(timeout: 60))
        picture("2 no friends yet")
        tap(me)
        sleep(1)
        picture("3 profile")
        tap(app.buttons["player"])
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 60))
        sleep(1)
        picture("3a your player")
        tap(app.buttons["make"])
        // its tabs and parts aren't plain buttons to the iPhone
        func part(_ t: String) -> XCUIElement { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", t)).firstMatch }
        XCTAssert(part("Hat").waitForExistence(timeout: 60), "the page to build your ant")
        tap(part("Hat"))
        tap(part("Crown"))
        sleep(1)
        picture("3b your own ant")
        tap(web("Save"))
        XCTAssert(app.buttons["privacy"].waitForExistence(timeout: 60), "back in the profile")
        sleep(1)
        picture("3c with the new hat")
        tap(app.buttons["privacy"])
        XCTAssert(app.webViews["privacy page"].staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'What we store'")).firstMatch.waitForExistence(timeout: 60))
        sleep(1)
        picture("4 privacy")
        back()
        tap(app.buttons["look"])
        tap(app.buttons["col.purple"])
        tap(app.buttons["surf.family-oak"])
        tap(app.buttons["High"])
        sleep(1)
        picture("5 sound, table and cards")
        XCTAssert(app.buttons["surf.family-oak"].isSelected, "the new table design")
        app.swipeUp()
        tap(app.buttons["back.corn"])
        sleep(1)
        picture("5a further down")
        back()
        tap(app.buttons["account"])
        let mail = app.textFields["email"]
        tap(mail)
        mail.typeText("ann@example.com")
        picture("6 account")
        tap(app.buttons["sendcode"])
        let code = app.textFields["emailcode"]
        XCTAssert(code.waitForExistence(timeout: 60), "asks for the code")
        tap(code)
        code.typeText("000000")
        XCTAssert(app.staticTexts["wrong"].waitForExistence(timeout: 60), "says that the code is wrong")
        picture("6a the code")
        back()
        app.swipeUp()
        tap(app.buttons["feedback"])
        XCTAssert(app.descendants(matching: .any)["feedbacktext"].firstMatch.waitForExistence(timeout: 60))
        sleep(1)
        picture("6b feedback")
        back()
        tap(app.buttons["done"])
        tap(me)
        sleep(1)
        picture("6c profile again")
        tap(app.buttons["done"])
        tab("Home")
        tap(app.buttons["join"])
        XCTAssert(app.textFields["code"].waitForExistence(timeout: 60))
        app.textFields["code"].typeText("zz")
        XCTAssertFalse(app.buttons["go"].isEnabled)
        app.textFields["code"].typeText("zz")
        XCTAssertEqual(app.textFields["code"].value as? String, "zzzz", "no letter gets lost")
        picture("7 code")
        away(app.buttons["go"], "the code’s sheet closes")
        XCTAssert(app.staticTexts["note"].waitForExistence(timeout: 60), "no such table")
        picture("8 no such table")
        tap(me)
        XCTAssert(app.buttons["privacy"].waitForExistence(timeout: 60))
        app.swipeUp()
        tap(app.buttons["delete"])
        XCTAssert(app.alerts.buttons["Cancel"].waitForExistence(timeout: 60), "there is a way out")
        picture("9 delete everything")
        tap(app.alerts.buttons["Cancel"])
        XCTAssert(gone(app.alerts.firstMatch), "nothing happens")
        tap(app.buttons["delete"])
        tap(app.alerts.buttons["Delete"])
        XCTAssert(app.buttons["quick.tiny"].waitForExistence(timeout: 60), "starts from the beginning")
    }

    /// The quiet question on the start screen, and going back with a swipe
    func test8StarsAndSwipe() {
        start(offline: false, ["-stars"])
        tap(app.buttons["star.2"])
        XCTAssert(app.buttons["rated"].waitForExistence(timeout: 60))
        sleep(1)
        picture("1 stars")
        tap(app.buttons["rated"])
        XCTAssert(gone(app.buttons["star.2"]), "asked once")
        tap(me)
        tap(app.buttons["rates"])
        XCTAssert(app.webViews.staticTexts["Your ratings"].firstMatch.waitForExistence(timeout: 60))
        sleep(1)
        picture("2 your ratings")
        swipeBack()
        tap(app.buttons["done"])  // the profile is there again
        XCTAssert(me.waitForExistence(timeout: 60), "the swipe closes the page")
        tap(app.buttons["invite"])
        XCTAssert(app.buttons["with.golf"].waitForExistence(timeout: 60), "a game to invite somebody to")
        sleep(1)
        picture("3 invite a friend")
        app.swipeDown(velocity: .fast)
        open("stack")
        play("alone")
        XCTAssert(web("Start").waitForExistence(timeout: 60))
        sleep(1)
        swipeBack()
        XCTAssert(me.waitForExistence(timeout: 60), "and leaves a waiting room")
    }

    /// Somebody new: Play Tiny goes straight into Golf, Play with a friend straight to the invitation
    func test9QuickStart() {
        start()
        sleep(1)
        picture("1 somebody new")
        XCTAssertFalse(app.buttons["invite"].exists, "one button for that is enough")
        tap(app.buttons["quick.friend"])
        tap(app.buttons["with.golf"])
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 60), "asks for a nickname")
        sleep(1)
        app.swipeDown(velocity: .fast)
        XCTAssert(gone(app.textFields["name"]), "closed without one")
        sleep(2)
        XCTAssert(me.isHittable, "then no table opens")
        tap(app.buttons["quick.friend"])
        tap(app.buttons["with.golf"])
        save()
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 60), "the table for the friend")
        sleep(5)
        picture("2 the invitation")
    }

    /// Works without internet: the lesson, or past it, and then three holes against Tiny
    func test10PlayTiny() {
        start(offline: true)
        tap(app.buttons["quick.tiny"])
        XCTAssert(app.webViews.buttons["Skip"].firstMatch.waitForExistence(timeout: 60), "the lesson opens at once")
        sleep(1)
        picture("1 the lesson")
        tap(app.webViews.buttons["Skip"].firstMatch)
        XCTAssert(gone(app.webViews.buttons["Skip"].firstMatch), "past the lesson")
        XCTAssert(web("Hole 1 of 3").waitForExistence(timeout: 60), "three holes, and no waiting room")
        sleep(1)
        picture("2 three holes")
        home(from: "golf")
        XCTAssert(app.buttons["card.golf"].waitForExistence(timeout: 60), "the game waits")
        XCTAssert(gone(app.buttons["quick.tiny"]), "the two buttons have done their job")
        sleep(1)
        picture("3 after that")
    }

    /// Another icon on the Home Screen, and the usual one again
    func test11AppIcon() {
        start(offline: true)
        tap(me)
        tap(app.buttons["icon"])
        XCTAssert(app.buttons["icon.Tiny"].waitForExistence(timeout: 60))
        sleep(2)
        picture("1 app icons")
        XCTAssert(app.buttons["icon.Tiny"].isSelected, "the usual one")
        let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        for (n, name) in ["Wizard", "Tiny"].enumerated() {
            tap(app.buttons["icon." + name])
            var ok: XCUIElement?
            for _ in 0..<80 where ok == nil {  // iOS says that the icon has changed
                ok = [app.alerts.buttons.firstMatch, board.alerts.buttons.firstMatch].first { $0.exists }
                usleep(250_000)
            }
            XCTAssert(ok != nil, "iOS tells about the new icon")
            picture("\(n + 2) changed to \(name)")
            ok?.tap()
            XCTAssert(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "isSelected == true"), object: app.buttons["icon." + name])], timeout: 30) == .completed, "\(name) is the icon now")
            if n == 0 {
                XCUIDevice.shared.press(.home)
                sleep(3)
                add({ let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = "4 on the Home Screen"; a.lifetime = .keepAlways; return a }())
                app.activate()
                XCTAssert(app.buttons["icon.Tiny"].waitForExistence(timeout: 60), "the page is still open")
            }
        }
    }

    /// What can be set from our server for everybody: games that take a break, a message on Home, and "There's a new version".
    /// On this server (see .github/workflows/ios.yml) Golf and Moth Ahoy are off
    func test12FromTheServer() {
        start(port: 8798)
        XCTAssert(app.staticTexts["say"].waitForExistence(timeout: 60), "the message")
        XCTAssertEqual(app.staticTexts["say"].label, "Back at **6** <b>tonight</b>", "just as it was written")
        XCTAssert(app.buttons["old.go"].waitForExistence(timeout: 20), "a new version, with the way to the App Store")
        XCTAssert(app.buttons["quick.friend"].exists)
        XCTAssert(gone(app.buttons["quick.tiny"]), "no Golf to start with")
        picture("1 from the server")
        tap(app.buttons["say.x"])
        XCTAssert(gone(app.staticTexts["say"]), "the message is put away")
        tap(app.buttons["old.x"])
        XCTAssert(gone(app.buttons["old.go"]), "the new version too")
        picture("2 both put away")
        tab("Play")
        XCTAssert(app.buttons["game.cake"].waitForExistence(timeout: 20))
        XCTAssertFalse(app.buttons["game.moth"].exists, "Moth Ahoy takes a break")
        picture("3 without Moth Ahoy")
        tab("Home")
        tap(app.buttons["quick.friend"])
        XCTAssert(app.buttons["with.go"].waitForExistence(timeout: 20))
        XCTAssertFalse(app.buttons["with.golf"].exists)
        XCTAssertFalse(app.buttons["with.moth"].exists)
    }

    /// The one Back at the top left of a page behind the profile
    private func back() {
        let b = app.navigationBars.buttons.element(boundBy: 0)
        tap(b)
        XCTAssert(app.buttons["done"].waitForExistence(timeout: 60), "back in the profile")
    }

    private func swipeBack() {
        let w = app.windows.firstMatch
        w.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.6)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.6)))
    }

    /// In English only for now, also on an iPhone in another language
    func test4GermanPhone() {
        start(offline: false, ["-AppleLanguages", "(de)", "-AppleLocale", "de_DE"])
        XCTAssert(app.staticTexts["New to you"].waitForExistence(timeout: 60))
        sleep(1)
        picture("1 start screen")
        app.swipeUp()
        sleep(1)
        picture("2 further down")
        open("moth")
        play("friends", first: true)
        XCTAssert(web("Start").waitForExistence(timeout: 60))
        picture("3 table")
    }
}
