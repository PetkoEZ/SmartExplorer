import SwiftUI
import WidgetKit

struct Zaznam: TimelineEntry { let date: Date; let u: Udaje? }

struct Zdroj: TimelineProvider {
    func placeholder(in context: Context) -> Zaznam { Zaznam(date: Date(), u: .ukazka) }
    func getSnapshot(in context: Context, completion: @escaping (Zaznam) -> Void) { completion(Zaznam(date: Date(), u: context.isPreview ? .ukazka : Udaje.nacitaj())) }
    /// Odpočet sa mení o polnoci a po odlete; nové údaje pošle appka pri otvorení.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Zaznam>) -> Void) {
        let teraz = Date(), k = Calendar.current, u = Udaje.nacitaj()
        var casy = [teraz] + (1...7).compactMap { k.date(byAdding: .day, value: $0, to: k.startOfDay(for: teraz)) }
        if let u { casy += [u.vylet?.odlet, u.tip?.odlet, u.ceny + 3 * 86400].compactMap { $0 }.map { Date(timeIntervalSince1970: $0 + 1) }.filter { $0 > teraz && $0 < casy[7] } }
        completion(Timeline(entries: casy.sorted().map { Zaznam(date: $0, u: u) }, policy: .atEnd))
    }
}

struct Obsah: View {
    @Environment(\.widgetFamily) var velkost
    let z: Zaznam
    var body: some View { Pohlad(u: z.u, d: z.date, siroky: velkost == .systemMedium).containerBackground(.background, for: .widget) }
}

@main
struct WidgetLetenky: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "letenky", provider: Zdroj()) { Obsah(z: $0) }
            .configurationDisplayName("Lovec úletov").description("Odpočet do výletu a najlacnejšie letenky.").supportedFamilies([.systemSmall, .systemMedium])
    }
}
