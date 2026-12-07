import { useSearchParams } from 'react-router-dom';
import { SEMI_BY_ID } from '../data/semiconductors';
import { MaterialsTab } from '../components/semi/MaterialsTab';
import { BandsTab } from '../components/semi/BandsTab';
import { DefectsTab } from '../components/semi/DefectsTab';

const TABS = [
  { id: 'baza', label: 'Materiallar bazasi' },
  { id: 'zonalar', label: 'Energetik zonalar' },
  { id: 'nuqsonlar', label: 'Legirlash va nuqsonlar' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function SemiconductorPage() {
  const [params, setParams] = useSearchParams();
  const tab: TabId = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'baza') as TabId;
  const sel = SEMI_BY_ID.has(params.get('m') ?? '') ? params.get('m')! : 'si';
  const go = (next: { tab?: TabId; m?: string }) => setParams({ tab: next.tab ?? tab, m: next.m ?? sel }, { replace: !next.tab });
  const onSel = (m: string) => go({ m });

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Yarimo‘tkazgichlar fizikasi laboratoriyasi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          11 ta materialning manbali parametrlari, energetik zonalar va tashuvchilar statistikasi modeli, kremniydagi aralashma va nuqsonlarning 3D
          laboratoriyasi.
        </p>
      </header>
      <nav className="flex flex-wrap gap-1.5" aria-label="Bo‘lim tablari">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => go({ tab: t.id })} className={`btn px-3 py-1.5 text-sm ${tab === t.id ? 'btn-active' : ''}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'baza' && <MaterialsTab sel={sel} onSel={onSel} />}
      {tab === 'zonalar' && <BandsTab sel={sel} onSel={onSel} />}
      {tab === 'nuqsonlar' && <DefectsTab sel={sel} />}
    </div>
  );
}
