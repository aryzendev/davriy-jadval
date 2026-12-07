import { Exportable } from '../ExportBar';
import { useMemo, useState } from 'react';
import { fmt } from '../../lib/format';
import { KB, bcsGap, brillouin, nfeBands1D, tbPathAndDos } from '../../lib/solid';
import { SEMICONDUCTORS } from '../../data/semiconductors';
import type { ChartId } from '../../data/solidTopics';
import { C1, C2, C3, C4, C5, DhklChart, FoldingChart, KpChart, Note, PackingChart, PhononChart, Plot, Recip2DChart, Src, XrdChart, type Series } from './Charts1';
import { Range, Seg } from './Scenes1';

const grid = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/* 8. Holatlar zichligi */
export function DosChart() {
  const [mode, setMode] = useState<'dim' | 'qw'>('dim');
  const us = grid(0.0, 30, 600).slice(1);
  const series: Series[] =
    mode === 'dim'
      ? [
          { pts: us.map((u) => ({ x: u, y: Math.sqrt(u) })), name: '3D: g ∝ √E', color: C1 },
          { pts: us.map((u) => ({ x: u, y: 2 })), name: '2D: g = const', color: C2 },
          { pts: us.map((u) => ({ x: u, y: Math.min(6, 4 / Math.sqrt(u)) })), name: '1D: g ∝ 1/√E', color: C3 },
        ]
      : [
          { pts: us.map((u) => ({ x: u, y: Math.sqrt(u) })), name: 'Hajmiy material (3D)', color: C1, dash: true },
          { pts: us.map((u) => ({ x: u, y: Math.floor(Math.sqrt(u)) })), name: 'Kvant o‘ra (2D pog‘onalar)', color: C3 },
        ];
  return (
    <div>
      <Seg<'dim' | 'qw'>
        opts={[
          ['dim', 'O‘lchamlilik bo‘yicha'],
          ['qw', 'Kvant o‘ra va hajmiy material'],
        ]}
        v={mode}
        set={setMode}
      />
      <Plot series={series} xLabel={mode === 'qw' ? 'E / E₁' : 'E (nisbiy)'} yLabel="g(E) (nisbiy)" xDomain={[0, 30]} yDomain={[0, 6]} xFmt={(v) => fmt(v, 0)} tip />
      <Note>
        {mode === 'dim'
          ? 'Erkin (parabolik) elektron gazi; masshtablar sifatiy taqqoslash uchun tanlangan. 1D da E → 0 da g cheksiz (Van Xov singulyarligi), grafikda kesilgan.'
          : 'Cheksiz chuqur kvant o‘ra (kenglik L), E₁ = ħ²π²/(2m*L²). Birlik hajmga hisoblangan pog‘onali g(E) har bir E = n²E₁ da hajmiy √E egri chizig‘iga tegadi — bu aniq natija.'}
      </Note>
    </div>
  );
}

/* 9. Fermi–Dirak */
export function FdChart() {
  const [T, setT] = useState(300);
  const xs = grid(-0.3, 0.3, 240);
  const f = (E: number, t: number) => (t <= 0 ? (E < 0 ? 1 : E > 0 ? 0 : 0.5) : 1 / (1 + Math.exp(E / (KB * t))));
  const temps: Array<[number, string]> = [
    [0, C5],
    [77, C2],
    [1000, C3],
  ];
  return (
    <div>
      <Plot
        series={[
          ...temps.map(([t, c]) => ({ pts: xs.map((x) => ({ x, y: f(x, t) })), name: `T = ${t} K`, color: c, width: 1.4, dash: true })),
          { pts: xs.map((x) => ({ x, y: f(x, T) })), name: `T = ${T} K (tanlangan)`, color: C1, width: 2.6 },
          { pts: xs.map((x) => ({ x, y: T > 0 ? (f(x, T) * (1 - f(x, T))) / (KB * T) / (1 / (4 * KB * T)) : 0 })), name: '−∂f/∂E (normallangan)', color: C4, width: 1.4 },
        ]}
        xLabel="E − μ, eV"
        yLabel="f(E)"
        xDomain={[-0.3, 0.3]}
        yDomain={[0, 1.05]}
        tip
      />
      <Range label="Harorat T, K" v={T} set={setT} min={1} max={1500} step={1} text={`${T} K · kT = ${fmt(KB * T * 1000, 1)} meV`} />
      <Note>
        f(μ) = 1/2 har qanday haroratda. −∂f/∂E (yashil) maksimumi 1 ga normallangan; uning yarim kengligi ≈ 3,5kT — faqat shu sohadagi elektronlar issiqlik va transport jarayonlarida qatnashadi.
      </Note>
    </div>
  );
}

