import { useMemo, useState } from 'react';
import { Tex } from '../Tex';
import { fmt } from '../../lib/format';
import { egAt } from '../../lib/semiconductor';
import { HC, KB_EV, cutoffUm, hgcdteEg, plSpectrum } from '../../lib/optics';
import { IR_DETECTORS, IR_SRC, VARSHNI_IR, bandOf } from '../../data/optics';
import { SEMICONDUCTORS, SEMI_BY_ID } from '../../data/semiconductors';
import { C1, C2, C3, C4, C5, Note, Plot, Src } from '../solid/Charts1';
import { Range, Seg } from '../solid/Scenes1';
import { Card } from '../spin/SpinTabs';
import { KV, MatSel } from './OptTabs1';

/* ---------- Fotolyuminessensiya ---------- */
export function PlTab() {
  const [id, setId] = useState('gaas');
  const [T, setT] = useState(300);
  const [sig, setSig] = useState(5);
  const m = SEMI_BY_ID.get(id)!;
  const { eg, model } = egAt(m, T);
  const kT = KB_EV * T;
  const lo = eg - 0.1;
  const hi = eg + Math.max(0.15, 12 * kT);
  const Es = useMemo(() => Array.from({ length: 400 }, (_, i) => lo + ((hi - lo) * i) / 399), [lo, hi]);
  const I = useMemo(() => plSpectrum(Es, eg, T, sig / 1000), [Es, eg, T, sig]);
  let iMax = 0;
  I.forEach((v, i) => {
    if (v > I[iMax]) iMax = i;
  });
  const above = I.map((v, i) => (v >= 0.5 ? Es[i] : NaN)).filter((x) => !Number.isNaN(x));
  const fwhm = above.length ? above[above.length - 1] - above[0] : 0;
  const egT = useMemo(() => Array.from({ length: 121 }, (_, i) => ({ x: i * 5, y: egAt(m, i * 5).eg })), [m]);
  return (
    <div className="space-y-4">
      <Card title="Tasmalararo fotolyuminessensiya spektri">
        <MatSel v={id} set={setId} />
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <Range label="Harorat T, K" v={T} set={setT} min={4} max={600} step={1} text={`${T} K · kT = ${fmt(kT * 1000, 1)} meV`} />
          <Range label="Qo‘shimcha kengayish σ, meV" v={sig} set={setSig} min={1} max={30} step={0.5} text={fmt(sig, 1)} />
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Plot series={[{ pts: Es.map((E, i) => ({ x: E, y: I[i] })), name: 'I(E), normallangan', color: C2 }]} xLabel="E, eV" yLabel="PL intensivligi" xDomain={[lo, hi]} yDomain={[0, 1.05]} xFmt={(v) => fmt(v, 2)} refX={[{ v: eg, label: 'Eg' }]} legend={false} tip />
          <div>
            <KV k="Eg(T)" v={`${fmt(eg, 3)} eV${model ? '' : ' (300 K qiymati)'}`} />
            <KV k="Cho‘qqi energiyasi" v={`${fmt(Es[iMax], 3)} eV`} />
            <KV k="Cho‘qqi to‘lqin uzunligi" v={`${fmt(HC / Es[iMax], 0)} nm · ${bandOf(Es[iMax]).name}`} />
            <KV k="Nazariya (σ → 0): Eg + kT/2" v={`${fmt(eg + kT / 2, 3)} eV`} />
            <KV k="Yarim kenglik (FWHM)" v={`${fmt(fwhm * 1000, 1)} meV`} />
            <KV k="Nazariya (σ → 0): ≈ 1,8 kT" v={`${fmt(1.8 * kT * 1000, 1)} meV`} />
            <KV k="Tirqish turi" v={m.gap} />
          </div>
        </div>
        <Tex block>{String.raw`I(\hbar\omega)\propto(\hbar\omega-E_g)^{1/2}\exp\!\left(-\frac{\hbar\omega-E_g}{k_BT}\right)`}</Tex>
        <Note>
          Model: parabolik zonalar, Boltsman taqsimoti, to‘g‘ri o‘tish (van Rusbruk–Shokli munosabatidan). Bilvosita yarimo‘tkazgichlarda (Si, Ge, SiC, GaP) PL kvant chiqishi juda past va
          spektr fonon replikalaridan iborat — bu yerda faqat shakl ko‘rsatilgan. Past haroratda real spektrda eksiton va aralashma chiziqlari ustunlik qiladi (modelda yo‘q).
        </Note>
      </Card>
      <Card title="Taqiqlangan soha kengligining harorat bog‘liqligi">
        <Plot series={[{ pts: egT, name: `Eg(T), ${m.formula}`, color: C1 }]} xLabel="T, K" yLabel="Eg, eV" xDomain={[0, 600]} xFmt={(v) => fmt(v, 0)} yFmt={(v) => fmt(v, 2)} refX={[{ v: T }]} legend={false} h={220} tip />
        <Note>{model ? 'Varshni formulasi Eg(T) = Eg(0) − αT²/(T + β).' : 'Bu material uchun Varshni parametrlari kiritilmagan — Ma’lumot mavjud emas; chiziq 300 K qiymatini ko‘rsatadi.'}</Note>
      </Card>
    </div>
  );
}
/* ---------- IQ fotodetektor materiallari ---------- */
type Win = 'all' | 'swir' | 'mwir' | 'lwir';
const WINDOWS: Record<Win, { label: string; lo: number; hi: number }> = {
  all: { label: 'Barchasi', lo: 0, hi: 100 },
  swir: { label: 'SWIR 1–1,7 μm', lo: 1, hi: 1.7 },
  mwir: { label: 'MWIR 3–5 μm', lo: 3, hi: 5 },
  lwir: { label: 'LWIR 8–14 μm', lo: 8, hi: 14 },
};

