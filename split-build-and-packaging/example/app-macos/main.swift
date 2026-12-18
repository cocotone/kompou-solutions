// macOS 版。Apple の SDK を使うため、macOS の runner でビルドする必要がある例。
import AppKit

if CommandLine.arguments.contains("--version") {
    print("Signboard 1.0.0 (AppKit \(NSAppKitVersion.current.rawValue))")
    exit(0)
}
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 360, height: 160), styleMask: [.titled, .closable], backing: .buffered, defer: false)
window.title = "Signboard"
window.contentView = NSTextField(labelWithString: "Built on macOS, packaged elsewhere.")
window.center()
window.makeKeyAndOrderFront(nil)
app.activate(ignoringOtherApps: true)
app.run()
