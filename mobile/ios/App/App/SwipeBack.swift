import UIKit
import WebKit

/// An iPhone has no Back button: a swipe from the left edge goes back, as in every other app. WebKit's own swipe passes over
/// screens that the app opened by itself, so this one presses the arrow on top of the page (AppBar.tsx) instead.
final class SwipeBack: NSObject, UIGestureRecognizerDelegate {
    private static let arrow = "document.querySelector('.app-bar [data-symbol=\"chevron.backward\"]')"
    private static let canGoBack = "Boolean(\(arrow)) && document.documentElement.style.overflow !== 'hidden' && !('filmBig' in document.documentElement.dataset)"

    private weak var page: WKWebView?
    private let edge = UIScreenEdgePanGestureRecognizer()
    private var leaving: UIView? // a picture of the screen, which follows the finger
    private var under: UIView?
    private var farEnough = false

    func follow(_ webView: WKWebView) {
        page = webView
        edge.edges = .left
        edge.delegate = self
        edge.addTarget(self, action: #selector(moved))
        webView.addGestureRecognizer(edge)
        webView.scrollView.panGestureRecognizer.require(toFail: edge)
    }

    func gestureRecognizer(_ gesture: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool { true }

    @objc private func moved() {
        guard let page else { return }
        let x = max(0, edge.translation(in: page).x)
        switch edge.state {
        case .began: begin(page)
        case .changed: leaving?.transform = CGAffineTransform(translationX: x, y: 0)
        case .ended: end(page, back: x + edge.velocity(in: page).x * 0.2 > page.bounds.width / 2)
        case .cancelled, .failed: end(page, back: false)
        default: break
        }
    }

    private func begin(_ page: WKWebView) {
        farEnough = false
        page.evaluateJavaScript(Self.canGoBack) { [weak self] answer, _ in
            guard let self, answer as? Bool == true, self.leaving == nil else { return }
            // a quick swipe may be over before the page answers
            let moving = self.edge.state == .began || self.edge.state == .changed
            guard moving else { return self.farEnough ? self.goBack(page) : () }
            guard let picture = page.snapshotView(afterScreenUpdates: false) else { return }
            let under = UIView(frame: page.bounds)
            under.backgroundColor = page.underPageBackgroundColor
            picture.layer.shadowOpacity = 0.35
            picture.layer.shadowRadius = 12
            page.addSubview(under)
            page.addSubview(picture)
            (self.under, self.leaving) = (under, picture)
        }
    }

    private func goBack(_ page: WKWebView) { page.evaluateJavaScript("\(Self.arrow)?.click()", completionHandler: nil) }

    private func end(_ page: WKWebView, back: Bool) {
        farEnough = back
        guard let picture = leaving, let under else { return }
        (leaving, self.under) = (nil, nil)
        if back { goBack(page) }
        UIView.animate(withDuration: 0.25, delay: 0, options: .curveEaseOut) {
            picture.transform = back ? CGAffineTransform(translationX: page.bounds.width + 20, y: 0) : .identity
        } completion: { _ in
            picture.removeFromSuperview()
            UIView.animate(withDuration: back ? 0.18 : 0) { under.alpha = 0 } completion: { _ in under.removeFromSuperview() }
        }
    }
}