function RangeChart({ win, sel, onSel }: { win: Win; sel: number; onSel: (i: number) => void }) {
  const W = 680;
  const rowH = 24;
  const top = 26;
  const H = top + IR_DETECTORS.length * rowH + 30;
  const L0 = Math.log10(0.3);
  const L1 = Math.log10(30);
  const left = 200;
  const X = (um: number) => left + ((Math.log10(um) - L0) / (L1 - L0)) * (W - left - 12);
  const w = WINDOWS[win];
  const covers = (d: (typeof IR_DETECTORS)[number]) => win === 'all' || (d.lo <= w.lo && d.hi >= w.hi);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[560px]">
      <rect x={X(0.38)} y={top - 6} width={X(0.78) - X(0.38)} height={H - top - 18} fill="url(#vis)" opacity={0.25} />
      <defs>
        <linearGradient id="vis" x1="0" x2="1">
          {['#8b00ff', '#0000ff', '#00ff00', '#ffff00', '#ff7f00', '#ff0000'].map((c, i) => (
            <stop key={c} offset={i / 5} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      {[
        [3, 5],
        [8, 14],
      ].map(([a, b]) => (
        <rect key={a} x={X(a)} y={top - 6} width={X(b) - X(a)} height={H - top - 18} fill="#4dabf7" opacity={0.1} />
      ))}
      {win !== 'all' && <rect x={X(w.lo)} y={top - 6} width={X(w.hi) - X(w.lo)} height={H - top - 18} fill="none" stroke="#ffd43b" strokeDasharray="4 3" />}
      {[0.3, 0.5, 1, 2, 3, 5, 10, 20, 30].map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={top - 6} y2={H - 22} stroke="rgb(var(--line))" strokeOpacity={0.5} />
          <text x={X(t)} y={H - 8} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
            {String(t).replace('.', ',')}
          </text>
        </g>
      ))}
      <text x={X(4)} y={14} textAnchor="middle" fontSize={10} fill="#4dabf7">
        atmosfera oynasi
      </text>
      <text x={X(10.6)} y={14} textAnchor="middle" fontSize={10} fill="#4dabf7">
        atmosfera oynasi
      </text>
      <text x={W - 12} y={H - 8} textAnchor="end" fontSize={10} fill="rgb(var(--muted))">
        λ, μm
      </text>
      {IR_DETECTORS.map((d, i) => {
        const y = top + i * rowH;
        const on = covers(d);
        return (
          <g key={d.m} onClick={() => onSel(i)} style={{ cursor: 'pointer' }} opacity={on ? 1 : 0.3}>
            <rect x={0} y={y - 2} width={W} height={rowH - 2} fill={sel === i ? 'rgb(var(--accent) / 0.12)' : 'transparent'} />
            <text x={8} y={y + 14} fontSize={11.5} fill="rgb(var(--ink))">
              {d.m}
            </text>
            <rect x={X(d.lo)} y={y + 3} width={Math.max(2, X(d.hi) - X(d.lo))} height={rowH - 10} rx={4} fill={d.kind.startsWith('Issiqlik') ? C3 : C1} opacity={0.85} />
          </g>
        );
      })}
    </svg>
  );
}

