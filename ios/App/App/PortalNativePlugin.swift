import Capacitor
import FirebaseCore
import FirebaseMessaging
import UIKit

/// What no official plugin does. Its other half is src/app/portal-native.ts.
@objc(PortalNativePlugin)
class PortalNativePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PortalNativePlugin"
    let jsName = "PortalNative"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "forgetPushToken", returnType: CAPPluginReturnPromise),
    ]

    /// window.print() does nothing in a WebView.
    @objc func print(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let page = self.bridge?.webView else {
                call.reject("No page")
                return
            }
            let info = UIPrintInfo.printInfo()
            info.outputType = .general
            info.jobName = "Backpacker Portal"
            let printer = UIPrintInteractionController.shared
            printer.printInfo = info
            printer.printFormatter = page.viewPrintFormatter()
            printer.present(animated: true) { _, _, _ in call.resolve() }
        }
    }

    /// The push plugin only stops the notifications here. The next member on this
    /// phone needs an address the previous one never had.
    @objc func forgetPushToken(_ call: CAPPluginCall) {
        guard FirebaseApp.app() != nil else {
            call.resolve()
            return
        }
        Messaging.messaging().deleteToken { error in
            if let error {
                call.reject(error.localizedDescription)
            } else {
                call.resolve()
            }
        }
    }
}

class PortalViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(PortalNativePlugin())
    }
}
