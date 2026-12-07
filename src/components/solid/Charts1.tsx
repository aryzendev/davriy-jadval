import { useMemo, useState, type ReactNode } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt } from '../../lib/format';
import { CUBIC_BASIS, debyeC, diatomic, einsteinC, kronigPenney, powderPattern, sf2, type CubicType } from '../../lib/solid';
import { Range, Seg } from './Scenes1';
import { Exportable } from '../ExportBar';

export const C1 = '#22d3ee';
export const C2 = '#b197fc';
export const C3 = '#ffa94d';
export const C4 = '#69db7c';
export const C5 = '#ff6b6b';
const AX = { fontSize: 11, fill: 'rgb(var(--muted))' };

export interface Series {
  pts: Array<{ x: number; y: number }>;
  name: string;
  color: string;
  dash?: boolean;
  width?: number;
  legend?: boolean;
  /** Faqat nuqtalar (chiziqsiz) */
  dots?: boolean;
}

/** Umumiy chiziqli grafik: har bir seriya o‘z nuqtalariga ega. */
export function Plot({
  series,
  xLabel,
  yLabel,
  xDomain,
  yDomain,
  xTicks,
  yTicks,
  xFmt = (v: number) => fmt(v, 2),
  yFmt = (v: number) => fmt(v, 2),
  refX = [],
  refY = [],
  h = 260,
  xLog = false,
  legend = true,
  tip = false,
  yLog = false,
  areas = [],
}: {
  yLog?: boolean;
  /** Soyalangan x oraliqlari (masalan, spektral sohalar). */
  areas?: Array<{ x1: number; x2: number; fill: string; label?: string }>;
  /** Maslahat oynasi faqat barcha seriyalar bir xil x to‘rida bo‘lganda to‘g‘ri ishlaydi. */
  tip?: boolean;
  series: Series[];
  xLabel: string;
  yLabel: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
  xTicks?: number[];
  yTicks?: number[];
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  refX?: Array<{ v: number; label?: string }>;
  refY?: Array<{ v: number; label?: string }>;
  h?: number;
  xLog?: boolean;
  legend?: boolean;
}) {
  return (
    <Exportable
      name={`${yLabel} — ${xLabel}`}
      csv={() => series.flatMap((s) => s.pts.filter((p) => Number.isFinite(p.y)).map((p) => ({ seriya: s.name, [xLabel]: p.x, [yLabel]: p.y })))}
    >
    <div style={{ height: h }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart margin={{ top: 10, right: 16, left: 4, bottom: 14 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / 0.5)" />
          <XAxis
            dataKey="x"
            type="number"
            scale={xLog ? 'log' : 'linear'}
            domain={xDomain ?? ['auto', 'auto']}
            ticks={xTicks}
            allowDataOverflow
            tickFormatter={xFmt}
            tick={AX}
            label={{ value: xLabel, position: 'insideBottom', offset: -8, ...AX }}
          />
          {areas.map((a, i) => (
            <ReferenceArea key={'ar' + i} x1={a.x1} x2={a.x2} fill={a.fill} fillOpacity={0.12} ifOverflow="hidden" label={a.label ? { value: a.label, position: 'insideTop', ...AX } : undefined} />
          ))}
          <YAxis scale={yLog ? 'log' : 'linear'} domain={yDomain ?? ['auto', 'auto']} ticks={yTicks} allowDataOverflow tickFormatter={yFmt} tick={AX} width={50} label={{ value: yLabel, angle: -90, position: 'insideLeft', ...AX }} />
          {tip && (
            <Tooltip
              formatter={(v: number, name: string) => [yFmt(v), name]}
              labelFormatter={(x: number) => `${xLabel}: ${xFmt(x)}`}
              contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', borderRadius: 8, fontSize: 12 }}
            />
          )}
          {legend && <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: 12 }} />}
          {refX.map((r, i) => (
            <ReferenceLine key={'rx' + i} x={r.v} stroke="rgb(var(--muted))" strokeDasharray="4 3" label={r.label ? { value: r.label, position: 'top', ...AX } : undefined} />
          ))}
          {refY.map((r, i) => (
            <ReferenceLine key={'ry' + i} y={r.v} stroke="rgb(var(--muted))" strokeDasharray="4 3" label={r.label ? { value: r.label, position: 'right', ...AX } : undefined} />
          ))}
          {series.map((s, i) => (
            <Line
              key={i}
              data={s.pts}
              dataKey="y"
              name={s.name}
              stroke={s.color}
              strokeWidth={s.width ?? 2}
              strokeDasharray={s.dash ? '5 4' : undefined}
              dot={s.dots ? { r: 4, fill: s.color, stroke: 'none' } : false}
              strokeOpacity={s.dots ? 0 : 1}
              isAnimationActive={false}
              legendType={s.legend === false ? 'none' : 'line'}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
    </Exportable>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted">{children}</p>;
export const Src = ({ children }: { children: ReactNode }) => <p className="mt-1 text-[11px] italic text-muted">Manba: {children}</p>;
/* 1. Joylashish koeffitsiyenti */
const PACKING: Array<{ n: string; eta: number; z: number; ex: string }> = [
  { n: 'Olmos', eta: (Math.sqrt(3) * Math.PI) / 16, z: 4, ex: 'C, Si, Ge, α-Sn' },
  { n: 'Oddiy kub', eta: Math.PI / 6, z: 6, ex: 'α-Po' },
  { n: 'HMK (oMk)', eta: (Math.sqrt(3) * Math.PI) / 8, z: 8, ex: 'α-Fe, W, Na' },
  { n: 'YMK (yMk)', eta: (Math.sqrt(2) * Math.PI) / 6, z: 12, ex: 'Cu, Al, Au' },
  { n: 'GZJ (ideal c/a)', eta: (Math.sqrt(2) * Math.PI) / 6, z: 12, ex: 'Mg, Zn, Ti' },
];

export function PackingChart() {
  return (
    <div>
      <Exportable name="joylashish_koeffitsiyenti" image={false} csv={() => PACKING.map((p) => ({ tuzilma: p.n, 'joylashish koeffitsiyenti': p.eta, 'koordinatsion son': p.z, misollar: p.ex }))}>
      <div className="space-y-2 pt-6">
        {PACKING.map((p) => (
          <div key={p.n} className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-2 text-sm">
            <span>{p.n}</span>
            <div className="h-4 overflow-hidden rounded bg-bg2">
              <div className="h-full rounded bg-gradient-to-r from-[rgb(var(--accent))] to-[rgb(var(--violet))]" style={{ width: `${p.eta * 100}%` }} />
            </div>
            <span className="text-right font-mono">{fmt(p.eta, 3)}</span>
          </div>
        ))}
      </div>
      </Exportable>
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Tuzilma</th>
            <th>Koord. son</th>
            <th>Misollar</th>
          </tr>
        </thead>
        <tbody>
          {PACKING.map((p) => (
            <tr key={p.n} className="border-t border-line/40">
              <td className="py-1">{p.n}</td>
              <td className="font-mono">{p.z}</td>
              <td>{p.ex}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note>Qiymatlar qattiq sharlar modeli bo‘yicha aniq geometrik natija (eng yaqin qo‘shnilar bir-biriga tegib turadi deb olinadi).</Note>
    </div>
  );
}

/* 2. Ikki o‘lchamli to‘g‘ri va teskari panjara */
type P2 = [number, number];
function clipHalf(poly: P2[], g: P2): P2[] {
  const c = (g[0] * g[0] + g[1] * g[1]) / 2;
  const f = (p: P2) => p[0] * g[0] + p[1] * g[1] - c;
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p);
    const fq = f(q);
    if (fp <= 0) out.push(p);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

function LatticePanel({ v1, v2, scale, title, poly, color, l1, l2 }: { v1: P2; v2: P2; scale: number; title: string; poly?: P2[]; color: string; l1: string; l2: string }) {
  const W = 240;
  const c = W / 2;
  const pts: P2[] = [];
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const x = c + (i * v1[0] + j * v2[0]) * scale;
      const y = c - (i * v1[1] + j * v2[1]) * scale;
      if (x > 6 && x < W - 6 && y > 6 && y < W - 6) pts.push([x, y]);
    }
  const tip = (v: P2): P2 => [c + v[0] * scale, c - v[1] * scale];
  return (
    <Exportable name={title} className="flex-1">
    <figure>
      <svg viewBox={`0 0 ${W} ${W}`} className="w-full rounded-lg bg-bg2/50">
        {poly && <polygon points={poly.map((p) => tip(p).join(',')).join(' ')} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={1.5} />}
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={3} fill="rgb(var(--ink))" />
        ))}
        {[
          [v1, l1],
          [v2, l2],
        ].map(([v, l], i) => (
          <g key={i}>
            <line x1={c} y1={c} x2={tip(v as P2)[0]} y2={tip(v as P2)[1]} stroke={color} strokeWidth={2.5} />
            <text x={tip(v as P2)[0] + 4} y={tip(v as P2)[1] - 4} fill={color} fontSize={12} fontFamily="monospace">
              {l as string}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-muted">{title}</figcaption>
    </figure>
    </Exportable>
  );
}
export function Recip2DChart() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(3);
  const [gam, setGam] = useState(90);
  const g = (gam * Math.PI) / 180;
  const a1: P2 = [a, 0];
  const a2: P2 = [b * Math.cos(g), b * Math.sin(g)];
  const A = a1[0] * a2[1] - a1[1] * a2[0];
  const b1: P2 = [((2 * Math.PI) / A) * a2[1], ((-2 * Math.PI) / A) * a2[0]];
  const b2: P2 = [((-2 * Math.PI) / A) * a1[1], ((2 * Math.PI) / A) * a1[0]];
  const bz = useMemo(() => {
    const R = 10;
    let poly: P2[] = [
      [-R, -R],
      [R, -R],
      [R, R],
      [-R, R],
    ];
    for (let m = -2; m <= 2; m++)
      for (let n = -2; n <= 2; n++) if (m || n) poly = clipHalf(poly, [m * b1[0] + n * b2[0], m * b1[1] + n * b2[1]]);
    return poly;
  }, [b1[0], b1[1], b2[0], b2[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const area = (2 * Math.PI) ** 2 / A;
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <LatticePanel v1={a1} v2={a2} scale={14} title="To‘g‘ri panjara (Å)" color={C3} l1="a₁" l2="a₂" />
        <LatticePanel v1={b1} v2={b2} scale={20} title="Teskari panjara (Å⁻¹) va 1-Brillyuen zonasi" poly={bz} color={C1} l1="b₁" l2="b₂" />
      </div>
      <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
        <Range label="a, Å" v={a} set={setA} min={2} max={5} step={0.1} text={fmt(a, 1)} />
        <Range label="b, Å" v={b} set={setB} min={2} max={5} step={0.1} text={fmt(b, 1)} />
        <Range label="γ, °" v={gam} set={setGam} min={60} max={120} step={1} text={String(gam)} />
      </div>
      <p className="mt-1 font-mono text-xs">
        |b₁| = {fmt(Math.hypot(...b1), 3)} Å⁻¹ · |b₂| = {fmt(Math.hypot(...b2), 3)} Å⁻¹ · BZ yuzi = (2π)²/S = {fmt(area, 3)} Å⁻²
      </p>
      <Note>b₁ ⟂ a₂, b₂ ⟂ a₁. Uzun to‘g‘ri vektor qisqa teskari vektorga mos keladi. γ = 120°, a = b da teskari panjara ham geksagonal, Brillyuen zonasi — muntazam oltiburchak.</Note>
    </div>
  );
}

/* 3. Zonalarni qisqartirish (1D erkin elektron) */
export function FoldingChart() {
  const [mode, setMode] = useState<'ext' | 'red'>('red');
  const series = useMemo<Series[]>(() => {
    const out: Series[] = [];
    const cols = [C1, C2, C3, C4, C5];
    if (mode === 'ext') {
      const pts = Array.from({ length: 241 }, (_, i) => {
        const k = -3 + (6 * i) / 240;
        return { x: k, y: k * k };
      });
      out.push({ pts, name: 'E = ħ²k²/2m', color: C1 });
    } else {
      for (let n = 0; n < 5; n++) {
        const pts = Array.from({ length: 101 }, (_, i) => {
          const k = -1 + (2 * i) / 100;
          const all = [-2, -1, 0, 1, 2].map((m) => (k + 2 * m) ** 2).sort((p, q) => p - q);
          return { x: k, y: all[n] };
        });
        out.push({ pts, name: `${n + 1}-zona`, color: cols[n] });
      }
    }
    return out;
  }, [mode]);
  return (
    <div>
      <Seg<'ext' | 'red'>
        opts={[
          ['red', 'Keltirilgan zona sxemasi'],
          ['ext', 'Kengaytirilgan zona sxemasi'],
        ]}
        v={mode}
        set={setMode}
      />
      <Plot
        series={series}
        xLabel="k, π/a"
        yLabel="E / E₀"
        xDomain={mode === 'ext' ? [-3, 3] : [-1, 1]}
        yDomain={[0, 9]}
        xTicks={mode === 'ext' ? [-3, -2, -1, 0, 1, 2, 3] : [-1, -0.5, 0, 0.5, 1]}
        refX={mode === 'ext' ? [{ v: -1 }, { v: 1 }, { v: -2 }, { v: 2 }] : []}
        tip
      />
      <Note>
        E₀ = ħ²π²/(2ma²). Bo‘sh panjara yaqinlashuvi: E(k) parabola G = 2πn/a ga siljitilib, birinchi zonaga «qaytariladi». Real kristallda zona chegaralarida (k = ±π/a, 0) tirqishlar ochiladi —
        «Erkin elektronga yaqin model» mavzusiga qarang.
      </Note>
    </div>
  );
}
/* 4–5. Tekisliklararo masofa va kukun rentgenogrammasi */
export const CUBIC_MATS: Array<{ id: string; n: string; type: CubicType; a: number }> = [
  { id: 'Si', n: 'Si (olmos)', type: 'diamond', a: 5.431 },
  { id: 'Ge', n: 'Ge (olmos)', type: 'diamond', a: 5.658 },
  { id: 'Cu', n: 'Cu (YMK)', type: 'fcc', a: 3.615 },
  { id: 'Al', n: 'Al (YMK)', type: 'fcc', a: 4.0495 },
  { id: 'Fe', n: 'α-Fe (HMK)', type: 'bcc', a: 2.8665 },
  { id: 'W', n: 'W (HMK)', type: 'bcc', a: 3.1652 },
  { id: 'Po', n: 'α-Po (oddiy kub)', type: 'sc', a: 3.359 },
];
const LAT_SRC = 'CRC Handbook of Chemistry and Physics (panjara doimiylari, ~295 K); Kittel, «Introduction to Solid State Physics», 8-nashr, 1-bob.';
const FAMS: Array<[number, number, number]> = [
  [1, 0, 0],
  [1, 1, 0],
  [1, 1, 1],
  [2, 0, 0],
  [2, 1, 0],
  [2, 1, 1],
  [2, 2, 0],
  [3, 1, 0],
  [3, 1, 1],
  [2, 2, 2],
  [4, 0, 0],
];

function MatPick({ v, set }: { v: string; set: (x: string) => void }) {
  return <Seg<string> opts={CUBIC_MATS.map((m) => [m.id, m.n] as [string, string])} v={v} set={set} />;
}

export function DhklChart() {
  const [id, setId] = useState('Si');
  const m = CUBIC_MATS.find((x) => x.id === id)!;
  const rows = FAMS.map(([h, k, l]) => ({ hkl: `${h}${k}${l}`, d: m.a / Math.sqrt(h * h + k * k + l * l), ok: sf2(CUBIC_BASIS[m.type], h, k, l) > 1e-6 }));
  const dmax = m.a;
  return (
    <div>
      <MatPick v={id} set={setId} />
      <Exportable name={`d_hkl_${m.id}`} image={false} csv={() => rows.map((r) => ({ hkl: `(${r.hkl})`, 'd, Å': r.d, 'F ≠ 0': r.ok ? 'ha' : 'yo‘q' }))}>
      <div className="mt-3 space-y-1.5 pt-6">
        {rows.map((r) => (
          <div key={r.hkl} className="grid grid-cols-[3.5rem_1fr_5rem] items-center gap-2 text-sm">
            <span className="font-mono">({r.hkl})</span>
            <div className="h-3 overflow-hidden rounded bg-bg2">
              <div className="h-full rounded" style={{ width: `${(r.d / dmax) * 100}%`, background: r.ok ? C1 : 'rgb(var(--muted) / 0.45)' }} />
            </div>
            <span className={`text-right font-mono ${r.ok ? '' : 'text-muted line-through'}`}>{fmt(r.d, 3)} Å</span>
          </div>
        ))}
      </div>
      </Exportable>
      <Note>
        d = a/√(h² + k² + l²), a = {fmt(m.a, 4)} Å. Kulrang (chizilgan) — tuzilish omili F = 0 bo‘lgani uchun difraksiyada «so‘ngan» aks etishlar (tekisliklar mavjud, lekin ularning sochilgan
        to‘lqinlari bazis atomlari bilan o‘zaro so‘nadi).
      </Note>
      <Src>{LAT_SRC}</Src>
    </div>
  );
}

const LAMBDAS: Array<[number, string]> = [
  [1.5406, 'Cu Kα₁ (1,5406 Å)'],
  [0.7093, 'Mo Kα₁ (0,7093 Å)'],
];

export function XrdChart() {
  const [id, setId] = useState('Si');
  const [lam, setLam] = useState(1.5406);
  const m = CUBIC_MATS.find((x) => x.id === id)!;
  const peaks = useMemo(() => powderPattern(m.type, m.a, lam).filter((p) => p.tt >= 10 && p.tt <= 140), [m, lam]);
  const W = 640;
  const H = 220;
  const X = (tt: number) => 30 + ((tt - 10) / 130) * (W - 45);
  const Y = (I: number) => H - 28 - (I / 100) * (H - 60);
  return (
    <div>
      <MatPick v={id} set={setId} />
      <div className="mt-2">
        <Seg<number> opts={LAMBDAS} v={lam} set={setLam} />
      </div>
      <Exportable name={`rentgenogramma_${m.id}_${lam}A`} className="mt-2" csv={() => peaks.map((p) => ({ hkl: p.hkl, '2θ, °': p.tt, 'd, Å': p.d, 'I (nisbiy, taxminiy)': p.I }))}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-bg2/50">
        <line x1={30} y1={H - 28} x2={W - 12} y2={H - 28} stroke="rgb(var(--muted))" />
        {[20, 40, 60, 80, 100, 120, 140].map((t) => (
          <text key={t} x={X(t)} y={H - 12} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
            {t}°
          </text>
        ))}
        {peaks.map((p) => (
          <g key={p.s}>
            <line x1={X(p.tt)} x2={X(p.tt)} y1={H - 28} y2={Y(p.I)} stroke={C1} strokeWidth={2.5}>
              <title>{`(${p.hkl}): 2θ = ${fmt(p.tt, 2)}°, d = ${fmt(p.d, 4)} Å, I = ${fmt(p.I, 0)}`}</title>
            </line>
            {p.I > 6 && (
              <text x={X(p.tt)} y={Y(p.I) - 4} textAnchor="middle" fontSize={9} fill="rgb(var(--ink))" fontFamily="monospace">
                {p.hkl.split('/')[0]}
              </text>
            )}
          </g>
        ))}
        <text x={W - 14} y={H - 32} textAnchor="end" fontSize={11} fill="rgb(var(--muted))">
          2θ
        </text>
      </svg>
      </Exportable>
      <Note>
        Sxematik rentgenogramma: atom sochilish omili f = const, Lorents–qutblanish ko‘paytuvchisi va takrorlanish soni hisobga olingan; harorat (Debay–Valler) omili, yutilish va asbob funksiyasi
        hisobga olinmagan. Shuning uchun chiziq holatlari (Bregg qonuni) aniq, intensivliklar esa faqat taxminiy — real tajriba ma’lumoti emas.
      </Note>
      <Src>{LAT_SRC}</Src>
    </div>
  );
}
/* 6. Fononlar: dispersiya va issiqlik sig‘imi */
const DEBYE: Array<[string, number]> = [
  ['Pb', 105],
  ['Cu', 343],
  ['Ge', 374],
  ['Al', 428],
  ['Si', 645],
  ['C (olmos)', 2230],
];

export function PhononChart() {
  const [M2, setM2] = useState(2);
  const [mat, setMat] = useState('Si');
  const disp = useMemo(() => diatomic(1, M2, 1), [M2]);
  const theta = DEBYE.find((d) => d[0] === mat)![1];
  const heat = useMemo(() => {
    const d: Array<{ x: number; y: number }> = [];
    const e: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= 120; i++) {
      const T = (i / 120) * 1.5 * theta;
      d.push({ x: T, y: debyeC(T, theta) });
      // Eynshteyn temperaturasi taqqoslash uchun θ_E ≈ 0,806·θ_D (yuqori T da bir xil asimptota)
      e.push({ x: T, y: einsteinC(T, 0.806 * theta) });
    }
    return { d, e };
  }, [theta]);
  return (
    <div className="space-y-4">
      <div>
        <h4 className="mb-1 text-sm font-semibold">Ikki atomli zanjir dispersiyasi (M₁ = 1)</h4>
        <Plot
          series={[
            { pts: disp.map((r) => ({ x: r.q, y: r.ac })), name: 'Akustik', color: C1 },
            { pts: disp.map((r) => ({ x: r.q, y: r.op })), name: 'Optik', color: C3 },
          ]}
          xLabel="qa/π"
          yLabel="ω / √(C/M₁)"
          xDomain={[0, 1]}
          yDomain={[0, 2.5]}
          tip
        />
        <Range label="Massalar nisbati M₂/M₁" v={M2} set={setM2} min={1} max={5} step={0.1} text={fmt(M2, 1)} />
        <Note>M₂ = M₁ da tirqish yopiladi (bir atomli zanjir, davr ikki marta katta olingan). Zona chegarasida ω = √(2C/M₂) va √(2C/M₁).</Note>
      </div>
      <div>
        <h4 className="mb-1 text-sm font-semibold">Panjara issiqlik sig‘imi C_V / 3Nk_B</h4>
        <Seg<string> opts={DEBYE.map((d) => [d[0], `${d[0]} (θ_D = ${d[1]} K)`] as [string, string])} v={mat} set={setMat} />
        <Plot
          series={[
            { pts: heat.d, name: 'Debay modeli', color: C1 },
            { pts: heat.e, name: 'Eynshteyn modeli (θ_E = 0,806·θ_D)', color: C2, dash: true },
          ]}
          xLabel="T, K"
          yLabel="C / 3NkB"
          yDomain={[0, 1.05]}
          xFmt={(v) => fmt(v, 0)}
          refX={[{ v: theta, label: 'θ_D' }]}
          refY={[{ v: 1, label: 'Dulong–Pti' }]}
          tip
        />
        <Note>
          Past haroratda Debay modeli C ∝ T³ ni beradi (tajriba bilan mos), Eynshteyn modeli esa eksponensial tez kamayadi. θ_E = 0,806·θ_D tanlovi — faqat taqqoslash uchun shartli moslashtirish.
        </Note>
        <Src>θ_D — Kittel, 8-nashr, 5-bob, 1-jadval (past haroratdagi qiymatlar; Si 645 K, Ge 374 K, C 2230 K, Cu 343 K, Al 428 K, Pb 105 K).</Src>
      </div>
    </div>
  );
}

/* 7. Kronig–Penni modeli */
export function KpChart() {
  const [P, setP] = useState(3 * Math.PI / 2);
  const a = 3; // Å
  const Emax = 20;
  const bands = useMemo(() => {
    const pts = kronigPenney(P, a, Emax);
    const out: Array<Array<{ x: number; y: number }>> = [];
    let cur: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < pts.length; i++) {
      if (i > 0 && pts[i].E - pts[i - 1].E > 0.05) {
        out.push(cur);
        cur = [];
      }
      cur.push({ x: pts[i].ka / Math.PI, y: pts[i].E });
    }
    if (cur.length) out.push(cur);
    return out;
  }, [P]);
  const E0 = 3.81 / (a * a);
  const free = useMemo(() => {
    const s: Series[] = [];
    for (let n = 0; n < 4; n++) {
      const pts = Array.from({ length: 51 }, (_, i) => {
        const x = i / 50; // ka/π
        const kk = n % 2 === 0 ? (n + x) : (n + 1 - x);
        return { x, y: E0 * (Math.PI * kk) ** 2 };
      });
      s.push({ pts, name: 'Erkin elektron', color: 'rgb(var(--muted))', dash: true, width: 1.2, legend: n === 0 });
    }
    return s;
  }, [E0]);
  const cols = [C1, C2, C3, C4, C5];
  return (
    <div>
      <Plot
        series={[...free, ...bands.map((b, i) => ({ pts: b, name: `${i + 1}-zona`, color: cols[i % 5], legend: i < 4 }))]}
        xLabel="ka/π"
        yLabel="E, eV"
        xDomain={[0, 1]}
        yDomain={[0, Emax]}
        h={300}
      />
      <Range label="Potensial kuchi P = mV₀ba/ħ²" v={P} set={setP} min={0.1} max={15} step={0.1} text={fmt(P, 2)} />
      <Note>
        Delta-to‘siqlar zanjiri, a = 3 Å (model). Ruxsat etilgan energiyalar |cos αa + P·sin αa/αa| ≤ 1 shartidan son yechim bilan topilgan. P → 0 da erkin elektronga (uzuq chiziq), P → ∞ da
        alohida kvant o‘ralaridagi diskret sathlarga o‘tadi. Ta’qiqlangan zonalar k = 0 va k = π/a da ochiladi.
      </Note>
    </div>
  );
}
