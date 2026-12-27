import Capacitor
import WidgetKit

/// Prijme údaje z appky a odovzdá ich widgetu cez spoločné úložisko.
@objc(WidgetPlugin)
class WidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WidgetPlugin"
    let jsName = "Widget"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "uloz", returnType: CAPPluginReturnPromise)]

    @objc func uloz(_ call: CAPPluginCall) {
        guard let j = call.getString("json"), j.utf8.count < 4000, Udaje.rozbal(j) != nil, let d = UserDefaults(suiteName: Udaje.skupina) else { return call.reject("Neplatné údaje pre widget") }
        if d.string(forKey: Udaje.kluc) != j { d.set(j, forKey: Udaje.kluc); WidgetCenter.shared.reloadAllTimelines() }
        call.resolve()
    }
}

class HlavnyViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(WidgetPlugin()) }
}
