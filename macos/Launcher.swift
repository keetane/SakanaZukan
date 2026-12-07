import AppKit
import Foundation

private let launcherEnglish: [String: String] = [
    "ブラウザで開く": "Open in Browser",
    "Typing Fishing を終了": "Quit Typing Fishing",
    "Node.jsが見つかりません。プロジェクトで npm run launcher:build を実行し直してください。": "Node.js was not found. Run npm run launcher:build in the project to rebuild the launcher.",
    "ローカルサーバーが終了しました。アプリを起動し直してください。": "The local server stopped. Please reopen the app.",
    "ローカルサーバーを起動できませんでした。": "The local server could not be started.",
    "起動を確認できませんでした。ほかの開発サーバーが動いていないか確認してください。": "Startup could not be confirmed. Check whether another development server is running.",
    "起動の応答を確認できませんでした。": "The startup response could not be verified.",
    "5173番ポートは使用中です。npm run dev など、起動中の開発サーバーを終了してから、もう一度開いてください。ほかのプロセスは停止していません。": "Port 5173 is already in use. Stop your development server, such as npm run dev, and reopen the app. No other process has been stopped.",
    "ブラウザを開けませんでした。http://127.0.0.1:5173/ をブラウザで開いてください。": "The browser could not be opened. Visit http://127.0.0.1:5173/ in your browser.",
    "閉じる": "Close",
]


final class LauncherDelegate: NSObject, NSApplicationDelegate {
    private let language: String = {
        if let override = CommandLine.arguments.first(where: { $0 == "--language=ja" || $0 == "--language=en" }) {
            return override.hasSuffix("=en") ? "en" : "ja"
        }
        return Locale.preferredLanguages.first?.hasPrefix("ja") == true ? "ja" : "en"
    }()
    private func text(_ japanese: String) -> String {
        language == "ja" ? japanese : (launcherEnglish[japanese] ?? japanese)
    }
    private var server: Process?
    private var inputPipe: Pipe?
    private var outputPipe: Pipe?
    private var startupTimeout: DispatchWorkItem?
    private var output = Data()
    private var ready = false
    private var quitting = false
    let smokeTest = CommandLine.arguments.contains("--smoke-test")
    private(set) var failed = false
    private let address = URL(string: "http://127.0.0.1:5173/")!

    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenu()
        startServer()
    }

    private func installMenu() {
        let menu = NSMenu()
        let application = NSMenuItem()
        let submenu = NSMenu()
        let open = NSMenuItem(title: text("ブラウザで開く"), action: #selector(openBrowser), keyEquivalent: "o")
        open.target = self
        submenu.addItem(open)
        submenu.addItem(.separator())
        submenu.addItem(NSMenuItem(title: text("Typing Fishing を終了"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        application.submenu = submenu
        menu.addItem(application)
        NSApp.mainMenu = menu
    }

    private func startServer() {
        guard let node = Bundle.main.object(forInfoDictionaryKey: "TypingFishingNodePath") as? String,
              FileManager.default.isExecutableFile(atPath: node),
              let resources = Bundle.main.resourceURL else {
            fail(text("Node.jsが見つかりません。プロジェクトで npm run launcher:build を実行し直してください。"))
            return
        }
        let process = Process()
        let input = Pipe(), out = Pipe()
        process.executableURL = URL(fileURLWithPath: node)
        process.arguments = [resources.appendingPathComponent("server.mjs").path, resources.appendingPathComponent("web", isDirectory: true).path] + (smokeTest ? ["--smoke-test"] : [])
        process.standardInput = input
        process.standardOutput = out
        process.standardError = FileHandle.nullDevice
        // No inherited NODE_OPTIONS, preload hooks, or unrelated secret environment.
        process.environment = ["PATH": "/usr/bin:/bin", "LANG": "ja_JP.UTF-8"]
        process.currentDirectoryURL = resources
        out.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil; return }
            DispatchQueue.main.async { self?.receive(data) }
        }
        process.terminationHandler = { [weak self] _ in
            DispatchQueue.main.async {
                guard let self, !self.quitting, !self.failed else { return }
                self.fail(self.text("ローカルサーバーが終了しました。アプリを起動し直してください。"))
            }
        }
        server = process; inputPipe = input; outputPipe = out
        do { try process.run() }
        catch { fail(text("ローカルサーバーを起動できませんでした。")); return }
        let timeout = DispatchWorkItem { [weak self] in
            guard let self, !self.ready, !self.failed else { return }
            self.fail(text("起動を確認できませんでした。ほかの開発サーバーが動いていないか確認してください。"))
        }
        startupTimeout = timeout
        DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: timeout)
    }

    private func receive(_ data: Data) {
        guard !failed, !quitting else { return }
        output.append(data)
        guard output.count < 8192 else { fail(text("起動の応答を確認できませんでした。")); return }
        guard let newline = output.firstIndex(of: 10) else { return }
        let line = output[..<newline]
        output.removeSubrange(...newline)
        guard let message = try? JSONSerialization.jsonObject(with: line) as? [String: Any] else {
            fail(text("起動の応答を確認できませんでした。")); return
        }
        if message["status"] as? String == "ready", let port = message["port"] as? Int,
           (smokeTest ? (1...65535).contains(port) : port == 5173) {
            ready = true; startupTimeout?.cancel()
            if smokeTest {
                print("LAUNCHER_READY http://127.0.0.1:\(port)/")
                print("LAUNCHER_WINDOW_COUNT \(NSApp.windows.count)")
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { NSApp.terminate(nil) }
            } else {
                openBrowser()
            }
        } else if message["code"] as? String == "PORT_IN_USE" {
            fail(text("5173番ポートは使用中です。npm run dev など、起動中の開発サーバーを終了してから、もう一度開いてください。ほかのプロセスは停止していません。"))
        } else { fail(text("ローカルサーバーを起動できませんでした。")) }
    }

    @objc private func openBrowser() {
        guard ready, !quitting else { return }
        if !NSWorkspace.shared.open(address) { fail(text("ブラウザを開けませんでした。http://127.0.0.1:5173/ をブラウザで開いてください。")) }
    }

    private func fail(_ message: String) {
        guard !failed else { return }
        failed = true; startupTimeout?.cancel()
        if smokeTest { fputs("LAUNCHER_FAILED: \(message)\n", stderr); NSApp.terminate(nil); return }
        let alert = NSAlert()
        alert.messageText = "Typing Fishing"
        alert.informativeText = message
        alert.alertStyle = .warning
        alert.addButton(withTitle: text("閉じる"))
        alert.runModal()
        NSApp.terminate(nil)
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !smokeTest { openBrowser() }
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }

    func applicationWillTerminate(_ notification: Notification) {
        quitting = true
        startupTimeout?.cancel()
        outputPipe?.fileHandleForReading.readabilityHandler = nil
        try? inputPipe?.fileHandleForWriting.close()
        if let server, server.isRunning { server.terminate(); server.waitUntilExit() }
    }
}

let application = NSApplication.shared
let delegate = LauncherDelegate()
application.setActivationPolicy(delegate.smokeTest ? .accessory : .regular)
application.delegate = delegate
application.run()
exit(delegate.failed ? 1 : 0)
