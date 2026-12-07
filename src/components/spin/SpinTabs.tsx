import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Tex } from '../Tex';
import { fmt } from '../../lib/format';
import { G_E, MU_B, mcInit, meanFieldM, stoner, type mcMeasure } from '../../lib/magnet';
import { MAG_BY_ID, MAG_MATERIALS, MN_NOTE, POLARIZATION, POL_SRC } from '../../data/magnets';
import { C1, C2, C3, Note, Plot, Src } from '../solid/Charts1';
import { Range, Seg } from '../solid/Scenes1';
import { SocScene, SpinOrderScene } from '../solid/Scenes2';
import { BlochSphereScene, MaterialScene, McScene } from './SpinScenes';

export function Card({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`glass min-w-0 rounded-2xl p-4 sm:p-5 ${className}`}>
      <h2 className="h-section mb-3">{title}</h2>
      {children}
    </section>
  );
}

const KV = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="kv-row">
    <span className="text-muted">{k}</span>
    <span className="text-right font-mono">{v}</span>
  </div>
);

const H_PLANCK = 4.135667696e-15; // eV·s
/* ---------- 1. Elektron spini va magnit moment ---------- */
export function BasicsTab() {
  const [th, setTh] = useState(50);
  const [ph, setPh] = useState(30);
  const [B, setB] = useState(1);
  const [pre, setPre] = useState(true);
  const t = (th * Math.PI) / 180;
  const pUp = Math.cos(t / 2) ** 2;
  const dE = G_E * MU_B * B; // eV
  const f = dE / H_PLANCK; // Hz
  const zee = useMemo(() => {
    const xs = Array.from({ length: 101 }, (_, i) => (i / 100) * 10);
    return [
      { pts: xs.map((x) => ({ x, y: 0.5 * G_E * MU_B * x * 1000 })), name: 'mₛ = +1/2 (spin ↑)', color: C1 },
      { pts: xs.map((x) => ({ x, y: -0.5 * G_E * MU_B * x * 1000 })), name: 'mₛ = −1/2 (spin ↓)', color: C3 },
    ];
  }, []);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Spin holati — Blox sferasi">
        <BlochSphereScene theta={t} phi={(ph * Math.PI) / 180} precess={pre} omega={0.6 + 0.4 * B} />
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <Range label="Qutb burchagi θ, °" v={th} set={setTh} min={0} max={180} step={1} text={String(th)} />
          <Range label="Azimut φ, °" v={ph} set={setPh} min={0} max={360} step={1} text={String(ph)} />
          <Seg<number>
            opts={[
              [1, 'Larmor pretsessiyasi yoqilgan'],
              [0, 'O‘chirilgan'],
            ]}
            v={pre ? 1 : 0}
            set={(x) => setPre(x === 1)}
          />
        </div>
        <div className="mt-3">
          <Tex block>{String.raw`|\psi\rangle=\cos\tfrac{\theta}{2}\,|{\uparrow}\rangle+e^{i\varphi}\sin\tfrac{\theta}{2}\,|{\downarrow}\rangle`}</Tex>
          <KV k="O‘lchashda spin ↑ ehtimoli, cos²(θ/2)" v={fmt(pUp, 3)} />
          <KV k="O‘lchashda spin ↓ ehtimoli, sin²(θ/2)" v={fmt(1 - pUp, 3)} />
          <KV k="⟨S_z⟩" v={`${fmt(0.5 * Math.cos(t), 3)} ħ`} />
        </div>
        <Note>
          Spin — elektronning ichki impuls momenti (s = 1/2). Har qanday o‘lchash S_z uchun faqat +ħ/2 yoki −ħ/2 natijani beradi (Shtern–Gerlax tajribasi, 1922). Strelka — kvant holatning
          geometrik tasviri, klassik aylanuvchi shar emas. Pretsessiya tezligi bu yerda sekinlashtirilgan.
        </Note>
      </Card>
      <Card title="Magnit moment va Zeeman effekti">
        <Tex block>{String.raw`\boldsymbol\mu_s=-g_e\,\mu_B\,\frac{\mathbf S}{\hbar},\qquad E=-\boldsymbol\mu\cdot\mathbf B=g_e\mu_B m_s B,\qquad \Delta E=g_e\mu_B B`}</Tex>
        <Plot series={zee} xLabel="B, T" yLabel="E, meV" xDomain={[0, 10]} yDomain={[-0.65, 0.65]} refX={[{ v: B }]} yFmt={(v) => fmt(v, 2)} tip />
        <Range label="Magnit induksiya B, T" v={B} set={setB} min={0} max={10} step={0.1} text={fmt(B, 1)} />
        <div className="mt-2">
          <KV k="Zeeman bo‘linishi ΔE" v={`${fmt(dE * 1e6, 1)} μeV`} />
          <KV k="Spin rezonans chastotasi f = ΔE/h" v={`${fmt(f / 1e9, 2)} GGs`} />
          <KV k="Taqqoslash: kT (300 K)" v="25,9 meV" />
          <KV k="μ_B (CODATA 2018)" v="5,7884 × 10⁻⁵ eV/T" />
          <KV k="gₑ (erkin elektron)" v="2,00232" />
        </div>
        <Note>
          Elektron zaryadi manfiy bo‘lgani uchun magnit moment spinga qarama-qarshi yo‘nalgan. Shu sababli spin ↓ (mₛ = −1/2) holatining momenti maydon bo‘ylab yo‘naladi va uning
          energiyasi pastroq bo‘ladi. B = 0,34
          T da f ≈ 9,5 GGs — EPR spektrometrlarining X-diapazoni. Kristallda g-omil 2 dan farq qiladi (spin-orbital ta’sir tufayli).
        </Note>
      </Card>
    </div>
  );
}
/* ---------- 2. Magnit materiallar va konfiguratsiyalar ---------- */
const MAT_OPTS = MAG_MATERIALS.map((m) => [m.id, m.name.split(' ')[0]] as [string, string]);

