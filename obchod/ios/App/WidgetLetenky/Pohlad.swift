import SwiftUI

let cervena = Color(red: 0.835, green: 0.204, blue: 0.110)

struct PohladVylet: View {
    let v: Udaje.Vylet; let d: Date
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Label(txt("Letíme", "Next flight"), systemImage: "airplane.departure").font(.caption.weight(.semibold)).foregroundStyle(cervena)
            Text(v.mesto).font(.headline).lineLimit(1).minimumScaleFactor(0.7)
            Text(odpocet(v.odlet, d)).font(.system(.title, design: .rounded).weight(.bold)).lineLimit(1).minimumScaleFactor(0.6)
            Spacer(minLength: 0)
            Text(txt("\(v.trasa) o \(v.cas)", "\(v.trasa) at \(v.cas)")).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct PohladTip: View {
    let t: Udaje.Tip
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Label(txt("Najlacnejšie", "Cheapest"), systemImage: "tag").font(.caption.weight(.semibold)).foregroundStyle(cervena)
            Text(t.mesto).font(.headline).lineLimit(1).minimumScaleFactor(0.7)
            Text(txt("\(t.cena) €", "€\(t.cena)")).font(.system(.title, design: .rounded).weight(.bold)).lineLimit(1).minimumScaleFactor(0.6)
            Spacer(minLength: 0)
            Text(t.termin).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
            Text(txt("letenky pre \(t.osob)", "flights for \(t.osob)")).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Malý widget ukáže výlet, a ak žiadny nie je, najlacnejšie letenky. Stredný ukáže oboje.
struct Pohlad: View {
    let u: Udaje?; let d: Date; let siroky: Bool
    var body: some View {
        let v = u?.platnyVylet(d), t = u?.platnyTip(d)
        if v == nil && t == nil {
            VStack(spacing: 6) { Image(systemName: "airplane").font(.title2).foregroundStyle(cervena); Text(txt("Otvorte appku a načítame čerstvé ceny", "Open the app to load fresh prices")).font(.caption).multilineTextAlignment(.center) }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            HStack(spacing: 14) {
                if let v { PohladVylet(v: v, d: d) }
                if siroky && v != nil && t != nil { Divider() }
                if let t, siroky || v == nil { PohladTip(t: t) }
            }
        }
    }
}
