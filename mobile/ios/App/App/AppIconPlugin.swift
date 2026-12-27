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
    private var wanted: String?

    /// Answers with `changed` once iOS has given the app its icon, or why it did not.
    @objc func set(_ call: CAPPluginCall) {
        let theme = call.getString("theme", "")
        guard theme == "burgundy" || Self.others.contains(theme) else { return call.reject("There is no icon for \(theme)") }
        DispatchQueue.main.async {
            self.next?.cancel()
            self.wanted = theme == "burgundy" ? nil : theme // nil is the app's first icon
            self.change(to: self.wanted, after: 1.5, tries: 3, for: call)
        }
    }

    private func change(to name: String?, after wait: Double, tries: Int, for call: CAPPluginCall) {
        let change = DispatchWorkItem { [weak self] in
            guard UIApplication.shared.alternateIconName != name else { return call.resolve(["changed": false]) }
            UIApplication.shared.setAlternateIconName(name) { error in
                DispatchQueue.main.async {
                    guard let error = error as NSError? else { return call.resolve(["changed": true]) }
                    // iOS can be busy with something else for a moment. iOS 26.1 and later sometimes say so (error 35) until the phone
                    // starts again; the theme asks once more each time the app opens.
                    if tries > 1, let self, self.wanted == name { self.change(to: name, after: 2, tries: tries - 1, for: call) }
                    else { call.reject("\(error.domain) \(error.code): \(error.localizedDescription)") }
                }
            }
        }
        next = change
        DispatchQueue.main.asyncAfter(deadline: .now() + wait, execute: change)
    }
}
