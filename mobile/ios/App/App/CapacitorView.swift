import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        BibleCometViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class BibleCometViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        // An iPhone has no Back button: a swipe from the left edge goes back, as in every other app.
        webView?.allowsBackForwardNavigationGestures = true
        bridge?.registerPluginInstance(BarsPlugin())
        bridge?.registerPluginInstance(AppIconPlugin())
    }
}
