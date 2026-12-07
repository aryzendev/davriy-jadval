import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Exportable } from '../components/ExportBar';
import { Card } from '../components/spin/SpinTabs';
import { DftImport } from '../components/tools/DftImport';
import { CRYSTALS } from '../data/crystals';
import { BY_SYMBOL, byZ, CATEGORIES, DATA_SOURCES, ELEMENTS } from '../data/elements';
import { MAG_MATERIALS, POL_SRC } from '../data/magnets';
import { BANDS, bandOf, EXC_SRC, EXCITONS, IR_DETECTORS, IR_SRC } from '../data/optics';
import { PROPS, SEMI_BY_ID, SEMICONDUCTORS, type PropKey } from '../data/semiconductors';
import { TOPICS } from '../data/solidTopics';
import { CONSTANTS_TABLE } from '../lib/calc';
import { prettyConfig, shells, SHELL_NAMES, unpairedTotal, valenceElectrons } from '../lib/electron';
import { downloadCSV, downloadJSON } from '../lib/exporter';
import { fmt, NO_DATA } from '../lib/format';
import { egAt } from '../lib/semiconductor';
import { clearFavorites, clearHistory, toggleFavorite, useFavorites, useHistory } from '../state/research';

const TABS = [
  { id: 'materiallar', label: 'Materiallarni taqqoslash' },
  { id: 'tirqish', label: 'Energetik tirqishlar' },
  { id: 'kristall', label: 'Kristall tuzilmalar' },
  { id: 'konfiguratsiya', label: 'Elektron konfiguratsiyalar' },
  { id: 'import', label: 'QE / VASP import' },
  { id: 'malumotlar', label: 'Ma’lumotlarni yuklab olish' },
  { id: 'shaxsiy', label: 'Sevimlilar va tarix' },
  { id: 'manbalar', label: 'Ilmiy manbalar' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const AX = { fontSize: 11, fill: 'rgb(var(--muted))' };
const PAL = ['#22d3ee', '#b197fc', '#ffa94d', '#69db7c'];

/** Ko‘p tanlov: chiplar ko‘rinishida, max tagacha. */
function Picker<T extends string>({ items, sel, set, max, label }: { items: Array<{ id: T; label: string }>; sel: T[]; set: (v: T[]) => void; max: number; label: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted">
        {label} (eng ko‘pi {max} ta; tanlangan: {sel.length})
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const on = sel.includes(it.id);
          const dis = !on && sel.length >= max;
          return (
            <button
              key={it.id}
              type="button"
              disabled={dis}
              aria-pressed={on}
              onClick={() => set(on ? sel.filter((x) => x !== it.id) : [...sel, it.id])}
              className={`rounded-full border px-2.5 py-1 text-xs transition ${on ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent)/0.15)] font-semibold text-[rgb(var(--accent))]' : 'border-line hover:bg-bg2'} ${dis ? 'opacity-40' : ''}`}
            >
              {it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Table({ head, rows }: { head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            {head.map((h, i) => (
              <th key={i} className="px-2 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/40 align-top">
              {r.map((c, j) => (
                <td key={j} className={`px-2 py-1.5 ${j ? 'font-mono' : 'text-muted'}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ExportBtns = ({ name, rows, json }: { name: string; rows: () => Array<Record<string, unknown>>; json?: () => unknown }) => (
  <div className="mt-3 flex flex-wrap gap-2">
    <button className="btn px-3 py-1.5 text-sm" onClick={() => downloadCSV(rows(), `${name}.csv`)}>
      CSV
    </button>
    <button className="btn px-3 py-1.5 text-sm" onClick={() => downloadJSON(json ? json() : rows(), `${name}.json`)}>
      JSON
    </button>
  </div>
);

/* ───────────── Materiallarni taqqoslash ───────────── */
function MaterialsCompare() {
  const [sel, setSel] = useState<string[]>(['si', 'gaas', 'gan']);
  const [prop, setProp] = useState<PropKey>('eg');
  const mats = sel.map((id) => SEMI_BY_ID.get(id)!).filter(Boolean);
  const pd = PROPS.find((p) => p.key === prop)!;
  const rows = () => PROPS.map((p) => ({ xossa: p.label, birlik: p.unit, ...Object.fromEntries(mats.map((m) => [m.formula, m.v[p.key] ?? ''])) }));
  const data = mats.map((m) => ({ name: m.formula, v: m.v[prop], approx: m.approx.includes(prop) })).filter((d) => d.v !== null);
  return (
    <div className="space-y-4">
      <Card title="Yarimo‘tkazgichlarni tanlang">
        <Picker items={SEMICONDUCTORS.map((m) => ({ id: m.id, label: m.formula }))} sel={sel} set={setSel} max={4} label="Materiallar" />
      </Card>
      {mats.length > 0 && (
        <>
          <Card title="Xossalar jadvali (xona harorati)">
            <Table
              head={['Xossa', ...mats.map((m) => m.formula)]}
              rows={[
                ['Tuzilma', ...mats.map((m) => <span className="font-sans">{m.structure}</span>)],
                ['Tirqish turi', ...mats.map((m) => <span className="font-sans">{m.gap}</span>)],
                ...PROPS.map((p) => [
                  `${p.label}${p.unit ? `, ${p.unit}` : ''}`,
                  ...mats.map((m) => {
                    const v = m.v[p.key];
                    if (v === null) return <span className="font-sans text-xs text-muted">{NO_DATA}</span>;
                    return (
                      <span>
                        {fmt(v, p.digits)}
                        {m.approx.includes(p.key) && <span className="ml-1 font-sans text-[10px] text-amber-500" title="Taxminiy qiymat">taxminiy</span>}
                      </span>
                    );
                  }),
                ]),
              ]}
            />
            <ExportBtns name="materiallar_taqqoslash" rows={rows} json={() => mats.map(({ id, name, formula, structure, gap, v, approx, temp, source }) => ({ id, name, formula, structure, gap, v, approx, temp, source }))} />
            <div className="mt-3 space-y-0.5 text-[11px] italic text-muted">
              {mats.map((m) => (
                <p key={m.id}>
                  {m.formula}: {m.source} ({m.temp})
                </p>
              ))}
            </div>
          </Card>
          <Card title="Grafik taqqoslash">
            <label className="mb-2 block text-sm">
              <span className="mb-1 block text-xs text-muted">Xossa</span>
              <select value={prop} onChange={(e) => setProp(e.target.value as PropKey)} className="rounded-lg border border-line bg-bg2 px-2 py-1.5">
                {PROPS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            {data.length ? (
              <Exportable name={`taqqoslash_${prop}`} csv={() => data.map((d) => ({ material: d.name, [`${pd.label}${pd.unit ? `, ${pd.unit}` : ''}`]: d.v, taxminiy: d.approx ? 'ha' : '' }))}>
                <div style={{ height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={data} margin={{ top: 16, right: 16, left: 4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / 0.5)" />
                      <XAxis dataKey="name" tick={AX} />
                      <YAxis tick={AX} tickFormatter={(v: number) => fmt(v)} label={{ value: pd.unit || 'birliksiz', angle: -90, position: 'insideLeft', style: AX }} />
                      <Tooltip formatter={(v: number) => fmt(v, pd.digits)} contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', fontSize: 12 }} />
                      <Bar dataKey="v" name={pd.label} isAnimationActive={false}>
                        {data.map((d, i) => (
                          <Cell key={d.name} fill={PAL[i % 4]} fillOpacity={d.approx ? 0.45 : 0.9} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Exportable>
            ) : (
              <p className="text-sm text-muted">Tanlangan materiallar uchun bu xossa bo‘yicha {NO_DATA.toLowerCase()}.</p>
            )}
            <p className="mt-1 text-xs text-muted">Och rangli ustunlar — taxminiy qiymat. {pd.hint}</p>
          </Card>
        </>
      )}
    </div>
  );
}

/* ───────────── Energetik tirqishlar ───────────── */
function GapCompare() {
  const [mode, setMode] = useState<'jadval' | 'varshni'>('jadval');
  const [T, setT] = useState(300);
  const data = useMemo(
    () =>
      SEMICONDUCTORS.filter((m) => m.v.eg !== null)
        .map((m) => {
          const r = mode === 'varshni' ? egAt(m, T) : { eg: m.v.eg!, model: false };
          return { name: m.formula, eg: Math.round(r.eg * 1000) / 1000, varshni: r.model, gap: m.gap, approx: m.approx.includes('eg') };
        })
        .sort((a, b) => a.eg - b.eg),
    [mode, T],
  );
  return (
    <Card title="Energetik tirqishlarni taqqoslash">
      <div className="mb-3 flex flex-wrap items-end gap-4 text-sm">
        <label>
          <span className="mb-1 block text-xs text-muted">Qiymat</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as 'jadval' | 'varshni')} className="rounded-lg border border-line bg-bg2 px-2 py-1.5">
            <option value="jadval">Jadval qiymati (300 K, tajriba)</option>
            <option value="varshni">Varshni modeli, T bo‘yicha</option>
          </select>
        </label>
        {mode === 'varshni' && (
          <label>
            <span className="mb-1 block text-xs text-muted">T = {T} K</span>
            <input type="range" min={0} max={800} step={10} value={T} onChange={(e) => setT(Number(e.target.value))} />
          </label>
        )}
      </div>
      <Exportable name={`tirqishlar_${mode}${mode === 'varshni' ? `_${T}K` : ''}`} csv={() => data.map((d) => ({ material: d.name, 'Eg, eV': d.eg, 'tirqish turi': d.gap, 'Varshni modeli': d.varshni ? 'ha' : 'yo‘q', taxminiy: d.approx ? 'ha' : '' }))}>
        <div style={{ height: Math.max(300, data.length * 24) }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ top: 16, right: 40, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / 0.5)" />
              <XAxis type="number" tick={AX} tickFormatter={(v: number) => fmt(v)} domain={[0, 'auto']} label={{ value: 'Eg, eV', position: 'insideBottomRight', offset: -4, style: AX }} />
              <YAxis type="category" dataKey="name" tick={AX} width={90} />
              <Tooltip formatter={(v: number) => `${fmt(v, 3)} eV`} contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', fontSize: 12 }} />
              <Bar dataKey="eg" name="Eg" isAnimationActive={false}>
                <LabelList dataKey="eg" position="right" fontSize={10} fill="rgb(var(--muted))" formatter={(v: number) => fmt(v)} />
                {data.map((d) => (
                  <Cell key={d.name} fill={bandOf(d.eg).fill} fillOpacity={d.approx || (mode === 'varshni' && !d.varshni) ? 0.45 : 0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Exportable>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        {BANDS.map((b) => (
          <span key={b.id} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm" style={{ background: b.fill }} /> {b.name} ({b.range}) — Eg sohasidagi foton
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        Rang — Eg energiyali fotonning spektral sohasi. Och rangli ustunlar: taxminiy qiymat{mode === 'varshni' ? ' yoki Varshni parametrlari mavjud bo‘lmagani uchun 300 K qiymati saqlangan' : ''}. Varshni modeli: E_g(T) = E_g(0) − αT²/(T + β) —
        empirik yaqinlashuv.
      </p>
    </Card>
  );
}

/* ───────────── Kristall tuzilmalar ───────────── */
function CrystalCompare() {
  const [sel, setSel] = useState<string[]>(['si', 'gaas', 'gan'].filter((id) => CRYSTALS.some((c) => c.id === id)));
  const cs = sel.map((id) => CRYSTALS.find((c) => c.id === id)!).filter(Boolean);
  const rowsFn = () =>
    cs.map((c) => ({ nomi: c.name, formula: c.formula, tizim: c.system, Brave: c.bravais, 'fazoviy guruh': `${c.spaceGroup} (№ ${c.spaceGroupNo})`, 'a, Å': c.a, 'c, Å': c.c ?? '', 'bazisdagi atomlar': c.basis.length, harorat: c.temp, manba: c.source }));
  return (
    <div className="space-y-4">
      <Card title="Kristall tuzilmalarni tanlang">
        <Picker items={CRYSTALS.map((c) => ({ id: c.id, label: c.name }))} sel={sel} set={setSel} max={4} label="Tuzilmalar" />
      </Card>
      {cs.length > 0 && (
        <Card title="Kristallografik parametrlar">
          <Table
            head={['Parametr', ...cs.map((c) => <Link to={`/kristall?s=${c.id}`} className="text-[rgb(var(--accent))] hover:underline">{c.name}</Link>)]}
            rows={[
              ['Formula', ...cs.map((c) => c.formula)],
              ['Kristall tizimi', ...cs.map((c) => <span className="font-sans">{c.system}</span>)],
              ['Brave panjarasi', ...cs.map((c) => <span className="font-sans">{c.bravais}</span>)],
              ['Fazoviy guruh', ...cs.map((c) => `${c.spaceGroup} (№ ${c.spaceGroupNo})`)],
              ['a, Å', ...cs.map((c) => fmt(c.a, 4))],
              ['c, Å', ...cs.map((c) => (c.c !== undefined ? fmt(c.c, 4) : '—'))],
              ['c/a', ...cs.map((c) => (c.c !== undefined && !c.twoD ? fmt(c.c / c.a, 3) : '—'))],
              ['Bazisdagi atomlar (shartli yacheyka)', ...cs.map((c) => c.basis.length)],
              ['Elementlar', ...cs.map((c) => Array.from(new Set(c.basis.map((b) => b.el))).join(', '))],
              ['Harorat', ...cs.map((c) => c.temp)],
            ]}
          />
          <ExportBtns name="kristallar_taqqoslash" rows={rowsFn} json={() => cs.map(({ id, name, formula, system, bravais, spaceGroup, spaceGroupNo, a, c, basis, temp, source }) => ({ id, name, formula, system, bravais, spaceGroup, spaceGroupNo, a, c, basis, temp, source }))} />
          <div className="mt-3 space-y-0.5 text-[11px] italic text-muted">
            {cs.map((c) => (
              <p key={c.id}>
                {c.name}: {c.source}
              </p>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ───────────── Elektron konfiguratsiyalar ───────────── */
function ConfigCompare() {
  const [txt, setTxt] = useState('Si, Ge, Ga, As, Fe');
  const syms = txt.split(/[\s,;]+/).filter(Boolean);
  const els = syms.map((s) => BY_SYMBOL.get(s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()) ?? (Number(s) ? byZ(Number(s)) : undefined));
  const bad = syms.filter((_, i) => !els[i]);
  const list = els.filter((e, i, a): e is NonNullable<typeof e> => !!e && a.findIndex((x) => x?.z === e.z) === i).slice(0, 8);
  const maxSh = Math.max(1, ...list.map((e) => shells(e.config).length));
  const rows = () => list.map((e) => ({ Z: e.z, belgi: e.symbol, nomi: e.name, konfiguratsiya: e.config, qobiqlar: shells(e.config).join('-'), 'valent elektronlar': valenceElectrons(e), 'juftlashmagan elektronlar': unpairedTotal(e.config), blok: e.block }));
  return (
    <Card title="Elektron konfiguratsiyalarni taqqoslash">
      <label className="block text-sm">
        <span className="mb-1 block text-xs text-muted">Element belgilari yoki Z (vergul bilan, eng ko‘pi 8 ta)</span>
        <input value={txt} onChange={(e) => setTxt(e.target.value)} className="w-full rounded-lg border border-line bg-bg2 px-2 py-2 font-mono" />
      </label>
      {bad.length > 0 && <p className="mt-1 text-xs text-red-400">Topilmadi: {bad.join(', ')}</p>}
      {list.length > 0 && (
        <>
          <div className="mt-3">
            <Table
              head={['Element', 'Asosiy holat konfiguratsiyasi', ...SHELL_NAMES.slice(0, maxSh), 'Valent e⁻', 'Juftlashmagan e⁻', 'Blok']}
              rows={list.map((e) => {
                const sh = shells(e.config);
                return [
                  <Link to={`/element/${e.z}`} className="font-sans text-[rgb(var(--accent))] hover:underline">
                    {e.z} {e.symbol} — {e.name}
                  </Link>,
                  prettyConfig(e.config),
                  ...Array.from({ length: maxSh }, (_, i) => sh[i] ?? ''),
                  valenceElectrons(e),
                  unpairedTotal(e.config),
                  e.block,
                ];
              })}
            />
          </div>
          <div className="mt-3 space-y-1.5">
            {list.map((e) => {
              const sh = shells(e.config);
              return (
                <div key={e.z} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-mono">{e.symbol}</span>
                  <div className="flex h-4 flex-1 overflow-hidden rounded bg-bg2">
                    {sh.map((n, i) => (
                      <div key={i} title={`${SHELL_NAMES[i]}: ${n}`} style={{ width: `${(n / 118) * 100}%`, background: PAL[i % 4], opacity: 0.4 + 0.6 * ((i + 1) / sh.length) }} />
                    ))}
                  </div>
                  <span className="w-16 text-right text-muted">{e.z} e⁻</span>
                </div>
              );
            })}
          </div>
          <ExportBtns name="konfiguratsiyalar" rows={rows} />
          <p className="mt-2 text-xs text-muted">
            Konfiguratsiyalar — erkin atomning asosiy holati (NIST ASD). Juftlashmagan elektronlar Xund qoidasi bo‘yicha hisoblangan. Z ≥ 104 uchun konfiguratsiya nazariy bashorat.
          </p>
        </>
      )}
    </Card>
  );
}

/* ───────────── Ma’lumotlar to‘plamlari ───────────── */
const DATASETS: Array<{ id: string; title: string; desc: string; rows: () => Array<Record<string, unknown>>; json?: () => unknown }> = [
  {
    id: 'elementlar',
    title: 'Kimyoviy elementlar (118)',
    desc: 'Atom massasi, konfiguratsiya, elektromanfiylik, ionlanish energiyasi, radiuslar, zichlik, erish/qaynash haroratlari, kristall va magnit tartib.',
    rows: () =>
      ELEMENTS.map((e) => ({
        Z: e.z,
        belgi: e.symbol,
        nomi: e.name,
        'atom massasi': e.mass,
        kategoriya: CATEGORIES[e.category].label,
        konfiguratsiya: e.config,
        'elektromanfiylik (Poling)': e.en ?? '',
        'IE1, eV': e.ie1 ?? '',
        'elektronga moyillik, eV': e.ea ?? '',
        'atom radiusi, pm': e.radius ?? '',
        'kovalent radius, pm': e.covalent ?? '',
        'zichlik': e.density ?? '',
        'erish, K': e.melt ?? '',
        'qaynash, K': e.boil ?? '',
        holat: e.phase,
        kristall: e.crystal ?? '',
        magnit: e.magnet ?? '',
        davr: e.period,
        guruh: e.group ?? '',
        blok: e.block,
        'nazariy bashorat': e.predicted ? 'ha' : '',
      })),
    json: () => ELEMENTS.map(({ col, row, ...e }) => e),
  },
  {
    id: 'yarimotkazgichlar',
    title: 'Yarimo‘tkazgich materiallari',
    desc: `${SEMICONDUCTORS.length} ta material: Eg, χ, ε, samarali massalar, harakatchanlik, issiqlik o‘tkazuvchanlik, sindirish ko‘rsatkichi, manba.`,
    rows: () => SEMICONDUCTORS.map((m) => ({ id: m.id, nomi: m.name, formula: m.formula, tuzilma: m.structure, 'tirqish turi': m.gap, ...Object.fromEntries(PROPS.map((p) => [`${p.key}${p.unit ? ` (${p.unit})` : ''}`, m.v[p.key] ?? ''])), taxminiy: m.approx.join(' '), harorat: m.temp, manba: m.source })),
    json: () => SEMICONDUCTORS.map(({ notes, ...m }) => m),
  },
  {
    id: 'kristallar',
    title: 'Kristall tuzilmalar',
    desc: `${CRYSTALS.length} ta tuzilma: tizim, Brave panjarasi, fazoviy guruh, panjara doimiylari; JSON faylida bazis atomlarining kasr koordinatalari ham bor.`,
    rows: () => CRYSTALS.map((c) => ({ id: c.id, nomi: c.name, formula: c.formula, tizim: c.system, Brave: c.bravais, 'fazoviy guruh': c.spaceGroup, '№': c.spaceGroupNo, 'a, Å': c.a, 'c, Å': c.c ?? '', 'bazis atomlari': c.basis.length, harorat: c.temp, manba: c.source })),
    json: () => CRYSTALS.map(({ description, prototypeNote, ...c }) => c),
  },
  {
    id: 'magnit_materiallar',
    title: 'Magnit materiallar',
    desc: 'Fe, Co, Ni, MnO, NiO: tartib turi, magnit moment, Kyuri/Neel harorati, oson o‘q.',
    rows: () => MAG_MATERIALS.map((m) => ({ id: m.id, nomi: m.name, tartib: m.order, tuzilma: m.structure, panjara: m.lattice, 'moment, μB': m.moment, 'T_C / T_N, K': m.tOrder, 'oson o‘q': m.easy, manba: m.source })),
  },
  {
    id: 'iq_detektorlar',
    title: 'IQ fotodetektor materiallari',
    desc: 'Spektral diapazonlar va ishchi haroratlar (taxminiy).',
    rows: () => IR_DETECTORS.map((d) => ({ material: d.m, turi: d.kind, 'λ min, μm': d.lo, 'λ max, μm': d.hi, harorat: d.T, izoh: d.note, manba: IR_SRC })),
  },
  {
    id: 'eksitonlar',
    title: 'Eksiton bog‘lanish energiyalari',
    desc: 'Tajriba qiymatlari, meV.',
    rows: () => EXCITONS.map((e) => ({ material: e.m, 'E_b, meV': e.eb, taxminiy: e.approx ? 'ha' : '', izoh: e.note ?? '', manba: EXC_SRC })),
  },
  {
    id: 'doimiylar',
    title: 'Fundamental doimiylar (CODATA 2018)',
    desc: 'Kalkulyatorlarda ishlatiladigan doimiylar.',
    rows: () => CONSTANTS_TABLE.map((c) => ({ belgi: c.sym, nomi: c.name, qiymat: c.v, aniq: c.exact ? 'ha' : '' })),
  },
];

function Datasets() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {DATASETS.map((d) => (
        <Card key={d.id} title={d.title}>
          <p className="text-sm text-muted">{d.desc}</p>
          <ExportBtns name={d.id} rows={d.rows} json={d.json} />
        </Card>
      ))}
      <p className="text-xs text-muted md:col-span-2">CSV fayllar UTF-8 (BOM bilan) kodlangan — Excel’da o‘zbek harflari to‘g‘ri ochiladi. Bo‘sh katak — ma’lumot mavjud emas.</p>
    </div>
  );
}

/* ───────────── Sevimlilar va tarix ───────────── */
const KEY_LABEL: Record<string, string> = { '/atom': 'Atom tuzilishi', '/kristall': 'Kristall', '/yarimotkazgich': 'Yarimo‘tkazgich', '/qattiq-jism': 'Qattiq jism fizikasi' };
function resolveLabel(path: string): { kind: string; name: string } {
  const [p, q = ''] = path.split('?');
  const v = new URLSearchParams(q);
  const el = p.match(/^\/element\/(\d+)$/);
  if (el) {
    const e = byZ(Number(el[1]));
    return { kind: 'Element', name: e ? `${e.z} ${e.symbol} — ${e.name}` : path };
  }
  if (p === '/atom') {
    const e = byZ(Number(v.get('z')));
    return { kind: KEY_LABEL[p], name: e ? `${e.symbol} — ${e.name}` : path };
  }
  // Noma’lum identifikator bo‘lsa, sahifaning o‘zi ko‘rsatadigan standart obyekt nomi olinadi
  if (p === '/kristall') return { kind: KEY_LABEL[p], name: (CRYSTALS.find((c) => c.id === v.get('s')) ?? CRYSTALS.find((c) => c.id === 'si'))?.name ?? path };
  if (p === '/yarimotkazgich') {
    const m = SEMI_BY_ID.get(v.get('m') ?? '') ?? SEMI_BY_ID.get('si');
    return { kind: KEY_LABEL[p], name: m ? `${m.formula} — ${m.name}` : path };
  }
  if (p === '/qattiq-jism') return { kind: KEY_LABEL[p], name: (TOPICS.find((t) => t.id === v.get('t')) ?? TOPICS[0]).title };
  return { kind: 'Sahifa', name: path };
}

function Personal() {
  const fav = useFavorites();
  const hist = useHistory();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={`Sevimli elementlar (${fav.length})`}>
        {fav.length === 0 ? (
          <p className="text-sm text-muted">Hali sevimli element yo‘q. Element sahifasidagi ☆ tugmasini bosing.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2" data-fav-list>
              {fav.map((z) => {
                const e = byZ(z);
                if (!e) return null;
                return (
                  <span key={z} className="flex items-center gap-1 rounded-lg border border-line bg-bg2/60 px-2 py-1 text-sm">
                    <Link to={`/element/${z}`} className="hover:underline">
                      <b>{e.symbol}</b> <span className="text-muted">{e.name}</span>
                    </Link>
                    <button className="ml-1 text-muted hover:text-red-400" title="Sevimlilardan olib tashlash" aria-label={`${e.name} — sevimlilardan olib tashlash`} onClick={() => toggleFavorite(z)}>
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="btn px-3 py-1.5 text-sm"
                onClick={() =>
                  downloadCSV(
                    fav.map((z) => byZ(z)!).filter(Boolean).map((e) => ({ Z: e.z, belgi: e.symbol, nomi: e.name, massa: e.mass, konfiguratsiya: e.config })),
                    'sevimli_elementlar.csv',
                  )
                }
              >
                CSV
              </button>
              <button className="btn px-3 py-1.5 text-sm" onClick={clearFavorites}>
                Ro‘yxatni tozalash
              </button>
            </div>
          </>
        )}
      </Card>
      <Card title={`Ko‘rilgan materiallar tarixi (${hist.length})`}>
        {hist.length === 0 ? (
          <p className="text-sm text-muted">Tarix bo‘sh. Element, kristall, yarimo‘tkazgich yoki mavzu sahifalari ochilganda shu yerda paydo bo‘ladi.</p>
        ) : (
          <>
            <ul className="max-h-[420px] space-y-1 overflow-y-auto pr-1" data-hist-list>
              {hist.map((h) => {
                const r = resolveLabel(h.path);
                return (
                  <li key={h.path} className="flex items-center justify-between gap-2 border-b border-line/40 py-1 text-sm">
                    <Link to={h.path} className="min-w-0 truncate hover:underline">
                      <span className="text-xs text-muted">{r.kind}:</span> {r.name}
                    </Link>
                    <span className="shrink-0 text-xs text-muted">{new Date(h.t).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  </li>
                );
              })}
            </ul>
            <button className="btn mt-3 px-3 py-1.5 text-sm" onClick={clearHistory}>
              Tarixni tozalash
            </button>
          </>
        )}
        <p className="mt-2 text-xs text-muted">Sevimlilar va tarix faqat shu brauzerning xotirasida (localStorage) saqlanadi.</p>
      </Card>
    </div>
  );
}

/* ───────────── Ilmiy manbalar ───────────── */
const TEXTBOOKS = [
  'C. Kittel, «Introduction to Solid State Physics», 8-nashr, Wiley (2005)',
  'N. W. Ashcroft, N. D. Mermin, «Solid State Physics», Saunders (1976)',
  'S. M. Sze, K. K. Ng, «Physics of Semiconductor Devices», 3-nashr, Wiley (2007)',
  'P. Y. Yu, M. Cardona, «Fundamentals of Semiconductors», 4-nashr, Springer (2010)',
  'O. Madelung, «Semiconductors: Data Handbook», 3-nashr, Springer (2004)',
  'A. Rogalski, «Infrared and Terahertz Detectors», 3-nashr, CRC Press (2019)',
  'I. Vurgaftman, J. R. Meyer, L. R. Ram-Mohan, J. Appl. Phys. 89, 5815 (2001) — III–V zonaviy parametrlar',
  'E. Tiesinga va boshq., Rev. Mod. Phys. 93, 025010 (2021) — CODATA 2018',
  'Y. P. Varshni, Physica 34, 149 (1967) — Eg(T) empirik formulasi',
  'P. Giannozzi va boshq., J. Phys.: Condens. Matter 21, 395502 (2009) — Quantum ESPRESSO',
  'G. Kresse, J. Furthmüller, Phys. Rev. B 54, 11169 (1996) — VASP',
];

function References() {
  const fromData = useMemo(() => {
    const all = [
      ...SEMICONDUCTORS.map((m) => m.source),
      ...CRYSTALS.map((c) => c.source),
      ...MAG_MATERIALS.map((m) => m.source),
      ...DATA_SOURCES,
      IR_SRC,
      EXC_SRC,
      POL_SRC,
    ]
      .flatMap((s) => s.split(/;\s+/))
      .map((s) => s.trim().replace(/\.$/, ''))
      .filter((s) => s.length > 6);
    return Array.from(new Set(all)).sort((a, b) => a.localeCompare(b, 'uz'));
  }, []);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Asosiy darsliklar va ma’lumotnomalar">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          {TEXTBOOKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </Card>
      <Card title={`Ma’lumotlar bazasida keltirilgan manbalar (${fromData.length})`}>
        <ol className="list-decimal space-y-1 pl-5 text-sm" data-refs>
          {fromData.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <div className="mt-3">
          <button className="btn px-3 py-1.5 text-sm" onClick={() => downloadJSON({ darsliklar: TEXTBOOKS, malumotlar_manbalari: fromData }, 'ilmiy_manbalar.json')}>
            JSON
          </button>
        </div>
      </Card>
    </div>
  );
}

export function ToolsPage() {
  const [params, setParams] = useSearchParams();
  const tab: TabId = (TABS.find((t) => t.id === params.get('t'))?.id ?? 'materiallar') as TabId;
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <header className="mb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Tadqiqotchi vositalari</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Materiallar, kristall tuzilmalar, energetik tirqishlar va elektron konfiguratsiyalarni taqqoslash; ma’lumotlarni CSV/JSON, grafiklarni PNG/SVG ko‘rinishida saqlash; Quantum
          ESPRESSO va VASP natijalarini o‘qish. Formulalarni LaTeX ko‘rinishida nusxalash — har bir formula yonidagi «LaTeX» tugmasi orqali.
        </p>
      </header>
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === tab}
            onClick={() => setParams({ t: t.id })}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm transition ${t.id === tab ? 'bg-[rgb(var(--accent)/0.15)] font-semibold text-[rgb(var(--accent))]' : 'text-muted hover:bg-bg2 hover:text-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'materiallar' && <MaterialsCompare />}
      {tab === 'tirqish' && <GapCompare />}
      {tab === 'kristall' && <CrystalCompare />}
      {tab === 'konfiguratsiya' && <ConfigCompare />}
      {tab === 'import' && <DftImport />}
      {tab === 'malumotlar' && <Datasets />}
      {tab === 'shaxsiy' && <Personal />}
      {tab === 'manbalar' && <References />}
    </div>
  );
}
