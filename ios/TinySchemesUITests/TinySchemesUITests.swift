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

    private func start(offline: Bool = false, _ more: [String] = []) {
        app = XCUIApplication()
        app.launchArguments = ["-srv", offline ? "http://127.0.0.1:1" : "http://127.0.0.1:8799"] + more + ["-fresh"]
        app.launch()
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 30), "asks for a name first")
    }

    private func picture(_ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    private func tap(_ e: XCUIElement, _ seconds: TimeInterval = 15, file: StaticString = #filePath, line: UInt = #line) {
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

    /// "Let’s play!" under the name you get
    private func save() {
        tap(app.buttons["save"])
        XCTAssert(gone(app.buttons["save"]), "the first sheet closes")
    }

    /// "Play against Tiny" or "Play with friends"
    private func play(_ how: String) {
        tap(app.buttons[how])
        XCTAssert(gone(app.buttons[how]), "the game’s sheet closes")
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 10), "a table opens")
    }

    /// Finds a game on the start screen, further down if need be
    private func open(_ g: String) {
        let e = app.buttons["game." + g]
        XCTAssert(e.waitForExistence(timeout: 10))
        settle(app.buttons["me"])
        for _ in 0..<5 where !e.isHittable { app.swipeUp() }
        e.tap()
    }

    private func gone(_ e: XCUIElement, _ seconds: TimeInterval = 10) -> Bool {
        XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: e)], timeout: seconds) == .completed
    }

    func test1AloneWithoutInternet() {
        start(offline: true)
        picture("1 first start")
        save()
        XCTAssert(app.buttons["game.golf"].waitForExistence(timeout: 10))
        sleep(1)
        picture("2 start screen")
        open("golf")
        XCTAssert(app.buttons["alone"].waitForExistence(timeout: 5))
        sleep(1)
        picture("3 one game")
        play("alone")
        tap(app.webViews.buttons["Tee off!"])
        XCTAssert(gone(app.webViews.buttons["Tee off!"]), "the cards are dealt")
        sleep(2)
        picture("4 golf")
        XCTAssertFalse(app.buttons["players"].exists)
        tap(app.buttons["home"])
        tap(app.buttons["card.golf"])
        XCTAssert(app.buttons["home"].waitForExistence(timeout: 10), "the game is still there")
        tap(app.buttons["home"])
        XCTAssert(app.buttons["card.golf"].waitForExistence(timeout: 10))
        games(["harbor", "flap", "tram", "xw"])
        picture("6 games that wait")
    }

    func test5MoreGamesWithoutInternet() {
        start(offline: true)
        save()
        XCTAssert(app.buttons["game.golf"].waitForExistence(timeout: 10))
        games(["stack", "says", "spot", "shanghai"])
    }

    /// Opens each of them, looks at it and goes home
    private func games(_ list: [String]) {
        for g in list {
            open(g)
            play("alone")
            sleep(1)
            if ["harbor", "flap"].contains(g) {
                tap(app.webViews.buttons["Easy"].firstMatch)
                sleep(1)
                tap(app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] 'Start'")).firstMatch)
                sleep(3)
            }
            picture("5 \(g)")
            tap(app.buttons["home"])
            XCTAssert(app.buttons["me"].waitForExistence(timeout: 10), "back from \(g)")
            app.swipeDown(velocity: .fast)
        }
    }

    func test2ReportAndHide() {
        start()
        save()
        open("harbor")
        play("friends")
        tap(app.buttons["players"], 20)  // Rosa has sat down
        XCTAssert(app.staticTexts["Rosa"].waitForExistence(timeout: 5))
        picture("1 players")
        tap(app.buttons["report"])
        tap(app.buttons["why.A rude name"])
        picture("2 report")
        tap(app.buttons["send"])
        XCTAssert(app.staticTexts["note"].waitForExistence(timeout: 10), "says thank you")
        XCTAssert(app.buttons["me"].waitForExistence(timeout: 10), "and leaves the table, because she’s hidden now")
        app.tabBars.buttons["Settings"].tap()
        tap(app.buttons["people"])
        XCTAssert(app.staticTexts["Rosa"].waitForExistence(timeout: 5))
        picture("3 hidden players")
        tap(app.buttons["Show again"])
        XCTAssert(gone(app.buttons["Show again"]))
    }

    func test3Settings() {
        start()
        save()
        sleep(1)
        app.tabBars.buttons["Scores"].tap()
        sleep(1)
        picture("1 scores")
        app.tabBars.buttons["Settings"].tap()
        sleep(1)
        picture("2 settings")
        tap(app.buttons["privacy"])
        XCTAssert(app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'What we store'")).firstMatch.waitForExistence(timeout: 10))
        sleep(1)
        picture("3 privacy")
        tap(app.buttons["close"])
        XCTAssert(gone(app.buttons["close"]), "the privacy page closes")
        tap(app.buttons["look"])
        sleep(1)
        picture("4 table and cards")
        tap(app.buttons["home"])
        tap(app.buttons["account"])
        let mail = app.webViews.textFields.firstMatch
        tap(mail)
        mail.typeText("ann@example.com")
        sleep(1)
        XCTAssert(mail.isHittable, "the keyboard isn’t in the way")
        picture("5 account")
        tap(app.buttons["home"])
        tap(app.tabBars.buttons["Play"])
        tap(app.buttons["join"])
        app.textFields["code"].typeText("zz")
        XCTAssertFalse(app.buttons["go"].isEnabled)
        app.textFields["code"].typeText("zz")
        picture("6 code")
        tap(app.buttons["go"])
        XCTAssert(app.staticTexts["note"].waitForExistence(timeout: 12), "no such table")
        picture("7 no such table")
        app.tabBars.buttons["Settings"].tap()
        tap(app.buttons["delete"])
        tap(app.buttons["Delete"].firstMatch)
        XCTAssert(app.textFields["name"].waitForExistence(timeout: 20), "starts from the beginning")
    }

    func test4Languages() {
        for l in ["de", "es", "zh-Hans", "ar"] {
            start(offline: false, ["-AppleLanguages", "(\(l))"])
            save()
            XCTAssert(app.buttons["game.golf"].waitForExistence(timeout: 10))
            sleep(1)
            picture(l)
            open("golf")
            play("friends")
            sleep(2)
            picture(l + " table")
            app.terminate()
        }
    }
}
