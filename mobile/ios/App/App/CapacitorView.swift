import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        BibleCometViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class BibleCometViewController: CAPBridgeViewController {
    private let swipe = SwipeBack()

    override func capacitorDidLoad() {
        if let webView { swipe.follow(webView) }
        bridge?.registerPluginInstance(BarsPlugin())
        bridge?.registerPluginInstance(AppIconPlugin())
    }
}