/* 10. Boze–Eynshteyn, Fermi–Dirak va Maksvell–Boltsman taqqoslash */
export function BeChart() {
  const xs = grid(0.05, 5, 200);
  return (
    <div>
      <Plot
        series={[
          { pts: xs.map((x) => ({ x, y: 1 / Math.expm1(x) })), name: 'Boze–Eynshteyn 1/(eˣ − 1)', color: C2 },
          { pts: xs.map((x) => ({ x, y: Math.exp(-x) })), name: 'Maksvell–Boltsman e⁻ˣ', color: 'rgb(var(--muted))', dash: true },
          { pts: xs.map((x) => ({ x, y: 1 / (Math.exp(x) + 1) })), name: 'Fermi–Dirak 1/(eˣ + 1)', color: C1 },
        ]}
        xLabel="x = (E − μ)/kT"
        yLabel="o‘rtacha to‘ldirish soni"
        xDomain={[0, 5]}
        yDomain={[0, 3]}
        tip
      />
      <Note>x ≫ 1 da uchala taqsimot bir-biriga yaqinlashadi (klassik chegara). x → 0 da bozonlar soni cheksiz o‘sadi — Boze kondensatsiyasi va kuchli stimullangan nurlanish (lazer) shu xossaga asoslanadi.</Note>
    </div>
  );
}
/* 11–12. Drude va Zommerfeld: metallar ma’lumotlari */
const QE = 1.602176634e-19;
const ME = 9.1093837e-31;
const EPS0 = 8.8541878128e-12;
const HBAR = 1.054571817e-34;
/** n — 10²² sm⁻³ (valent elektronlar), τ — 10⁻¹⁴ s (273 K). */
const METALS: Array<{ s: string; n: number; tau: number; rho: number }> = [
  { s: 'K', n: 1.4, tau: 4.1, rho: 6.1 },
  { s: 'Na', n: 2.65, tau: 3.2, rho: 4.2 },
  { s: 'Cu', n: 8.47, tau: 2.7, rho: 1.56 },
  { s: 'Ag', n: 5.86, tau: 4.0, rho: 1.51 },
  { s: 'Au', n: 5.9, tau: 3.0, rho: 2.04 },
  { s: 'Al', n: 18.1, tau: 0.8, rho: 2.45 },
];
const MET_SRC = 'Ashcroft & Mermin, «Solid State Physics» (1976), 1.1, 1.2 va 1.3-jadvallar (n, ρ va τ — 273 K).';

