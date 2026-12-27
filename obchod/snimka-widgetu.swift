// Kontrola widgetu na Macu v CI: overí odpočet a vykreslí ukážku do PNG.
import AppKit
import SwiftUI

@main
struct Snimka {
    @MainActor static func main() throws {
        let k = Calendar.current, d = k.date(from: DateComponents(year: 2027, month: 1, day: 10, hour: 12))!, z = d.timeIntervalSince1970
        precondition(odpocet(z + 3600, d) == "dnes" && odpocet(z + 86400, d) == "zajtra" && odpocet(z + 3 * 86400, d) == "o 3 dni" && odpocet(z + 9 * 86400, d) == "o 9 dní")
        precondition(odpocet(z + 3 * 86400, d, e: true) == "in 3 days" && Udaje.rozbal("{\"verzia\":1,\"ceny\":1,\"jazyk\":\"en\"}")?.jazyk == "en")
        let v = Udaje.Vylet(mesto: "Dublin", odlet: z + 9 * 86400, trasa: "VIE → DUB", cas: "06:20"), t = Udaje.Tip(mesto: "Rím", cena: 29, osob: 1, termin: "pi – ne, 12. – 14. 3.", odlet: z + 60 * 86400)
        let u = Udaje(verzia: 1, vylet: v, tip: t, ceny: z), bez = Udaje(verzia: 1, vylet: nil, tip: t, ceny: z)
        precondition(u.platnyVylet(d.addingTimeInterval(10 * 86400)) == nil && u.platnyTip(d.addingTimeInterval(4 * 86400)) == nil && Udaje.rozbal("{}") == nil)
        let ram = { (p: Pohlad, w: CGFloat) in p.padding(16).frame(width: w, height: 158).background(Color.white).clipShape(RoundedRectangle(cornerRadius: 22)) }
        let r = ImageRenderer(content: HStack(spacing: 12) { ram(Pohlad(u: u, d: d, siroky: false), 158); ram(Pohlad(u: bez, d: d, siroky: false), 158); ram(Pohlad(u: u, d: d, siroky: true), 338); ram(Pohlad(u: nil, d: d, siroky: false), 158) }.padding(12).background(Color.gray.opacity(0.35)).environment(\.colorScheme, .light))
        r.scale = 1
        let b = NSBitmapImageRep(cgImage: r.cgImage!); try b.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
    }
}
