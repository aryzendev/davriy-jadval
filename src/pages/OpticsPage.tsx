import { useSearchParams } from 'react-router-dom';
import { ConstantsTab, EdgeTab } from '../components/optics/OptTabs1';
import { IrTab, PlTab } from '../components/optics/OptTabs2';
import { Card } from '../components/spin/SpinTabs';
import { SEMICONDUCTORS } from '../data/semiconductors';
import { BANDS, bandOf } from '../data/optics';
import { HC } from '../lib/optics';
import { fmt, NO_DATA } from '../lib/format';

const TABS = [
  { id: 'konstantalar', label: 'Optik konstantalar' },
  { id: 'tirqish', label: 'Yutilish chegarasi va eksitonlar' },
  { id: 'pl', label: 'Fotolyuminessensiya' },
  { id: 'iq', label: 'IQ fotodetektorlar' },
] as const;
type TabId = (typeof TABS)[number]['id'];

function MaterialsTable() {
  return (
    <Card title="Materiallarning optik parametrlari (300 K)">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1">Material</th>
              <th>Eg, eV</th>
              <th>Tirqish</th>
              <th>λ = hc/Eg, nm</th>
              <th>Soha</th>
              <th>n (shaffoflik sohasi)</th>
            </tr>
          </thead>
          <tbody>
            {SEMICONDUCTORS.map((m) => {
              const eg = m.v.eg;
              return (
                <tr key={m.id} className="border-t border-line/40">
                  <td className="py-1.5">{m.formula}</td>
                  <td className="font-mono">{eg != null ? fmt(eg, 2) + (m.approx.includes('eg') ? ' *' : '') : NO_DATA}</td>
                  <td>{m.gap}</td>
                  <td className="font-mono">{eg != null ? fmt(HC / eg, 0) : NO_DATA}</td>
                  <td>{eg != null ? bandOf(eg).name : NO_DATA}</td>
                  <td className="font-mono">{m.v.nr != null ? fmt(m.v.nr, 2) + (m.approx.includes('nr') ? ' *' : '') : NO_DATA}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        * — Taxminiy qiymat. Manbalar va izohlar «Yarimo‘tkazgichlar» bo‘limidagi materiallar bazasida. Spektral sohalar:{' '}
        {BANDS.map((b) => `${b.name} (${b.range})`).join(', ')}.
      </p>
    </Card>
  );
}

export function OpticsPage() {
  const [params, setParams] = useSearchParams();
  const tab: TabId = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'konstantalar') as TabId;
  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Optik xususiyatlar laboratoriyasi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Dielektrik funksiya, sindirish va so‘nish koeffitsiyentlari, qaytarish, o‘tkazish va yutilish, optik o‘tkazuvchanlik, optik tirqish, eksitonlar, fotolyuminessensiya va IQ
          fotodetektor materiallari. IQ, ko‘rinadigan va UB sohalari grafiklarda ajratilgan.
        </p>
      </header>
      <nav className="flex flex-wrap gap-1.5" aria-label="Bo‘lim tablari">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setParams({ tab: t.id })} className={`btn px-3 py-1.5 text-sm ${tab === t.id ? 'btn-active' : ''}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'konstantalar' && <ConstantsTab />}
      {tab === 'tirqish' && (
        <>
          <EdgeTab />
          <MaterialsTable />
        </>
      )}
      {tab === 'pl' && <PlTab />}
      {tab === 'iq' && <IrTab />}
    </div>
  );
}
