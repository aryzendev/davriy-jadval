import { useSearchParams } from 'react-router-dom';
import { BasicsTab, ExchangeTab, MaterialsTab, PolarizationTab } from '../components/spin/SpinTabs';

const TABS = [
  { id: 'spin', label: 'Spin va magnit moment' },
  { id: 'materiallar', label: 'Magnit materiallar' },
  { id: 'almashinuv', label: 'Almashinuv va tartib' },
  { id: 'qutblanish', label: 'Spin qutblanishi va SOC' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function SpinPage() {
  const [params, setParams] = useSearchParams();
  const tab: TabId = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'spin') as TabId;
  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Spin va magnit xususiyatlar laboratoriyasi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Elektron spini, magnit moment, almashinuv o‘zaro ta’siri, ferro-, antiferro- va paramagnetizm. Fe, Co, Ni va MnO dagi magnit momentlar 3D strelkalar bilan; jonli Monte Karlo
          simulyatsiyasi.
        </p>
      </header>
      <nav className="flex flex-wrap gap-1.5" aria-label="Bo‘lim tablari">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setParams({ tab: t.id })} className={`btn px-3 py-1.5 text-sm ${tab === t.id ? 'btn-active' : ''}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'spin' && <BasicsTab />}
      {tab === 'materiallar' && <MaterialsTab />}
      {tab === 'almashinuv' && <ExchangeTab />}
      {tab === 'qutblanish' && <PolarizationTab />}
    </div>
  );
}
