import AVFoundation
import Capacitor
import UIKit
import WebKit

/// The web view, plus what a web page cannot do on an iPhone. The twin of
/// Android's MainActivity.java, and the game sees the same four objects:
/// `BardShelf` (src/core/appShelf.ts), `BardTouch` (touchTick.ts), `BardFiles`
/// (phoneFiles.ts) and `BardText` (src/ui/textScale.ts). It needs no permission
/// to play. Android's fifth, `BardMotion`, is not needed: WebKit itself tells an
/// open page that Reduce Motion has changed. Nor is its sixth, `BardSound`: iOS itself
/// lets one app be heard at a time, by the page's `audioSession` (src/audio/audioSession.ts).
///
/// Android lets a page call the app and wait for an answer. Here a page can only
/// post a message, so what the game asks for (the saves, the text size) is
/// written into the page before it starts.
final class BardViewController: CAPBridgeViewController {
    private static let mark = "/* bard */"
    private let tick = UIImpactFeedbackGenerator(style: .light)

    override func capacitorDidLoad() {
        guard let content = webView?.configuration.userContentController else { return }
        content.add(self, name: "bard")
        let hear = NotificationCenter.default
        // Every opening of the page asks this first: the start, the game's own
        // reload, and one after iOS ended the page to get memory back. The saves
        // written into it must be the newest, or the walk would go backwards.
        hear.addObserver(self, selector: #selector(offer), name: .capacitorDecidePolicyForNavigationAction, object: nil)
        hear.addObserver(self, selector: #selector(leaving), name: UIApplication.willResignActiveNotification, object: nil)
        hear.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
        hear.addObserver(self, selector: #selector(rerouted), name: AVAudioSession.routeChangeNotification, object: nil)
        hear.addObserver(self, selector: #selector(textChanged), name: UIContentSizeCategory.didChangeNotification, object: nil)
        #if DEBUG
        answerTests()
        #endif
    }

    // MARK: - What the game finds in its page

    @objc private func offer() {
        guard let content = webView?.configuration.userContentController else { return }
        let others = content.userScripts.filter { !$0.source.hasPrefix(Self.mark) }
        content.removeAllUserScripts()
        others.forEach(content.addUserScript)
        let kept = (try? String(contentsOf: shelf, encoding: .utf8)).flatMap(Self.quoted) ?? "null"
        let scale = UIFontMetrics(forTextStyle: .body).scaledValue(for: 100) / 100
        content.addUserScript(WKUserScript(source: """
        \(Self.mark)
        (() => {
          const tell = (...words) => window.webkit.messageHandlers.bard.postMessage(words);
          let kept = \(kept);
          window.BardShelf = { load: () => kept, save: (text) => { kept = text; tell('shelf', text); } };
          window.BardTouch = { tick: () => tell('tick') };
          window.BardText = { scale: () => \(scale) };
          window.BardFiles = {
            picksByType: true,
            keep: (name, data) => tell('keep', name, data),
            send: (name, type, data) => tell('send', name, data),
          };
        })();
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    private static func quoted(_ text: String) -> String? {
        (try? JSONEncoder().encode(text)).flatMap { String(data: $0, encoding: .utf8) }
    }

    /// A file of our own: written at once, and never cleared the way iOS may
    /// clear a web page's storage.
    private var shelf: URL {
        URL.applicationSupportDirectory.appending(path: "bard-shelf.json")
    }

    private func save(_ text: String) {
        try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        try? Data(text.utf8).write(to: shelf, options: .atomic)
    }

    // MARK: - Telling the game; it decides what to do (src/main.ts)

    private func tellGame(_ call: String, then: (() -> Void)? = nil) {
        webView?.evaluateJavaScript("window.bard && window.bard.\(call); null") { _, _ in then?() }
    }

    /// A call, the lock button, another app, or a pulled-down control centre.
    @objc private func leaving() {
        tellGame("save()")
        tellGame("hush()")
    }

    // The two audio notices can arrive off the main thread.

    @objc private func interrupted(_ notice: Notification) {
        let kind = notice.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        guard kind == AVAudioSession.InterruptionType.began.rawValue else { return }
        DispatchQueue.main.async { self.tellGame("hush()") }
    }

    /// Headphones pulled out: never go on out loud.
    @objc private func rerouted(_ notice: Notification) {
        let why = notice.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
        guard why == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue else { return }
        DispatchQueue.main.async { self.tellGame("hush()") }
    }

    /// The game lays itself out once for a text size, so it starts again, as on Android.
    @objc private func textChanged() {
        tellGame("save()") { self.webView?.reload() }
    }

    // MARK: - Files

    private func written(_ name: Any, _ base64: Any) -> URL? {
        guard let name = name as? String, let base64 = base64 as? String, let data = Data(base64Encoded: base64) else { return nil }
        let file = URL.temporaryDirectory.appending(path: (name as NSString).lastPathComponent)
        do {
            try data.write(to: file, options: .atomic)
        } catch {
            return nil
        }
        return file
    }

    /// Ask where to keep a copy of the walk.
    private func keep(_ file: URL?) {
        guard let file else { return tellGame("kept(false)") }
        let place = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
        place.delegate = self
        present(place, animated: true)
    }

    /// The share sheet. Only the app the player picks gets the file.
    private func send(_ file: URL?) {
        guard let file else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        // An iPad refuses to open one that points at nothing.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        present(sheet, animated: true)
    }
}

extension BardViewController: WKScriptMessageHandler {
    func userContentController(_ content: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let words = message.body as? [Any], let what = words.first as? String else { return }
        switch (what, words.count) {
        case ("tick", 1): tick.impactOccurred() // silent when System Haptics is off
        case ("shelf", 2): if let text = words[1] as? String { save(text) }
        case ("keep", 3): keep(written(words[1], words[2]))
        case ("send", 3): send(written(words[1], words[2]))
        default: break
        }
    }
}

extension BardViewController: UIDocumentPickerDelegate {
    /// Closing the screen without choosing calls nothing here: they changed their mind.
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        tellGame("kept(true)")
    }
}

#if DEBUG
extension BardViewController {
    /// Lets ios/App/Smoke ask the page a question: it leaves JavaScript in a
    /// folder and finds the answer there. Not in a release build.
    private func answerTests() {
        guard let path = ProcessInfo.processInfo.environment["BARD_PROBE"] else { return }
        let folder = URL(fileURLWithPath: path)
        let ask = folder.appending(path: "ask.js")
        Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
            guard let question = try? String(contentsOf: ask, encoding: .utf8) else { return }
            try? FileManager.default.removeItem(at: ask)
            let body = "return JSON.stringify({ value: await (\(question)) })"
            self?.webView?.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { result in
                let answer: String
                switch result {
                case .success(let value): answer = value as? String ?? "{}"
                case .failure(let error): answer = "failed: \(error as NSError)"
                }
                try? Data(answer.utf8).write(to: folder.appending(path: "answer.json"), options: .atomic)
            }
        }
    }
}
#endif
