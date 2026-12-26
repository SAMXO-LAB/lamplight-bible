import Capacitor
import UIKit

/// Apple's own bars over the pages, made of Liquid Glass, on iOS 26 and newer. The pages have bars of the
/// same kind, which stay in place unseen: src/lib/app/glass.ts tells what is on them, and a tap here is
/// passed on to the button there. Older phones keep the pages' own bars.
@objc(BarsPlugin)
class BarsPlugin: CAPPlugin, CAPBridgedPlugin, UITabBarDelegate {
    let identifier = "BarsPlugin"
    let jsName = "Bars"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise)]

    private struct Key: Equatable {
        let id: String
        let symbol: String
        let label: String

        init?(_ value: Any?) {
            guard let value = value as? JSObject, let id = value["id"] as? String,
                  let symbol = value["symbol"] as? String, let label = value["label"] as? String else { return nil }
            (self.id, self.symbol, self.label) = (id, symbol, label)
        }

        static func list(_ value: Any?) -> [Key] { (value as? JSArray ?? []).compactMap { Key($0) } }
    }

    private let top = UINavigationBar()
    private let tabs = UITabBar()
    private let turn = UIToolbar()
    private var placed = false
    private var topKeys: [Key] = []
    private var tabKeys: [Key] = []
    private var turnKeys: [Key] = []

    /// { dark, tint, title, back?, tools[], top: bool, tabs[], tab, turn[] }. A bar without anything on it is hidden.
    @objc func show(_ call: CAPPluginCall) {
        guard #available(iOS 26, *) else { return call.unavailable("Needs iOS 26") }
        DispatchQueue.main.async {
            guard let view = self.bridge?.viewController?.view else { return call.reject("There is no page") }
            self.place(over: view)
            let tint = call.getString("tint").flatMap { UIColor.capacitor.color(fromHex: $0) }
            for bar in [self.top, self.tabs, self.turn] {
                bar.overrideUserInterfaceStyle = call.getBool("dark", true) ? .dark : .light
            }
            self.top.tintColor = .label
            self.turn.tintColor = .label
            self.tabs.tintColor = tint
            self.showTop(title: call.getString("title") ?? "", back: Key(call.getObject("back")), tools: Key.list(call.getArray("tools")))
            self.showTabs(Key.list(call.getArray("tabs")), at: call.getInt("tab") ?? -1)
            self.showTurn(Key.list(call.getArray("turn")))
            self.set(self.top, seen: call.getBool("top", false))
            self.set(self.tabs, seen: !self.tabKeys.isEmpty)
            self.set(self.turn, seen: !self.turnKeys.isEmpty)
            call.resolve()
        }
    }

    private func place(over view: UIView) {
        if placed { return }
        placed = true
        tabs.delegate = self
        top.items = [UINavigationItem()]
        for bar in [top, tabs, turn] {
            bar.translatesAutoresizingMaskIntoConstraints = false
            bar.alpha = 0
            view.addSubview(bar)
            NSLayoutConstraint.activate([
                bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                bar.trailingAnchor.constraint(equalTo: view.trailingAnchor)
            ])
        }
        NSLayoutConstraint.activate([
            top.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            tabs.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            turn.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        ])
    }

    private func set(_ bar: UIView, seen: Bool) {
        bar.isUserInteractionEnabled = seen
        guard (bar.alpha == 1) != seen else { return }
        UIView.animate(withDuration: 0.22, delay: 0, options: .beginFromCurrentState) { bar.alpha = seen ? 1 : 0 }
    }

    private func button(_ key: Key) -> UIBarButtonItem {
        let image = key.symbol.isEmpty ? nil : UIImage(systemName: key.symbol)
        let item = UIBarButtonItem(primaryAction: UIAction(title: image == nil ? key.label : "", image: image) { [weak self] _ in self?.press(key.id) })
        item.accessibilityLabel = key.label
        return item
    }

    private func press(_ id: String) { notifyListeners("press", data: ["id": id]) }

    private func showTop(title: String, back: Key?, tools: [Key]) {
        guard let item = top.items?.first else { return }
        if item.title != title { item.title = title }
        let keys = (back.map { [$0] } ?? []) + tools
        guard keys != topKeys else { return }
        topKeys = keys
        item.leftBarButtonItem = back.map { button($0) }
        item.rightBarButtonItems = tools.reversed().map { button($0) }
    }

    private func showTabs(_ keys: [Key], at selected: Int) {
        // the last tabs stay on the bar while it fades away
        if !keys.isEmpty && keys != tabKeys || tabs.items == nil {
            tabs.items = keys.enumerated().map { n, key in
                UITabBarItem(title: key.label, image: UIImage(systemName: key.symbol), selectedImage: UIImage(systemName: key.symbol + ".fill"))
                    .numbered(n)
            }
        }
        tabKeys = keys
        let item = tabs.items.flatMap { $0.indices.contains(selected) ? $0[selected] : nil }
        if !keys.isEmpty && tabs.selectedItem !== item { tabs.selectedItem = item }
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        if tabKeys.indices.contains(item.tag) { press(tabKeys[item.tag].id) }
    }

    private func showTurn(_ keys: [Key]) {
        guard keys != turnKeys else { return }
        turnKeys = keys
        if keys.isEmpty { return }
        // the name stays in the middle at the Bible's first and last chapter, which have one arrow
        let gap = [UIBarButtonItem.fixedSpace(48)]
        let first = keys.first?.symbol == "chevron.left" ? [] : [gap]
        let last = keys.last?.symbol == "chevron.right" ? [] : [gap]
        turn.items = Array((first + keys.map { [button($0)] } + last).joined(separator: [UIBarButtonItem.flexibleSpace()]))
    }
}

private extension UITabBarItem {
    func numbered(_ tag: Int) -> UITabBarItem {
        self.tag = tag
        return self
    }
}