export function DrudeChart() {
  const xs = grid(-2, 2, 200).map((e) => 10 ** e);
  return (
    <div>
      <Plot
        series={[
          { pts: xs.map((x) => ({ x, y: 1 / (1 + x * x) })), name: 'Re σ(ω)/σ₀', color: C1 },
          { pts: xs.map((x) => ({ x, y: x / (1 + x * x) })), name: 'Im σ(ω)/σ₀', color: C3 },
        ]}
        xLabel="ωτ"
        yLabel="σ / σ₀"
        xLog
        xDomain={[0.01, 100]}
        xTicks={[0.01, 0.1, 1, 10, 100]}
        xFmt={(v) => (v >= 1 ? fmt(v, 0) : fmt(v, v >= 0.1 ? 1 : 2))}
        yDomain={[0, 1.05]}
        tip
      />
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Metall</th>
            <th>n, 10²² sm⁻³</th>
            <th>τ, 10⁻¹⁴ s</th>
            <th>σ₀ = ne²τ/m, 10⁷ S/m</th>
            <th>1/ρ (tajriba), 10⁷ S/m</th>
            <th>ħω_p, eV</th>
          </tr>
        </thead>
        <tbody>
          {METALS.map((m) => {
            const n = m.n * 1e28;
            const s0 = (n * QE * QE * m.tau * 1e-14) / ME;
            const wp = Math.sqrt((n * QE * QE) / (EPS0 * ME));
            return (
              <tr key={m.s} className="border-t border-line/40 font-mono">
                <td className="py-1 font-sans">{m.s}</td>
                <td>{fmt(m.n, 2)}</td>
                <td>{fmt(m.tau, 1)}</td>
                <td>{fmt(s0 / 1e7, 2)}</td>
                <td>{fmt(10 / m.rho, 2)}</td>
                <td>{fmt((HBAR * wp) / QE, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Note>
        Jadvalda τ tajribadagi ρ dan Drude formulasi orqali aniqlangan (Ashcroft–Mermin), shuning uchun σ₀ va 1/ρ mos kelishi — mustaqil tasdiq emas, balki o‘zaro izchillik tekshiruvi. ħω_p —
        erkin elektron plazma chastotasi (hisoblangan); real metallarda bog‘langan elektronlar uni siljitadi (masalan, Cu, Au rangini belgilaydi).
      </Note>
      <Src>{MET_SRC}</Src>
    </div>
  );
}

const efOf = (n22: number) => 3.81 * Math.pow(3 * Math.PI * Math.PI * n22 * 1e-2, 2 / 3); // n — 10²² sm⁻³ → Å⁻³: ×10⁻²

export function SommerfeldChart() {
  const xs = grid(0.5, 20, 200);
  return (
    <div>
      <Plot
        series={[
          { pts: xs.map((x) => ({ x, y: efOf(x) })), name: 'E_F = ħ²(3π²n)^{2/3}/2m', color: C1 },
          { pts: METALS.map((m) => ({ x: m.n, y: efOf(m.n) })), name: 'Metallar (hisoblangan)', color: C3, dots: true },
        ]}
        xLabel="n, 10²² sm⁻³"
        yLabel="E_F, eV"
        xDomain={[0, 20]}
        yDomain={[0, 13]}
        xFmt={(v) => fmt(v, 0)}
        yFmt={(v) => fmt(v, 1)}
      />
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Metall</th>
            <th>E_F, eV</th>
            <th>T_F, 10⁴ K</th>
            <th>v_F, 10⁶ m/s</th>
            <th>k_F, Å⁻¹</th>
          </tr>
        </thead>
        <tbody>
          {METALS.map((m) => {
            const kF = Math.cbrt(3 * Math.PI * Math.PI * m.n * 1e-2);
            const EF = efOf(m.n);
            return (
              <tr key={m.s} className="border-t border-line/40 font-mono">
                <td className="py-1 font-sans">{m.s}</td>
                <td>{fmt(EF, 2)}</td>
                <td>{fmt(EF / KB / 1e4, 2)}</td>
                <td>{fmt((HBAR * kF * 1e10) / ME / 1e6, 2)}</td>
                <td>{fmt(kF, 2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Note>Barcha kattaliklar erkin elektron modeli bo‘yicha hisoblangan (m* = m₀), tajriba qiymatlari emas. Ishqoriy metallar uchun model juda yaxshi, o‘tish metallari uchun — qo‘pol.</Note>
      <Src>{MET_SRC}</Src>
    </div>
  );
}
/* 13. Erkin elektronga yaqin model (1D) */
export function NfeChart() {
  const [U, setU] = useState(0.6);
  const rows = useMemo(() => nfeBands1D(U, 3), [U]);
  const cols = [C1, C2, C3, C4];
  const series: Series[] = [];
  for (let b = 0; b < 4; b++) series.push({ pts: rows.map((r) => ({ x: r.k, y: r['f' + b] })), name: 'Erkin elektron', color: 'rgb(var(--muted))', dash: true, width: 1.2, legend: b === 0 });
  for (let b = 0; b < 4; b++) series.push({ pts: rows.map((r) => ({ x: r.k, y: r['b' + b] })), name: `${b + 1}-zona`, color: cols[b] });
  const edge = rows[rows.length - 1];
  const gap1 = edge.b1 - edge.b0;
  return (
    <div>
      <Plot series={series} xLabel="k, π/a" yLabel="E, eV" xDomain={[-1, 1]} yDomain={[0, 16]} h={300} xTicks={[-1, -0.5, 0, 0.5, 1]} />
      <Range label="Potensial Furye komponentasi U, eV" v={U} set={setU} min={0} max={2} step={0.05} text={fmt(U, 2)} />
      <p className="font-mono text-xs">k = π/a dagi 1-tirqish: {fmt(gap1, 3)} eV (birinchi tartibli nazariya: 2|U| = {fmt(2 * U, 2)} eV)</p>
      <Note>V(x) = 2U·cos(2πx/a), a = 3 Å (model). Markaziy tenglama 9 ta tekis to‘lqin bazisida aniq diagonallangan; kichik U da tirqish 2|U| ga yaqin, kattaroq U da yuqori tartibli tuzatmalar paydo bo‘ladi.</Note>
    </div>
  );
}

/* 14. Kuchli bog‘lanish: zona va holatlar zichligi */
export function TbChart() {
  const [tp, setTp] = useState(0);
  const { path, dos } = useMemo(() => tbPathAndDos(1, tp), [tp]);
  const lab = ['Γ', 'X', 'M', 'Γ'];
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[3fr_2fr]">
        <Plot
          series={[{ pts: path.map((p) => ({ x: p.s, y: p.E })), name: 'E(k)', color: C1 }]}
          xLabel="k yo‘li"
          yLabel="E / t"
          xDomain={[0, 3]}
          xTicks={[0, 1, 2, 3]}
          xFmt={(v) => lab[Math.round(v)] ?? ''}
          refX={[{ v: 1 }, { v: 2 }]}
          legend={false}
          yDomain={[-6, 6]}
        />
        <Plot series={[{ pts: dos.map((d) => ({ x: d.E, y: d.g })), name: 'g(E)', color: C2 }]} xLabel="E / t" yLabel="g(E)" legend={false} xFmt={(v) => fmt(v, 0)} tip />
      </div>
      <Range label="Ikkinchi qo‘shni t′/t" v={tp} set={setTp} min={-0.4} max={0.4} step={0.02} text={fmt(tp, 2)} />
      <Note>
        Kvadrat panjara, bitta orbital. Holatlar zichligi Brillyuen zonasi bo‘yicha 300×300 to‘rda son hisoblangan (gistogramma). t′ = 0 da E = 0 da logarifmik Van Xov singulyarligi (M nuqtadagi
        egar nuqta) ko‘rinadi; t′ ≠ 0 uni siljitadi.
      </Note>
    </div>
  );
}

/* 15. Blox funksiyasi */
export function BlochChart() {
  const [k, setK] = useState(0.25);
  const xs = grid(0, 6, 600);
  const u = (x: number) => (1 + 0.5 * Math.cos(2 * Math.PI * x)) / 1.5;
  return (
    <div>
      <Plot
        series={[
          { pts: xs.map((x) => ({ x, y: u(x) * Math.cos(Math.PI * k * x) })), name: 'Re ψ_k', color: C1 },
          { pts: xs.map((x) => ({ x, y: u(x) * Math.sin(Math.PI * k * x) })), name: 'Im ψ_k', color: C3 },
          { pts: xs.map((x) => ({ x, y: u(x) })), name: 'u_k(x) = |ψ_k|', color: C2, dash: true },
        ]}
        xLabel="x / a"
        yLabel="ψ (nisbiy)"
        xDomain={[0, 6]}
        yDomain={[-1.05, 1.05]}
        xTicks={[0, 1, 2, 3, 4, 5, 6]}
        xFmt={(v) => fmt(v, 0)}
        tip
      />
      <Range label="k, π/a" v={k} set={setK} min={-1} max={1} step={0.01} text={fmt(k, 2)} />
      <Note>ψ_k(x + a) = e^{'{'}ika{'}'}ψ_k(x): |ψ|² har bir yacheykada bir xil, faza esa ka ga o‘zgaradi. u(x) sxematik tanlangan.</Note>
    </div>
  );
}
/* 16. Samarali massa */
export function MassChart() {
  const xs = grid(-1, 1, 200);
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot
          series={[
            { pts: xs.map((x) => ({ x, y: -2 * Math.cos(Math.PI * x) })), name: 'E = −2t·cos ka', color: C1 },
            { pts: xs.map((x) => ({ x, y: -2 + (Math.PI * x) ** 2 })), name: 'Parabola (m* Γ da)', color: C3, dash: true },
          ]}
          xLabel="k, π/a"
          yLabel="E / t"
          xDomain={[-1, 1]}
          yDomain={[-2.2, 2.5]}
          tip
        />
        <Plot
          series={[{ pts: xs.map((x) => ({ x, y: Math.max(-5, Math.min(5, 1 / Math.cos(Math.PI * x))) })), name: 'm*(k) / m*(0)', color: C2 }]}
          xLabel="k, π/a"
          yLabel="m*(k)/m*(0)"
          xDomain={[-1, 1]}
          yDomain={[-5, 5]}
          refY={[{ v: 0 }]}
          tip
        />
      </div>
      <Note>1D kuchli bog‘lanish modeli: m* = ħ²/(d²E/dk²) = ħ²/(2ta²cos ka). k = ±π/2a da (burilish nuqtasi) m* → ∞, zona tepasida manfiy (kovak tushunchasi). Grafikda ±5 da kesilgan.</Note>
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Material</th>
            <th>m*ₑ/m₀</th>
            <th>m*ₕ/m₀</th>
            <th>Harorat</th>
          </tr>
        </thead>
        <tbody>
          {SEMICONDUCTORS.map((m) => (
            <tr key={m.id} className="border-t border-line/40 font-mono">
              <td className="py-1 font-sans">{m.formula}</td>
              <td>{m.v.me == null ? '—' : fmt(m.v.me, 3) + (m.approx.includes('me') ? ' *' : '')}</td>
              <td>{m.v.mh == null ? '—' : fmt(m.v.mh, 2) + (m.approx.includes('mh') ? ' *' : '')}</td>
              <td className="font-sans">{m.temp}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note>Holatlar zichligi samarali massalari (vodiylar soni va anizotropiya hisobga olingan). «—» — Ma’lumot mavjud emas; «*» — Taxminiy qiymat. Manbalar «Yarimo‘tkazgichlar» bo‘limida.</Note>
    </div>
  );
}

/* 17. O‘ta o‘tkazuvchanlik */
const SC: Array<{ s: string; tc: number; hc: string; note: string }> = [
  { s: 'Al', tc: 1.175, hc: '10,5', note: 'I tur' },
  { s: 'In', tc: 3.41, hc: '28,2', note: 'I tur' },
  { s: 'Sn', tc: 3.72, hc: '30,5', note: 'I tur' },
  { s: 'Hg', tc: 4.15, hc: '41,2', note: 'I tur' },
  { s: 'Pb', tc: 7.19, hc: '80,3', note: 'I tur, kuchli bog‘lanish' },
  { s: 'Nb', tc: 9.25, hc: '—', note: 'II tur' },
  { s: 'Nb₃Sn', tc: 18.3, hc: '—', note: 'II tur, magnit g‘altaklar' },
  { s: 'MgB₂', tc: 39, hc: '—', note: 'II tur, ikki tirqishli' },
  { s: 'YBa₂Cu₃O₇', tc: 92, hc: '—', note: 'II tur, kuprat, BCS emas' },
];

export function ScChart() {
  const ts = grid(0, 1.2, 240);
  return (
    <div>
      <Plot
        series={[
          { pts: ts.map((t) => ({ x: t, y: bcsGap(t) })), name: 'Δ(T)/Δ(0) (BCS)', color: C1 },
          { pts: ts.map((t) => ({ x: t, y: Math.max(0, 1 - t * t) })), name: 'Hc(T)/Hc(0) ≈ 1 − (T/Tc)²', color: C3 },
        ]}
        xLabel="T / Tc"
        yLabel="nisbiy qiymat"
        xDomain={[0, 1.2]}
        yDomain={[0, 1.05]}
        refX={[{ v: 1, label: 'Tc' }]}
        tip
      />
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Material</th>
            <th>Tc, K</th>
            <th>μ₀Hc(0), mT</th>
            <th>Izoh</th>
          </tr>
        </thead>
        <tbody>
          {SC.map((m) => (
            <tr key={m.s} className="border-t border-line/40">
              <td className="py-1">{m.s}</td>
              <td className="font-mono">{fmt(m.tc, m.tc < 10 ? 2 : 0)}</td>
              <td className="font-mono">{m.hc}</td>
              <td>{m.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note>
        Δ(T) — BCS tenglamasining keng tarqalgan interpolyatsiyasi (aniq yechimdan farqi bir necha %). Hc(T) — empirik parabolik qonun. II tur materiallar uchun bitta Hc o‘rniga Hc1 va Hc2
        ishlatiladi — «—». Δ(0) = 1,764·kTc faqat kuchsiz bog‘lanishli BCS o‘ta o‘tkazgichlar uchun.
      </Note>
      <Src>Kittel, 8-nashr, 10-bob jadvallari; MgB₂ — Nagamatsu va boshq., Nature 410, 63 (2001); YBCO — Wu va boshq., PRL 58, 908 (1987).</Src>
    </div>
  );
}
/* 18. Magnit hodisalar */
const MAG: Array<{ s: string; T: number; kind: string }> = [
  { s: 'Fe', T: 1043, kind: 'Ferromagnit, T_C' },
  { s: 'Co', T: 1388, kind: 'Ferromagnit, T_C' },
  { s: 'Ni', T: 627, kind: 'Ferromagnit, T_C' },
  { s: 'Gd', T: 292, kind: 'Ferromagnit, T_C' },
  { s: 'CrO₂', T: 386, kind: 'Ferromagnit, T_C' },
  { s: 'MnO', T: 116, kind: 'Antiferromagnit, T_N' },
  { s: 'FeO', T: 198, kind: 'Antiferromagnit, T_N' },
  { s: 'NiO', T: 525, kind: 'Antiferromagnit, T_N' },
  { s: 'Cr', T: 308, kind: 'Antiferromagnit, T_N' },
];

export function MagnetChart() {
  const xs = grid(0, 6, 240);
  const Ts = grid(0, 600, 120);
  const cw = (T: number, th: number) => (T > th ? T - th : NaN);
  return (
    <div className="space-y-3">
      <Plot
        series={[
          { pts: xs.map((x) => ({ x, y: brillouin(0.5, x) })), name: 'J = 1/2', color: C1 },
          { pts: xs.map((x) => ({ x, y: brillouin(1.5, x) })), name: 'J = 3/2 (Cr³⁺)', color: C3 },
          { pts: xs.map((x) => ({ x, y: brillouin(3.5, x) })), name: 'J = 7/2 (Gd³⁺)', color: C2 },
          { pts: xs.map((x) => ({ x, y: x === 0 ? 0 : 1 / Math.tanh(x) - 1 / x })), name: 'Langevin (J → ∞)', color: 'rgb(var(--muted))', dash: true },
        ]}
        xLabel="x = gμ_B·J·B / kT"
        yLabel="M / Mₛ"
        xDomain={[0, 6]}
        yDomain={[0, 1.05]}
        tip
      />
      <Plot
        series={[
          { pts: Ts.map((T) => ({ x: T, y: cw(T, 200) })), name: 'Ferromagnit (θ = +200 K)', color: C5 },
          { pts: Ts.map((T) => ({ x: T, y: T })), name: 'Paramagnit (θ = 0)', color: C1 },
          { pts: Ts.map((T) => ({ x: T, y: T + 150 })), name: 'Antiferromagnit (θ = −150 K)', color: C4 },
        ]}
        xLabel="T, K"
        yLabel="C / χ, K"
        xDomain={[0, 600]}
        yDomain={[0, 750]}
        xFmt={(v) => fmt(v, 0)}
        yFmt={(v) => fmt(v, 0)}
        tip
      />
      <Note>Curie–Weiss qonuni χ = C/(T − θ) faqat tartiblanish haroratidan yuqorida o‘rinli; θ qiymatlari bu yerda sxematik. Antiferromagnitlarda odatda |θ| &gt; T_N.</Note>
      <table className="w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Material</th>
            <th>Harorat, K</th>
            <th>Tur</th>
          </tr>
        </thead>
        <tbody>
          {MAG.map((m) => (
            <tr key={m.s} className="border-t border-line/40">
              <td className="py-1">{m.s}</td>
              <td className="font-mono">{m.T}</td>
              <td>{m.kind}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Src>Kittel, 8-nashr, 11-bob (1 va 2-jadvallar) — tajriba qiymatlari.</Src>
    </div>
  );
}

/* 19. Spin-orbital o‘zaro ta’sir */
const SO: Array<[string, number]> = [
  ['Si', 0.044],
  ['GaP', 0.08],
  ['InP', 0.108],
  ['AlAs', 0.28],
  ['Ge', 0.29],
  ['GaAs', 0.341],
  ['InAs', 0.39],
  ['InSb', 0.81],
];

export function SocChart() {
  const [d, setD] = useState(0.341);
  const W = 420;
  const H = 210;
  const sc = 120 / 0.9;
  const y0 = 105;
  return (
    <div>
      <Exportable name="spin_orbital_ajralish" className="max-w-xl">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-bg2/50">
        <line x1={30} x2={130} y1={y0} y2={y0} stroke="rgb(var(--ink))" strokeWidth={2.5} />
        <text x={80} y={y0 - 8} textAnchor="middle" fontSize={12} fill="rgb(var(--ink))">p (6 holat)</text>
        {[
          [y0 - (d / 3) * sc, 'j = 3/2 (Γ₈: og‘ir va yengil kovaklar)', C1],
          [y0 + ((2 * d) / 3) * sc, 'j = 1/2 (Γ₇: ajralgan zona)', C3],
        ].map(([y, l, c], i) => (
          <g key={i}>
            <line x1={130} x2={190} y1={y0} y2={y as number} stroke="rgb(var(--muted))" strokeDasharray="3 3" />
            <line x1={190} x2={290} y1={y as number} y2={y as number} stroke={c as string} strokeWidth={2.5} />
            <text x={196} y={(y as number) - 6} fontSize={11} fill={c as string}>
              {l as string}
            </text>
          </g>
        ))}
        <line x1={320} x2={320} y1={y0 - (d / 3) * sc} y2={y0 + ((2 * d) / 3) * sc} stroke="rgb(var(--ink))" markerEnd="" />
        <text x={326} y={y0 + (d / 6) * sc + 4} fontSize={12} fill="rgb(var(--ink))" fontFamily="monospace">
          Δso = {fmt(d, 3)} eV
        </text>
      </svg>
      </Exportable>
      <div className="mt-2">
        <Seg<number> opts={SO.map(([s, v]) => [v, s] as [number, string])} v={d} set={setD} />
      </div>
      <Note>Valent zona tepasi (Γ nuqta) sxemasi: og‘irlik markazi saqlanadi (j = 3/2 sathi +Δso/3 ga, j = 1/2 sathi −2Δso/3 ga siljiydi). Δso og‘ir elementlarda (In, Sb) kattaroq — taxminan Z⁴ ga proporsional atom effekti.</Note>
      <Src>III–V: Vurgaftman, Meyer, Ram-Mohan, J. Appl. Phys. 89, 5815 (2001); Si, Ge: O. Madelung, Semiconductors: Data Handbook (2004). Past harorat qiymatlari.</Src>
    </div>
  );
}

/* ---------- Grafik tanlovchi ---------- */
const MAP: Record<ChartId, () => JSX.Element> = {
  packing: PackingChart,
  recip2d: Recip2DChart,
  folding: FoldingChart,
  dhkl: DhklChart,
  xrd: XrdChart,
  phonon: PhononChart,
  kp: KpChart,
  dos: DosChart,
  fd: FdChart,
  be: BeChart,
  drude: DrudeChart,
  sommerfeld: SommerfeldChart,
  nfe: NfeChart,
  tb: TbChart,
  bloch: BlochChart,
  mass: MassChart,
  sc: ScChart,
  magnet: MagnetChart,
  soc: SocChart,
};

export default function ChartView({ id }: { id: ChartId }) {
  const C = MAP[id];
  return <C />;
}
