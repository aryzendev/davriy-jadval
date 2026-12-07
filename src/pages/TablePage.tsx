import { PeriodicTable } from '../components/table/PeriodicTable';
import { CATEGORIES, DATA_SOURCES, ELEMENTS } from '../data/elements';

export function TablePage() {
  const counts = Object.entries(CATEGORIES).map(([k, c]) => ({
    ...c,
    n: ELEMENTS.filter((e) => e.category === k).length,
  }));
  return (
    <div className="mx-auto max-w-[1500px] space-y-6 px-4 py-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Mendeleyev davriy jadvali</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          118 ta kimyoviy element IUPAC tomonidan tasdiqlangan joylashuvda. Ko‘rinishni almashtirib, elementlarning yarimo‘tkazgichlar
          fizikasi uchun muhim xususiyatlarini taqqoslang.
        </p>
      </header>
      <PeriodicTable />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass p-5">
          <h2 className="h-section mb-3">Turkumlar bo‘yicha elementlar soni</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {counts.map((c) => (
              <li key={c.label} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm" style={{ background: c.color }} />
                <span className="text-muted">{c.label}</span>
                <span className="ml-auto font-mono">{c.n}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Z ≥ 104 elementlarning turkumi va elektron konfiguratsiyasi nazariy bashoratlarga asoslangan — ularning kimyoviy xossalari
            eksperimental jihatdan to‘liq o‘rganilmagan.
          </p>
        </section>
        <section className="glass p-5">
          <h2 className="h-section mb-3">Ma’lumot manbalari</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {DATA_SOURCES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
