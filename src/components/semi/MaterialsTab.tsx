import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PROPS, SEMICONDUCTORS, type PropKey, type SemiMaterial } from '../../data/semiconductors';
import { fmt, NO_DATA } from '../../lib/format';

export function ApproxBadge() {
  return (
    <span className="ml-1.5 rounded-full border border-violet/50 bg-violet/10 px-1.5 py-px font-sans text-[10px] text-violet" title="Adabiyotda tarqoqlik katta yoki qiymat namunaga bog‘liq">
      Taxminiy qiymat
    </span>
  );
}

export function MaterialChips({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SEMICONDUCTORS.map((m) => (
        <button key={m.id} onClick={() => onSel(m.id)} className={`btn px-2.5 py-1.5 text-xs ${m.id === sel ? 'btn-active' : ''}`} title={m.name}>
          {m.formula}
        </button>
      ))}
    </div>
  );
}

function valueText(m: SemiMaterial, k: PropKey) {
  const d = PROPS.find((p) => p.key === k)!;
  const v = m.v[k];
  if (v === null) return null;
  return `${fmt(v, d.digits)}${d.unit ? ' ' + d.unit : ''}`;
}

function MaterialCard({ m }: { m: SemiMaterial }) {
  return (
    <section className="glass p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="h-section">
          {m.name} <span className="font-mono text-accent">{m.formula}</span>
        </h2>
        {m.crystalId && (
          <Link to={`/kristall?s=${m.crystalId}`} className="btn px-2.5 py-1 text-xs">
            Kristall panjarasini 3D ko‘rish →
          </Link>
        )}
      </div>
      <dl className="mt-3">
        <div className="kv-row">
          <dt className="text-muted">Kristall tuzilishi</dt>
          <dd className="text-right">{m.structure}</dd>
        </div>
        <div className="kv-row">
          <dt className="text-muted">Panjara doimiysi</dt>
          <dd className="text-right font-mono">{m.lattice}</dd>
        </div>
        <div className="kv-row">
          <dt className="text-muted">Energetik o‘tish turi</dt>
          <dd className="text-right">
            <b className={m.gap === 'to‘g‘ri' ? 'text-accent' : 'text-violet'}>{m.gap}</b>
            <div className="text-xs text-muted">O‘tkazuvchanlik zonasi minimumi: {m.cbMin}</div>
          </dd>
        </div>
        {PROPS.map((d) => {
          const t = valueText(m, d.key);
          return (
            <div key={d.key} className="kv-row" title={d.hint}>
              <dt className="text-muted">{d.label}</dt>
              <dd className="text-right font-mono">
                {t ?? <span className="font-sans text-xs text-muted">{NO_DATA}</span>}
                {t && m.approx.includes(d.key) && <ApproxBadge />}
              </dd>
            </div>
          );
        })}
        <div className="kv-row">
          <dt className="text-muted">Valent zona shipi (orbital tabiati)</dt>
          <dd className="text-right text-xs">{m.vbChar}</dd>
        </div>
        <div className="kv-row">
          <dt className="text-muted">O‘tkazuvchanlik zonasi tubi</dt>
          <dd className="text-right text-xs">{m.cbChar}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">
        <b>Harorat:</b> {m.temp}. <b>Manba:</b> {m.source}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {m.notes.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </section>
  );
}

function CompareChart({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  const [key, setKey] = useState<PropKey>('eg');
  const d = PROPS.find((p) => p.key === key)!;
  const rows = SEMICONDUCTORS.filter((m) => m.v[key] !== null).map((m) => ({ id: m.id, name: m.formula, v: m.v[key] as number, approx: m.approx.includes(key) }));
  const missing = SEMICONDUCTORS.filter((m) => m.v[key] === null).map((m) => m.formula);
  const logScale = key === 'mun' || key === 'mup' || key === 'kappa';
  return (
    <section className="glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="h-section">Materiallarni taqqoslash</h2>
        <select value={key} onChange={(e) => setKey(e.target.value as PropKey)} className="rounded-lg border border-line/70 bg-bg2 px-2 py-1.5 text-sm" aria-label="Taqqoslanadigan kattalik">
          {PROPS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-1 text-xs text-muted">
        {d.hint} {logScale && 'O‘q logarifmik masshtabda.'} Och rangli ustunlar — taxminiy qiymatlar. Ustunni bosib materialni tanlang.
      </p>
      <div className="mt-3 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / 0.5)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} interval={0} angle={-30} textAnchor="end" height={56} />
            <YAxis
              scale={logScale ? 'log' : 'auto'}
              domain={logScale ? ['auto', 'auto'] : [0, 'auto']}
              allowDataOverflow={false}
              tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }}
              tickFormatter={(v: number) => fmt(v)}
              label={{ value: d.unit || 'nisbiy birlik', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'rgb(var(--muted))' }}
            />
            <Tooltip
              formatter={(v: number, _n, item) => [`${fmt(v, d.digits)} ${d.unit}${item.payload.approx ? ' (taxminiy)' : ''}`, d.label]}
              contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', borderRadius: 8, fontSize: 12 }}
            />
            <Bar dataKey="v" radius={[4, 4, 0, 0]} onClick={(x: { id?: string }) => x.id && onSel(x.id)} cursor="pointer">
              {rows.map((r) => (
                <Cell key={r.id} fill={r.id === sel ? 'rgb(var(--violet))' : 'rgb(var(--accent))'} fillOpacity={r.approx ? 0.45 : 0.9} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {missing.length > 0 && <p className="text-xs text-muted">Ma’lumot mavjud emas: {missing.join(', ')}.</p>}
    </section>
  );
}

const SHORT: Record<PropKey, string> = { eg: 'Eg', chi: 'χ', eps: 'ε', me: 'm*ₑ/m₀', mh: 'm*ₕ/m₀', mun: 'μₙ', mup: 'μₚ', kappa: 'κ', nr: 'n', ebr: 'E_kr' };

function CompareTable({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  return (
    <section className="glass p-5">
      <h2 className="h-section mb-1">Umumiy jadval (300 K)</h2>
      <p className="mb-3 text-xs text-muted">«—» — ma’lumot mavjud emas, «≈» — taxminiy qiymat. Qatorni bosib materialni tanlang.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="text-muted">
            <tr>
              <th className="py-1.5 pr-3 font-medium">Material</th>
              <th className="py-1.5 pr-3 font-medium">O‘tish</th>
              {PROPS.map((p) => (
                <th key={p.key} className="py-1.5 pr-3 font-medium" title={p.label}>
                  {SHORT[p.key]}
                  {p.unit && <div className="font-normal opacity-70">{p.unit}</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono">
            {SEMICONDUCTORS.map((m) => (
              <tr key={m.id} onClick={() => onSel(m.id)} className={`cursor-pointer border-t border-line/30 hover:bg-accent/5 ${m.id === sel ? 'bg-accent/10' : ''}`}>
                <td className="py-1.5 pr-3 font-sans font-semibold">{m.formula}</td>
                <td className="py-1.5 pr-3 font-sans">{m.gap}</td>
                {PROPS.map((p) => {
                  const v = m.v[p.key];
                  return (
                    <td key={p.key} className="py-1.5 pr-3">
                      {v === null ? '—' : (m.approx.includes(p.key) ? '≈ ' : '') + fmt(v, p.digits)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function MaterialsTab({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  const m = SEMICONDUCTORS.find((x) => x.id === sel) ?? SEMICONDUCTORS[0];
  return (
    <div className="space-y-5">
      <MaterialChips sel={m.id} onSel={onSel} />
      <div className="grid gap-5 lg:grid-cols-2">
        <MaterialCard m={m} />
        <CompareChart sel={m.id} onSel={onSel} />
      </div>
      <CompareTable sel={m.id} onSel={onSel} />
    </div>
  );
}
