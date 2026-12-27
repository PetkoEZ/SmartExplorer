import Capacitor
import EventKit
import EventKitUI
import QuickLook
import Security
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

/// Čo webová časť sama nevie: zobraziť PDF doklad, pridať výlet do kalendára a držať prihlásenie v Kľúčenke.
@objc(TelefonPlugin)
class TelefonPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource, QLPreviewControllerDelegate, EKEventEditViewDelegate {
    let identifier = "TelefonPlugin"
    let jsName = "Telefon"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ukaz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "kalendar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "klucUloz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "klucDaj", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "klucZmaz", returnType: CAPPluginReturnPromise)
    ]
    private var subor: URL?

    /// Doklad sa zapíše do dočasného priečinka a po zatvorení náhľadu zmaže.
    @objc func ukaz(_ call: CAPPluginCall) {
        guard let b = call.getString("data"), let d = Data(base64Encoded: b) else { return call.reject("Neplatný súbor") }
        let meno = ((call.getString("meno") ?? "doklad.pdf") as NSString).lastPathComponent
        let u = FileManager.default.temporaryDirectory.appendingPathComponent(meno.isEmpty || meno == "/" ? "doklad.pdf" : meno)
        do { try d.write(to: u, options: [.atomic, .completeFileProtection]) } catch { return call.reject("Súbor sa nepodarilo pripraviť") }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return call.reject("Bez obrazovky") }
            self.subor = u
            let q = QLPreviewController()
            q.dataSource = self
            q.delegate = self
            vc.present(q, animated: true) { call.resolve() }
        }
    }
    func numberOfPreviewItems(in controller: QLPreviewController) -> Int { subor == nil ? 0 : 1 }
    func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { (subor ?? FileManager.default.temporaryDirectory) as NSURL }
    func previewControllerDidDismiss(_ controller: QLPreviewController) { if let u = subor { try? FileManager.default.removeItem(at: u) }; subor = nil }

    /// Systémové okno novej udalosti. Od iOS 17 nepotrebuje prístup ku kalendáru, uloží ju človek sám.
    @objc func kalendar(_ call: CAPPluginCall) {
        guard let nazov = call.getString("nazov"), let od = call.getDouble("od"), let dd = call.getDouble("do"), dd > od else { return call.reject("Neplatný výlet") }
        let miesto = call.getString("miesto"), poznamka = call.getString("poznamka")
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return call.reject("Bez obrazovky") }
            let sklad = EKEventStore(), e = EKEvent(eventStore: sklad), o = EKEventEditViewController()
            e.title = nazov
            e.startDate = Date(timeIntervalSince1970: od / 1000)
            e.endDate = Date(timeIntervalSince1970: dd / 1000)
            e.location = miesto
            e.notes = poznamka
            o.eventStore = sklad
            o.event = e
            o.editViewDelegate = self
            vc.present(o, animated: true) { call.resolve() }
        }
    }
    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) { controller.dismiss(animated: true) }

    private var kluc: [String: Any] { [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "sk.cistyulet.app", kSecAttrAccount as String: "prihlasenie"] }
    @objc func klucUloz(_ call: CAPPluginCall) {
        guard let h = call.getString("hodnota"), !h.isEmpty, let d = h.data(using: .utf8) else { return call.reject("Prázdna hodnota") }
        SecItemDelete(kluc as CFDictionary)
        var q = kluc
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let s = SecItemAdd(q as CFDictionary, nil)
        s == errSecSuccess ? call.resolve() : call.reject("Kľúčenka: \(s)")
    }
    @objc func klucDaj(_ call: CAPPluginCall) {
        var q = kluc, v: CFTypeRef?
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        let s = SecItemCopyMatching(q as CFDictionary, &v)
        if s == errSecItemNotFound { return call.resolve(["hodnota": ""]) }
        guard s == errSecSuccess, let d = v as? Data, let h = String(data: d, encoding: .utf8) else { return call.reject("Kľúčenka: \(s)") }
        call.resolve(["hodnota": h])
    }
    @objc func klucZmaz(_ call: CAPPluginCall) { SecItemDelete(kluc as CFDictionary); call.resolve() }
}

class HlavnyViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetPlugin())
        bridge?.registerPluginInstance(TelefonPlugin())
        webView?.allowsBackForwardNavigationGestures = true // potiahnutie z okraja = krok späť
    }
}
