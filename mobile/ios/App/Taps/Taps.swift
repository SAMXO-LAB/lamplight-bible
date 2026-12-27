import XCTest

/// Uses the app with real taps and swipes, after check/page.js has walked through its pages from the inside.
final class Taps: XCTestCase {
    private let app = XCUIApplication()
    private let phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() {
        continueAfterFailure = true
        app.launch()
    }

    /// Kept beside the other pictures when run.mjs says where.
    private func picture(_ name: String) {
        sleep(1)
        let shot = XCUIScreen.main.screenshot()
        if let folder = ProcessInfo.processInfo.environment["PICTURES"] {
            try? shot.pngRepresentation.write(to: URL(fileURLWithPath: "\(folder)/\(name).png"))
        }
    }

    private func words(_ text: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }

    private func sees(_ text: String, _ message: String) { XCTAssertTrue(words(text).waitForExistence(timeout: 15), message) }

    private func swipeBack() {
        let edge = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5))
        edge.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)))
    }

    func testBars() {
        let tabs = app.tabBars.firstMatch
        XCTAssertTrue(tabs.waitForExistence(timeout: 30), "Apple's tab bar")
        tabs.buttons["Stories"].tap()
        sees("Noah and the Ark", "the tab bar opens Stories")
        picture("20-stories")
        tabs.buttons["Explore"].tap()
        sees("Dictionary", "the tab bar opens Explore")
        words("Timeline").tap()
        XCTAssertTrue(app.navigationBars.staticTexts["Timeline"].waitForExistence(timeout: 10), "the title is in Apple's bar")
        picture("21-timeline")
        app.navigationBars.buttons["Back"].tap()
        sees("Dictionary", "Back goes back")
        words("Timeline").tap()
        XCTAssertTrue(app.navigationBars.staticTexts["Timeline"].waitForExistence(timeout: 10))
        swipeBack()
        sees("Dictionary", "a swipe from the edge goes back")
        if app.navigationBars.staticTexts["Timeline"].exists { app.navigationBars.buttons["Back"].tap() }
        words("Maps").tap()
        XCTAssertTrue(app.navigationBars.staticTexts["Maps"].waitForExistence(timeout: 10))
        swipeBack()
        sees("Dictionary", "a swipe from the edge goes back, also over the map")
        picture("22-swiped-back")
    }

    func testChapter() {
        XCTAssertTrue(app.tabBars.firstMatch.waitForExistence(timeout: 30))
        // the home screen offers Psalm 23 until a chapter was read, and then that chapter
        let (chapter, following) = words("Psalm 23").waitForExistence(timeout: 5) ? ("Psalm 23", "Psalm 24") : ("Genesis 1", "Genesis 2")
        words(chapter).tap()
        let turn = app.toolbars.firstMatch
        XCTAssertTrue(turn.buttons["Next chapter"].waitForExistence(timeout: 15), "the chapter's bar")
        picture("23-chapter")
        turn.buttons["Next chapter"].tap()
        XCTAssertTrue(turn.buttons[following].waitForExistence(timeout: 10), "the next chapter")
        turn.buttons[following].tap()
        sees("Old Testament", "choosing another book")
        picture("24-books")
    }

    func testReminder() {
        let tabs = app.tabBars.firstMatch
        XCTAssertTrue(tabs.waitForExistence(timeout: 30))
        tabs.buttons["You"].tap()
        sees("Daily verse reminder", "the You screen")
        app.webViews.switches.firstMatch.tap()
        // iOS asks the first time only, and a busy Mac can take a while to show it
        let allow = phone.buttons["Allow"], on = words("Every day at")
        let end = Date().addingTimeInterval(30)
        while Date() < end, !allow.exists, !on.exists { usleep(300_000) }
        if allow.exists { picture("25-permission"); allow.tap() }
        sees("Every day at", "the reminder is on")
        picture("26-reminder")
    }

    func testIcon() {
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(phone.icons["Bible Comet"].waitForExistence(timeout: 10), "the icon on the Home Screen")
        if !phone.icons["Bible Comet"].isHittable { phone.swipeLeft() }
        picture("28-icon")
    }

    func testShare() {
        XCTAssertTrue(app.tabBars.firstMatch.waitForExistence(timeout: 30))
        app.webViews.buttons["Share"].firstMatch.tap()
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 12), "Apple's share menu")
        sleep(3)
        picture("27-share")
    }

    /// The last one, because it changes the theme.
    func testThemeIcon() {
        XCTAssertTrue(app.navigationBars.firstMatch.waitForExistence(timeout: 30))
        app.navigationBars.buttons["Theme"].tap()
        let midnight = words("Midnight") // a button that stays pressed is a switch to the phone
        let there = midnight.waitForExistence(timeout: 10)
        picture("31-themes")
        XCTAssertTrue(there, "the themes")
        let before = "\(midnight.elementType.rawValue) \(midnight.frame) \(midnight.isHittable)"
        midnight.tap()
        // iOS says "You have changed the icon for Bible Comet", in the app or over it
        let end = Date().addingTimeInterval(15)
        while Date() < end, !app.alerts.firstMatch.exists, !phone.alerts.firstMatch.exists { usleep(300_000) }
        let alert = app.alerts.firstMatch.exists ? app.alerts.firstMatch : phone.alerts.firstMatch
        XCTAssertTrue(alert.exists, "the icon changes with the theme (\(before), now \(String(describing: midnight.exists ? midnight.value : nil)), selected \(midnight.exists && midnight.isSelected))")
        picture("29-icon-changed")
        if alert.exists { alert.buttons.firstMatch.tap() }
        XCUIDevice.shared.press(.home)
        sleep(2)
        picture("30-icon-midnight")
    }
}
