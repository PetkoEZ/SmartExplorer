import Foundation

/// Údaje, ktoré appka zapíše do spoločného úložiska (App Group). Widget sám nič nesťahuje.
struct Udaje: Codable, Equatable {
    struct Vylet: Codable, Equatable { let mesto: String; let odlet: Double; let trasa: String; let cas: String }
    struct Tip: Codable, Equatable { let mesto: String; let cena: Int; let osob: Int; let termin: String; let odlet: Double }
    let verzia: Int
    let vylet: Vylet?
    let tip: Tip?
    let ceny: Double
    var jazyk: String? = nil

    static let skupina = "group.sk.lacneletenky.app"
    static let kluc = "widget"
    static func nacitaj() -> Udaje? { UserDefaults(suiteName: skupina)?.string(forKey: kluc).flatMap(rozbal) }
    static func rozbal(_ s: String) -> Udaje? {
        guard let u = try? JSONDecoder().decode(Udaje.self, from: Data(s.utf8)), u.verzia == 1 else { return nil }
        return u
    }
    static let ukazka = Udaje(verzia: 1, vylet: Vylet(mesto: "Dublin", odlet: Date().timeIntervalSince1970 + 12 * 86400, trasa: "VIE → DUB", cas: "06:20"),
                              tip: Tip(mesto: "Rím", cena: 29, osob: 1, termin: "pi – ne, 12. – 14. 3.", odlet: Date().timeIntervalSince1970 + 40 * 86400), ceny: Date().timeIntervalSince1970)

    /// Výlet sa ukazuje do odletu, tip najviac 3 dni od poslednej kontroly cien.
    func platnyVylet(_ d: Date) -> Vylet? { vylet.flatMap { $0.odlet > d.timeIntervalSince1970 ? $0 : nil } }
    func platnyTip(_ d: Date) -> Tip? { tip.flatMap { $0.odlet > d.timeIntervalSince1970 && d.timeIntervalSince1970 - ceny < 3 * 86400 ? $0 : nil } }
}

/// Jazyk zvolený v appke; kým ju nikto neotvoril, slovenčina.
let angl = Udaje.nacitaj()?.jazyk == "en"
func txt(_ sk: String, _ en: String, _ e: Bool = angl) -> String { e ? en : sk }

func odpocet(_ odlet: Double, _ d: Date, _ k: Calendar = .current, e: Bool = angl) -> String {
    let n = k.dateComponents([.day], from: k.startOfDay(for: d), to: k.startOfDay(for: Date(timeIntervalSince1970: odlet))).day ?? 0
    if e { return n < 1 ? "today" : n == 1 ? "tomorrow" : "in \(n) days" }
    switch n { case ..<1: return "dnes"; case 1: return "zajtra"; case 2...4: return "o \(n) dni"; default: return "o \(n) dní" }
}
