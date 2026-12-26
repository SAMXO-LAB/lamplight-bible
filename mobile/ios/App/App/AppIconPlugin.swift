import Capacitor
import UIKit

/// Gives the app the icon of the chosen theme (src/lib/app/icon.ts). iOS tells the person each time, so it waits a moment
/// for the case that they are still trying themes.
@objc(AppIconPlugin)
class AppIconPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AppIconPlugin"
    let jsName = "AppIcon"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]

    private static let others = ["midnight", "space", "christmas", "heavenly", "parchment", "olive", "ocean", "rosewater", "minimal", "vintage", "celestial"]
    private var next: DispatchWorkItem?

    @objc func set(_ call: CAPPluginCall) {
        let theme = call.getString("theme", "")
        call.resolve()
        guard theme == "burgundy" || Self.others.contains(theme) else { return }
        let name = theme == "burgundy" ? nil : theme // nil is the app's first icon
        DispatchQueue.main.async {
            self.next?.cancel()
            let change = DispatchWorkItem {
                guard UIApplication.shared.alternateIconName != name else { return }
                UIApplication.shared.setAlternateIconName(name) { error in
                    if let error { CAPLog.print("The icon of \(theme):", error.localizedDescription) }
                }
            }
            self.next = change
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: change)
        }
    }
}
