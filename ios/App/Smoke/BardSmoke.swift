import XCTest

/// Does the iPhone app open, draw, take a tap, sit out an interruption and keep
/// its save? The twin of tools/android-smoke.mjs, run by .github/workflows/ios.yml.
///
/// Taps are real taps on the simulator's glass. The page is read by leaving a
/// question in a folder that the debug build watches (BardViewController's
/// `answerTests`). A simulator shares the Mac's disk, so both can see it.
///
/// A simulator says nothing about speed, heat, sound, touch or a phone call.
final class BardSmoke: XCTestCase {
    private let app = XCUIApplication()
    private let folder = URL(fileURLWithPath: "/tmp/bard-smoke")

    override func setUpWithError() throws {
        continueAfterFailure = true
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        app.launchEnvironment["BARD_PROBE"] = folder.path
    }

    // MARK: - The checks

    func testWalk() throws {
        try open()
        let page = try ask("""
        (async () => ({ url: location.href, agent: navigator.userAgent, size: innerWidth + 'x' + innerHeight,
          screen: screen.width + 'x' + screen.height, quality: bard.stage.qualityLabel(),
          parts: ['BardShelf', 'BardTouch', 'BardText', 'BardFiles'].filter((n) => !window[n]).join() }))()
        """) as? [String: Any] ?? [:]
        print("page: \(page)")
        XCTAssertEqual(page["parts"] as? String, "", "the shell offers all four parts")
        XCTAssertEqual(page["size"] as? String, page["screen"] as? String, "the road fills the screen")
        try picture("ios-first")
        print("opening, ms: \(try ask(Self.marks) ?? "")")

        _ = try ask("""
        (() => { window.__taps = 0; window.__ticks = 0; addEventListener('pointerdown', () => window.__taps++, true);
          window.__presses = [];
          for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) addEventListener(type, (e) =>
            window.__presses.push([type, e.pointerId, Math.round(e.timeStamp), Math.round(performance.now()), e.isTrusted ? '' : 'ours'].join(' ')), true);
          const phone = window.BardTouch; window.BardTouch = { tick() { phone.tick(); window.__ticks++; } }; })()
        """)
        for _ in 0..<6 {
            tapRoad()
            Thread.sleep(forTimeInterval: 0.3)
        }
        let played = try state()
        print("played: \(played)")
        // Which finger, when it says it was, when the page heard: a tap counted twice shows here.
        print("presses: \(try ask("window.__presses.join(', ')") ?? "")")
        XCTAssertEqual(played["taps"] as? Int, 6, "six taps on the glass reach the game")
        XCTAssertGreaterThan(played["hits"] as? Int ?? 0, 0, "a tap plays a note")
        XCTAssertEqual(played["ticks"] as? Int, played["hits"] as? Int, "one tick for each note hit")
        XCTAssertEqual(played["audio"] as? String, "running", "a tap starts the sound")
        try picture("ios-walk")

        // Another app, for real.
        _ = try ask("(() => { document.addEventListener('visibilitychange', () => { if (document.hidden) { window.__hid = (window.__hid ?? 0) + 1; window.__missed = bard.stage.performance?.misses; } }); })()")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 4)
        app.activate()
        try until("the waiting note", 30) { try state()["ringing"] as? Bool == true }
        let back = try state()
        print("back: \(back)")
        XCTAssertEqual(back["hid"] as? Int, 1, "another app: the page is told it is hidden")
        XCTAssertNotEqual(back["audio"] as? String, "running", "another app: silent until a tap")
        XCTAssertEqual(back["misses"] as? Int, back["missed"] as? Int, "another app: no note went by")
        tapRoad()
        try until("the sound to come back", 20) {
            let now = try state()
            return now["audio"] as? String == "running" && (now["hits"] as? Int ?? 0) > (back["hits"] as? Int ?? 0)
        }