export function IrTab() {
  const [win, setWin] = useState<Win>('all');
  const [sel, setSel] = useState(6);
  const [x, setX] = useState(0.21);
  const [T, setT] = useState(77);
  const d = IR_DETECTORS[sel];
  const eg = hgcdteEg(x, T);
  const mct = useMemo(() => {
    const xs = Array.from({ length: 101 }, (_, i) => 0.17 + (0.53 * i) / 100);
    return [77, 300].map((t, j) => ({ pts: xs.map((xx) => ({ x: xx, y: Math.min(30, cutoffUm(hgcdteEg(xx, t))) })).filter((p) => p.y > 0 && p.y < 30), name: `${t} K`, color: j ? C3 : C1 }));
  }, []);
  const vt = useMemo(() => {
    const Ts = Array.from({ length: 61 }, (_, i) => i * 5);
    const cols = [C1, C2, C3, C4, C5];
    const out = VARSHNI_IR.map((v, j) => ({ pts: Ts.map((t) => ({ x: t, y: cutoffUm(v.eg0 - (v.alpha * t * t) / (t + v.beta)) })), name: v.m, color: cols[j] }));
    for (const id of ['ge', 'si']) {
      const m = SEMICONDUCTORS.find((s) => s.id === id)!;
      out.push({ pts: Ts.map((t) => ({ x: t, y: cutoffUm(egAt(m, t).eg) })), name: m.formula, color: cols[out.length] });
    }
    return out;
  }, []);
  return (
    <div className="space-y-4">
      <Card title="IQ fotodetektor materiallarini taqqoslash">
        <Seg<Win> opts={(Object.keys(WINDOWS) as Win[]).map((k) => [k, WINDOWS[k].label] as [Win, string])} v={win} set={setWin} />
        <div className="mt-3 overflow-x-auto">
          <RangeChart win={win} sel={sel} onSel={setSel} />
        </div>
        <div className="mt-3 rounded-xl bg-bg2/50 p-3">
          <h3 className="font-semibold">{d.m}</h3>
          <KV k="Detektor turi" v={d.kind} />
          <KV k="Tipik spektral diapazon" v={`${fmt(d.lo, 1)}–${fmt(d.hi, 1)} μm · Taxminiy qiymat`} />
          <KV k="Ishchi harorat" v={d.T} />
          <p className="mt-1 text-sm">{d.note}</p>
        </div>
        <Note>
          Satrni bosing — tafsilotlar. Ko‘k soyalar — atmosferaning 3–5 va 8–14 μm shaffoflik oynalari, rangli tasma — ko‘rinadigan soha. Tanlangan oynani to‘liq qoplamaydigan materiallar
          xiralashtiriladi. Foton detektorlari uchun uzun to‘lqinli chegara λc = hc/Eg; issiqlik detektori (to‘q sariq) uchun chegarani optika va yutuvchi qatlam belgilaydi.
        </Note>
        <Src>{IR_SRC}</Src>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Hg₁₋ₓCdₓTe: tarkib orqali tirqishni sozlash">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <Range label="Kadmiy ulushi x" v={x} set={setX} min={0.17} max={0.7} step={0.005} text={fmt(x, 3)} />
            <Range label="Harorat T, K" v={T} set={setT} min={20} max={300} step={1} text={`${T} K`} />
          </div>
          <KV k="Eg(x, T)" v={eg > 0 ? `${fmt(eg * 1000, 0)} meV` : 'Eg ≤ 0 — yarimmetall'} />
          <KV k="Kesish to‘lqin uzunligi λc" v={eg > 0 ? `${fmt(cutoffUm(eg), 2)} μm` : '—'} />
          <Plot series={mct} xLabel="x" yLabel="λc, μm" xDomain={[0.17, 0.7]} yDomain={[0, 30]} refX={[{ v: x }]} refY={[{ v: 5, label: '5 μm' }, { v: 14, label: '14 μm' }]} h={240} />
          <Tex block>{String.raw`E_g=-0{,}302+1{,}93x-0{,}81x^2+0{,}832x^3+5{,}35\cdot10^{-4}\,T\,(1-2x)\ \text{eV}`}</Tex>
          <Src>G. L. Hansen, J. L. Schmit, T. N. Casselman, J. Appl. Phys. 53, 7099 (1982) — empirik formula, 0,2 ≤ x ≤ 0,6 da aniq.</Src>
        </Card>
        <Card title="Kesish to‘lqin uzunligining haroratga bog‘liqligi">
          <Plot series={vt} xLabel="T, K" yLabel="λc, μm" xDomain={[0, 300]} yDomain={[0.8, 6.5]} xFmt={(v) => fmt(v, 0)} h={300} tip />
          <Note>
            Varshni modeli: λc(T) = hc/Eg(T). Tirqish harorat oshishi bilan kamayadi, shuning uchun λc uzayadi. Sovutish (77 K) asosan issiqlik generatsiyasi tokini kamaytirish uchun zarur.
          </Note>
          <Src>III–V: Vurgaftman va boshq., J. Appl. Phys. 89, 5815 (2001); Si, Ge — «Yarimo‘tkazgichlar» bo‘limi manbalari.</Src>
        </Card>
      </div>
    </div>
  );
}