function MatPanel({ id, set }: { id: string; set: (x: string) => void }) {
  const m = MAG_BY_ID.get(id)!;
  return (
    <div className="min-w-0">
      <Seg<string> opts={MAT_OPTS} v={id} set={set} />
      <div className="mt-2">
        <MaterialScene mat={m} h={320} />
      </div>
      <div className="mt-2">
        <KV k="Magnit tartib" v={<span className="font-sans">{m.order}</span>} />
        <KV k="Konfiguratsiya" v={<span className="font-sans">{m.config}</span>} />
        <KV k="Kristall tuzilishi" v={<span className="font-sans">{m.structure}</span>} />
        <KV k="Panjara doimiysi" v={m.lattice} />
        <KV k="Moment, μ_B / magnit atom (T → 0)" v={m.moment + (m.momentApprox ? ' · Taxminiy qiymat' : '')} />
        <KV k={m.tLabel === 'T_C' ? 'Kyuri harorati T_C' : 'Neel harorati T_N'} v={`${m.tOrder} K`} />
        <KV k="Oson magnitlanish yo‘nalishi" v={m.easy} />
      </div>
      <Note>{m.note}</Note>
      <Src>{m.source}</Src>
    </div>
  );
}

export function MaterialsTab() {
  const [a, setA] = useState('fe');
  const [b, setB] = useState('mno');
  const [cmp, setCmp] = useState(true);
  return (
    <div className="space-y-4">
      <Card title="Kristalldagi magnit momentlar">
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={cmp} onChange={(e) => setCmp(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
          Ikki materialni yonma-yon taqqoslash
        </label>
        <div className={`grid gap-5 ${cmp ? 'lg:grid-cols-2' : ''}`}>
          <MatPanel id={a} set={setA} />
          {cmp && <MatPanel id={b} set={setB} />}
        </div>
        <Note>
          Ko‘k va to‘q sariq strelkalar — qarama-qarshi yo‘nalgan momentlar; kulrang sharlar — magnit atomlar, qizil — kislorod (magnit momenti yo‘q). Strelka uzunligi moment kattaligini
          ko‘rsatmaydi. Fe va Ni uchun kub yacheykalar, Co uchun geksagonal qatlamlar ko‘rsatilgan. {MN_NOTE}
        </Note>
      </Card>
      <Card title="Spin konfiguratsiyalarini taqqoslash (sxematik model)">
        <SpinOrderScene />
      </Card>
    </div>
  );
}
/* ---------- 3. Almashinuv o‘zaro ta’siri: Monte Karlo ---------- */
type Meas = ReturnType<typeof mcMeasure>;
const TC_MC = 1.443; // klassik Heisenberg, oddiy kub panjara (|J|/k_B birligida)

export function ExchangeTab() {
  const [J, setJ] = useState(1);
  const [T, setT] = useState(0.6);
  const [h, setH] = useState(0);
  const [run, setRun] = useState(true);
  const [init, setInit] = useState<{ mode: 'random' | 'up' | 'neel'; k: number }>({ mode: 'random', k: 0 });
  const st = useMemo(() => mcInit(6, init.mode), [init]);
  const [hist, setHist] = useState<Array<Meas & { i: number }>>([]);
  const onMeasure = useCallback((m: Meas) => setHist((hs) => [...hs.slice(-149), { ...m, i: (hs.length ? hs[hs.length - 1].i : 0) + 1 }]), []);
  const reset = (mode: 'random' | 'up' | 'neel') => {
    setHist([]);
    setInit((x) => ({ mode, k: x.k + 1 }));
  };
  const last = hist[hist.length - 1];
  const mf = useMemo(() => {
    const ts = Array.from({ length: 121 }, (_, i) => (i / 120) * 1.2);
    return [
      { pts: ts.map((t) => ({ x: t, y: meanFieldM(t, 0.5) })), name: 'O‘rtacha maydon, J = 1/2', color: C1 },
      { pts: ts.map((t) => ({ x: t, y: meanFieldM(t, 3.5) })), name: 'O‘rtacha maydon, J = 7/2', color: C2, dash: true },
    ];
  }, []);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Card title="Klassik Heisenberg modeli — Monte Karlo simulyatsiyasi">
          <McScene st={st} J={J} h={h} T={T} running={run} onMeasure={onMeasure} />
          <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
            <Seg<number>
              opts={[
                [1, 'J > 0 (ferromagnit)'],
                [-1, 'J < 0 (antiferromagnit)'],
              ]}
              v={J}
              set={setJ}
            />
            <div className="flex flex-wrap gap-1.5">
              <button className="btn px-2.5 py-1 text-xs" onClick={() => setRun((r) => !r)}>
                {run ? 'To‘xtatish' : 'Davom ettirish'}
              </button>
              <button className="btn px-2.5 py-1 text-xs" onClick={() => reset('random')}>
                Tasodifiy holat
              </button>
              <button className="btn px-2.5 py-1 text-xs" onClick={() => reset('up')}>
                Hammasi ↑
              </button>
              <button className="btn px-2.5 py-1 text-xs" onClick={() => reset('neel')}>
                Neel holati
              </button>
            </div>
            <Range label="Harorat k_BT / |J|" v={T} set={setT} min={0.05} max={3} step={0.05} text={fmt(T, 2)} />
            <Range label="Tashqi maydon h / |J|" v={h} set={setH} min={-1} max={1} step={0.05} text={fmt(h, 2)} />
          </div>
          <Tex block>{String.raw`\mathcal H=-J\sum_{\langle ij\rangle}\mathbf S_i\cdot\mathbf S_j-h\sum_i S_i^z,\qquad |\mathbf S_i|=1`}</Tex>
        </Card>
        <Card title="O‘lchanayotgan kattaliklar">
          <KV k="Magnitlanish |ΣS|/N" v={last ? fmt(last.M, 3) : '—'} />
          <KV k="Neel (shtaggerlangan) magnitlanish" v={last ? fmt(last.Ms, 3) : '—'} />
          <KV k="Bog‘lanish energiyasi / |J|" v={last ? fmt(last.E, 3) : '—'} />
          <KV k="Kritik harorat (aniq MK natijasi)" v="k_BT_C ≈ 1,443 |J|" />
          <KV k="O‘rtacha maydon bashorati" v="k_BT_C = 2 |J|" />
          {hist.length < 3 ? (
            <div className="grid h-[200px] place-items-center text-xs text-muted">O‘lchovlar to‘planmoqda…</div>
          ) : (
          <Plot
            series={[
              { pts: hist.map((p) => ({ x: p.i, y: p.M })), name: 'M', color: C1 },
              { pts: hist.map((p) => ({ x: p.i, y: p.Ms })), name: 'M Neel', color: C3 },
            ]}
            xLabel="o‘lchov №"
            yLabel="qiymat"
            yDomain={[0, 1]}
            xDomain={[hist[0].i, Math.max(hist[0].i + 10, hist[hist.length - 1].i)]}
            xFmt={(v) => fmt(v, 0)}
            h={200}
            tip
          />
          )}
          <Note>
            6×6×6 = 216 spin, davriy chegaralar, Metropolis algoritmi; kadrga 2 ta to‘liq qadam. Kichik tizimda tebranishlar (fluktuatsiyalar) katta, T_C yaqinida o‘tish yumshaydi.
            T {'<'} {fmt(TC_MC, 2)} da J {'>'} 0 uchun M, J {'<'} 0 uchun Neel magnitlanishi noldan farqli bo‘ladi.
          </Note>
        </Card>
      </div>
      <Card title="Spontan magnitlanishning harorat bog‘liqligi">
        <div className="grid gap-4 lg:grid-cols-2">
          <Plot series={mf} xLabel="T / T_C" yLabel="M(T) / M(0)" xDomain={[0, 1.2]} yDomain={[0, 1.05]} refX={[{ v: 1, label: 'T_C' }]} tip />
          <div>
            {MAG_MATERIALS.map((m) => (
              <KV key={m.id} k={`${m.name} — ${m.order.toLowerCase()}`} v={`${m.tLabel} = ${m.tOrder} K`} />
            ))}
            <Note>
              O‘rtacha maydon nazariyasi T_C dan pastda M ∝ √(T_C − T) ni beradi (β = 1/2); tajribada 3D ferromagnitlar uchun kritik ko‘rsatkich β ≈ 0,33–0,37. Past haroratda real
              materiallarda magnonlar tufayli M(0) − M(T) ∝ T^(3/2) (Blox qonuni).
            </Note>
            <Src>T_C, T_N — Kittel, 8-nashr, 11-bob; klassik Heisenberg T_C — K. Chen, A. M. Ferrenberg, D. P. Landau, Phys. Rev. B 48, 3249 (1993).</Src>
          </div>
        </div>
      </Card>
    </div>
  );
}
/* ---------- 4. Spin qutblanishi va spin-orbital ta’sir ---------- */
function StonerDos({ delta }: { delta: number }) {
  const s = stoner(delta);
  const W = 420;
  const H = 260;
  const E0 = -0.4 - delta / 2;
  const E1 = 1.8;
  const Y = (E: number) => H - 20 - ((E - E0) / (E1 - E0)) * (H - 40);
  const X = (g: number) => g * 90;
  const c = W / 2;
  const path = (sign: 1 | -1, shift: number, filled: boolean) => {
    const pts: string[] = [];
    const top = filled ? s.ef : E1;
    const start = -shift;
    if (top <= start) return '';
    for (let i = 0; i <= 80; i++) {
      const E = start + ((top - start) * i) / 80;
      pts.push(`${c + sign * X(Math.sqrt(Math.max(0, E + shift)))},${Y(E)}`);
    }
    return filled ? `M${c},${Y(start)} L${pts.join(' L')} L${c},${Y(top)} Z` : `M${pts.join(' L')}`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-lg rounded-lg bg-bg2/50">
      <path d={path(1, delta / 2, true)} fill={C1} fillOpacity={0.35} />
      <path d={path(-1, -delta / 2, true)} fill={C3} fillOpacity={0.35} />
      <path d={path(1, delta / 2, false)} fill="none" stroke={C1} strokeWidth={2} />
      <path d={path(-1, -delta / 2, false)} fill="none" stroke={C3} strokeWidth={2} />
      <line x1={c} x2={c} y1={10} y2={H - 10} stroke="rgb(var(--muted))" />
      <line x1={20} x2={W - 20} y1={Y(s.ef)} y2={Y(s.ef)} stroke="rgb(var(--ink))" strokeDasharray="5 4" />
      <text x={W - 22} y={Y(s.ef) - 5} textAnchor="end" fontSize={12} fill="rgb(var(--ink))">
        E_F
      </text>
      <text x={c + 10} y={22} fontSize={12} fill={C1}>
        g↑(E) — ko‘pchilik
      </text>
      <text x={c - 10} y={22} textAnchor="end" fontSize={12} fill={C3}>
        ozchilik — g↓(E)
      </text>
      <text x={14} y={H / 2} fontSize={12} fill="rgb(var(--muted))">
        E
      </text>
    </svg>
  );
}

export function PolarizationTab() {
  const [d, setD] = useState(0.6);
  const s = stoner(d);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Spin qutblanishi — Stoner modeli">
          <StonerDos delta={d} />
          <Range label="Almashinuv bo‘linishi Δ / E_F(0)" v={d} set={setD} min={0} max={2.5} step={0.02} text={fmt(d, 2)} />
          <div className="mt-2">
            <KV k="n↑ / n" v={fmt(s.up, 3)} />
            <KV k="n↓ / n" v={fmt(s.dn, 3)} />
            <KV k="Magnitlanish (n↑ − n↓)/n" v={fmt(s.m, 3)} />
            <KV k="Fermi sathidagi qutblanish P" v={`${fmt(s.P * 100, 1)} %${s.P > 0.999 ? ' — yarim metall' : ''}`} />
          </div>
          <Tex block>{String.raw`P=\frac{g_\uparrow(E_F)-g_\downarrow(E_F)}{g_\uparrow(E_F)+g_\downarrow(E_F)},\qquad I\,g(E_F)>1\ \ \text{(Stoner mezoni)}`}</Tex>
          <Note>
            Sxematik model: ikki parabolik spin-zona almashinuv energiyasi Δ ga siljigan, elektronlar umumiy soni o‘zgarmaydi. Real Fe, Co, Ni da 3d zonalar murakkab shaklga ega — model
            faqat sifatiy natija beradi.
          </Note>
        </Card>
        <Card title="Tajribada o‘lchangan spin qutblanishi">
          {POLARIZATION.map((p) => (
            <KV key={p.m} k={`${p.m} (${p.note})`} v={p.p} />
          ))}
          <p className="mt-2 text-xs font-semibold text-[rgb(var(--accent))]">Taxminiy qiymat</p>
          <Src>{POL_SRC}</Src>
          <Note>
            Spin qutblangan tok — gigant magnetoqarshilik (GMR, Nobel mukofoti 2007) va tunnel magnetoqarshilik (TMR) asosida: qattiq disk o‘quvchi kallaklari, MRAM xotira, spin-klapan
            sensorlar. Yarimo‘tkazgichlarga spin injeksiyasi uchun yuqori P li manbalar (yarim metallar, Fe/MgO tunnel o‘tishlari) muhim.
          </Note>
        </Card>
      </div>
      <Card title="Spin-orbital o‘zaro ta’sir">
        <div className="grid gap-4 lg:grid-cols-2">
          <SocScene />
          <div>
            <Tex block>{String.raw`H_{SO}=\frac{1}{2m_e^2c^2}\frac{1}{r}\frac{dV}{dr}\,\mathbf L\cdot\mathbf S`}</Tex>
            <Note>
              Spin-orbital ta’sir spinni kristall panjarasi bilan bog‘laydi: magnitokristall anizotropiya (oson magnitlanish o‘qi), g-omilning 2 dan farqi, yarimo‘tkazgichlarda valent zonaning
              Δso ga ajralishi va Rashba effekti shundan kelib chiqadi.
            </Note>
            <Link to="/qattiq-jism?t=spin-orbital" className="btn btn-active mt-3 inline-block px-3 py-1.5 text-sm">
              Batafsil: Qattiq jismlar nazariyasi → Spin-orbital o‘zaro ta’sir →
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