        // Ended two seconds after leaving.
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 2)
        app.terminate()
        try open()
        let again = try state()
        print("again: \(again)")
        XCTAssertGreaterThan(again["s"] as? Double ?? 0, 0, "the walk was going")
        XCTAssertGreaterThanOrEqual(again["s"] as? Double ?? 0, (back["s"] as? Double ?? 0) - 0.2, "being ended two seconds after leaving loses nothing")
    }

    /// iOS may throw a page's own storage away. The shelf must bring the walk back,
    /// and must never bring back an older one than the page has.
    func testShelf() throws {
        try open()
        _ = try ask("(() => { const s = bard.stage; s.journey = { ...s.journey, coins: 4321 }; s.persist(); localStorage.clear(); s.restoring = true; setTimeout(() => location.reload(), 300); })()")
        Thread.sleep(forTimeInterval: 2)
        try ready()
        XCTAssertGreaterThanOrEqual(try coins(), 4321, "a cleared page gets its walk back, the newest one")
        _ = try ask("(() => { const s = bard.stage; s.journey = { ...s.journey, coins: 9000 }; s.persist(); setTimeout(() => location.reload(), 300); })()")
        Thread.sleep(forTimeInterval: 2)
        try ready()
        XCTAssertGreaterThanOrEqual(try coins(), 9000, "an ordinary reload keeps the newest walk")
        app.terminate()
        try open()
        XCTAssertGreaterThanOrEqual(try coins(), 9000, "and so does opening the app again")
    }

    func testFiles() throws {
        try open()
        _ = try ask("(() => { const s = bard.stage; const say = s.kept.bind(s); s.kept = (safe) => { window.__kept = safe; say(safe); }; s.persist(); s.keepsake('save'); })()")
        let save = app.buttons["Save"].firstMatch
        XCTAssertTrue(save.waitForExistence(timeout: 30), "a saved walk: iOS asks where to put it")
        try picture("ios-keep")
        if save.exists {
            save.tap()
            // A second go finds the first one's file there.
            let replace = app.buttons["Replace"].firstMatch
            if replace.waitForExistence(timeout: 3) { replace.tap() }
            try until("the game to hear it is safe", 20) { try ask("window.__kept === true") as? Bool == true }
        }
        _ = try ask("(() => { bard.stage.pressPostcard(); })()")
        let sheet = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Save Image'")).firstMatch
        XCTAssertTrue(sheet.waitForExistence(timeout: 30), "a postcard: the share sheet opens")
        Thread.sleep(forTimeInterval: 2)
        try picture("ios-share")
    }

    /// What iOS hands to VoiceOver, and the largest ordinary text size but one.
    func testReadable() throws {
        app.launchArguments = ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryXXL"]
        try open()
        let size = try ask("window.BardText.scale()") as? Double ?? 0
        print("text size: \(size)")
        XCTAssertGreaterThan(size, 1.1, "the phone's text size reaches the game")
        for name in ["The road. Tap in time", "Sound", "Songbook"] {
            let match = NSPredicate(format: "label BEGINSWITH %@", name)
            XCTAssertTrue(app.descendants(matching: .any).matching(match).firstMatch.waitForExistence(timeout: 20), "VoiceOver is told: \(name)")
        }
        try picture("ios-big-words")
    }

    /// Only true when Reduce Motion is on: ios.yml turns it on for this one.
    func testLessMotion() throws {
        try open()
        XCTAssertEqual(try ask("bard.stage.rig.calm === true") as? Bool, true, "Reduce Motion reaches the camera")
    }

    /// The icon and the launch screen, for looking at (run 457).
    func testFace() throws {
        try open()
        app.terminate()
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 2)
        try picture("ios-icon")
        let icon = home.icons["Wandering Bard"].firstMatch
        guard icon.exists, icon.isHittable else { return print("the icon is on another page") }
        icon.tap()
        try picture("ios-launch")
    }

    // MARK: - Tools

    private func open() throws {
        app.launch()
        try ready()
    }

    private static let marks = "performance.getEntriesByType('mark').filter((m) => /boot:(main|stage|warm|frame.-draw)/.test(m.name)).map((m) => m.name.slice(5) + ' ' + Math.round(m.startTime)).join(', ')"

    /// Four frames drawn: on a simulator the first is still on its way to the glass
    /// when the game thinks it is done.
    private func ready() throws {
        try until("the road", 120) { try ask("performance.getEntriesByName('boot:frame4-draw').length > 0") as? Bool == true }
    }

    private func tapRoad() {
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).tap()
    }

    private func coins() throws -> Int {
        try ask("bard.stage.journey.coins") as? Int ?? -1
    }

    private func state() throws -> [String: Any] {
        try ask("""
        (() => { const s = bard.stage; return { audio: s.ctx?.state, hits: s.performance?.hits, misses: s.performance?.misses,
          s: s.journey.s, ringing: s.notes.ring.visible, taps: window.__taps, ticks: window.__ticks, hid: window.__hid, missed: window.__missed }; })()
        """) as? [String: Any] ?? [:]
    }

    private struct Trouble: Error, CustomStringConvertible {
        let description: String
    }

    private func ask(_ js: String) throws -> Any? {
        let answer = folder.appendingPathComponent("answer.json")
        try? FileManager.default.removeItem(at: answer)
        try Data(js.utf8).write(to: folder.appendingPathComponent("ask.js"), options: .atomic)
        let end = Date().addingTimeInterval(20)
        while Date() < end {
            if let data = try? Data(contentsOf: answer) {
                guard let reply = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    throw Trouble(description: String(decoding: data, as: UTF8.self))
                }
                return reply["value"]
            }
            Thread.sleep(forTimeInterval: 0.05)
        }
        throw Trouble(description: "no answer in 20 s to \(js.prefix(120))")
    }

    private func until(_ what: String, _ seconds: TimeInterval, _ met: () throws -> Bool) throws {
        let end = Date().addingTimeInterval(seconds)
        var last: Error?
        while Date() < end {
            do {
                if try met() { return }
            } catch {
                last = error
            }
            Thread.sleep(forTimeInterval: 0.3)
        }
        throw Trouble(description: "timed out waiting for \(what). \(last.map { "\($0)" } ?? "")")
    }

    private func picture(_ name: String) throws {
        try XCUIScreen.main.screenshot().pngRepresentation.write(to: folder.appendingPathComponent("\(name).png"))
    }
}
