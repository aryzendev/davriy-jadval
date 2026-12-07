import { useMemo, useState } from 'react';
import { Tex } from '../Tex';
import { fmt } from '../../lib/format';
import { egAt, fmtSci } from '../../lib/semiconductor';
import { HC, alphaOf, edgeAlpha, elliott, epsilon, linfit, nk, reflect, sigmaOf, slab, type DielParams } from '../../lib/optics';
import { BANDS, EXCITONS, EXC_SRC, bandOf } from '../../data/optics';
import { SEMICONDUCTORS } from '../../data/semiconductors';
import { C1, C2, C3, C4, C5, Note, Plot, Src, type Series } from '../solid/Charts1';
import { Range, Seg } from '../solid/Scenes1';
import { Card } from '../spin/SpinTabs';

export const KV = ({ k, v }: { k: string; v: string }) => (
  <div className="kv-row">
    <span className="text-muted">{k}</span>
    <span className="text-right font-mono">{v}</span>
  </div>
);

/** Energiya o‘qi uchun spektral sohalar soyasi. */
export const bandAreas = (lo: number, hi: number) =>
  BANDS.map((b) => ({ x1: Math.max(lo, b.lo), x2: Math.min(hi, b.hi), fill: b.fill, label: b.id === 'ir' ? 'IQ' : b.id === 'vis' ? 'VIS' : 'UB' })).filter((a) => a.x2 > a.x1);

type Preset = 'semi' | 'diel' | 'metal' | 'doped';
const PRESETS: Record<Preset, { label: string; p: DielParams; note: string }> = {
  semi: { label: 'Yarimo‘tkazgich (Si ga o‘xshash)', p: { epsInf: 1, E0: 4.2, f: 10.7, gamma: 0.8, Ep: 0, G: 0.05 }, note: 'Bitta Lorentz ossilyatori ε(0) ≈ 11,7 ni beradi, lekin real Si spektridagi E₁, E₂ cho‘qqilari va bilvosita yutilish chegarasini qaytarmaydi.' },
  diel: { label: 'Dielektrik (SiO₂ ga o‘xshash)', p: { epsInf: 1, E0: 10.5, f: 1.1, gamma: 0.1, Ep: 0, G: 0.05 }, note: 'Ko‘rinadigan sohada n ≈ 1,46. Lorentz egri chizig‘ining dumlari tufayli shaffoflik sohasida ham kichik soxta yutilish chiqadi — real SiO₂ da u amalda nolga teng. Real SiO₂ da IQ fonon cho‘qqilari ham bor (modelda yo‘q).' },
  metal: { label: 'Metall (Al ga o‘xshash, Drude)', p: { epsInf: 1, E0: 1.5, f: 0, gamma: 0.3, Ep: 15, G: 0.08 }, note: 'Erkin elektron plazma energiyasi ħω_p ≈ 15 eV, ħΓ ≈ 0,08 eV. Real Al da 1,5 eV atrofida tasmalararo yutilish bor (modelda yo‘q).' },
  doped: { label: 'Legirlangan yarimo‘tkazgich (Drude + Lorentz)', p: { epsInf: 1, E0: 4.2, f: 10.7, gamma: 0.8, Ep: 0.35, G: 0.03 }, note: 'Erkin tashuvchilar IQ sohada qaytarish va yutilishni oshiradi (plazma qirrasi). Ep qiymati shartli — n ≈ 10²⁰ sm⁻³ tartibiga mos.' },
};

const Es = Array.from({ length: 360 }, (_, i) => 0.05 * Math.pow(12 / 0.05, i / 359));
const xT = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
const xF = (v: number) => fmt(v, v < 0.1 ? 2 : v < 1 ? 1 : 0);

export function ConstantsTab() {
  const [pr, setPr] = useState<Preset>('semi');
  const [p, setP] = useState<DielParams>(PRESETS.semi.p);
  const [dExp, setDExp] = useState(0); // log10(d, μm)
  const [Eprobe, setEprobe] = useState(2);
  const set = (k: keyof DielParams) => (v: number) => setP((x) => ({ ...x, [k]: v }));
  const choose = (x: Preset) => {
    setPr(x);
    setP(PRESETS[x].p);
  };
  const d = Math.pow(10, dExp); // μm
  const rows = useMemo(
    () =>
      Es.map((E) => {
        const [e1, e2] = epsilon(E, p);
        const [n, k] = nk(e1, e2);
        const R = reflect(n, k);
        const a = alphaOf(k, E);
        const s = slab(R, a, d * 1e-4);
        return { E, e1, e2, n, k, R, a, s, sig: sigmaOf(e2, E) };
      }),
    [p, d],
  );
  const S = (f: (r: (typeof rows)[number]) => number, name: string, color: string, dash = false): Series => ({ pts: rows.map((r) => ({ x: r.E, y: f(r) })), name, color, dash });
  const areas = bandAreas(0.05, 12);
  const common = { xLabel: 'E, eV', xLog: true, xDomain: [0.05, 12] as [number, number], xTicks: xT, xFmt: xF, areas, h: 240, tip: true };
  const pr0 = useMemo(() => {
    const [e1, e2] = epsilon(Eprobe, p);
    const [n, k] = nk(e1, e2);
    const R = reflect(n, k);
    const a = alphaOf(k, Eprobe);
    return { e1, e2, n, k, R, a, s: slab(R, a, d * 1e-4), sig: sigmaOf(e2, Eprobe) };
  }, [Eprobe, p, d]);
  return (
    <div className="space-y-4">
      <Card title="Dielektrik funksiya modeli">
        <Seg<Preset> opts={(Object.keys(PRESETS) as Preset[]).map((k) => [k, PRESETS[k].label] as [Preset, string])} v={pr} set={choose} />
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 xl:grid-cols-4">
          <Range label="ε∞" v={p.epsInf} set={set('epsInf')} min={1} max={6} step={0.1} text={fmt(p.epsInf, 1)} />
          <Range label="Lorentz: E₀, eV" v={p.E0} set={set('E0')} min={0.5} max={11} step={0.1} text={fmt(p.E0, 1)} />
          <Range label="Lorentz: kuch f" v={p.f} set={set('f')} min={0} max={15} step={0.1} text={fmt(p.f, 1)} />
          <Range label="Lorentz: so‘nish γ, eV" v={p.gamma} set={set('gamma')} min={0.05} max={3} step={0.05} text={fmt(p.gamma, 2)} />
          <Range label="Drude: ħω_p, eV" v={p.Ep} set={set('Ep')} min={0} max={16} step={0.05} text={fmt(p.Ep, 2)} />
          <Range label="Drude: ħΓ, eV" v={p.G} set={set('G')} min={0.005} max={1} step={0.005} text={fmt(p.G, 3)} />
          <Range label="Plastinka qalinligi d" v={dExp} set={setDExp} min={-2} max={3} step={0.05} text={d < 1 ? `${fmt(d * 1000, 0)} nm` : `${fmt(d, d < 10 ? 1 : 0)} μm`} />
        </div>
        <Tex block>{String.raw`\varepsilon(E)=\varepsilon_\infty+\frac{f E_0^2}{E_0^2-E^2-i\gamma E}-\frac{(\hbar\omega_p)^2}{E^2+i\hbar\Gamma E},\qquad \tilde n=n+ik=\sqrt{\varepsilon}`}</Tex>
        <Note>{PRESETS[pr].note} Model Kramers–Kronig munosabatlarini qanoatlantiradi, ya’ni ε₁ va ε₂ o‘zaro izchil; ammo bu aniq materialning tajriba spektri emas.</Note>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Dielektrik funksiya ε₁, ε₂">
          <Plot {...common} series={[S((r) => r.e1, 'ε₁', C1), S((r) => r.e2, 'ε₂', C3)]} yLabel="ε" refY={[{ v: 0 }]} yDomain={[-20, 30]} />
        </Card>
        <Card title="Sindirish ko‘rsatkichi n va so‘nish koeffitsiyenti k">
          <Plot {...common} series={[S((r) => r.n, 'n', C1), S((r) => r.k, 'k', C3)]} yLabel="n, k" yDomain={[0, 8]} />
        </Card>
        <Card title="Qaytarish, o‘tkazish va yutilish (plastinka)">
          <Plot {...common} series={[S((r) => r.s.R, 'R', C2), S((r) => r.s.T, 'T', C1), S((r) => r.s.A, 'A = 1 − R − T', C5), S((r) => r.R, 'R (bitta sirt)', C2, true)]} yLabel="ulush" yDomain={[0, 1]} />
        </Card>
        <Card title="Yutilish koeffitsiyenti α va optik o‘tkazuvchanlik σ₁">
          <Plot {...common} series={[S((r) => Math.max(1, r.a), 'α, sm⁻¹', C5)]} yLabel="α, sm⁻¹" yLog yDomain={[1, 1e7]} yTicks={[1, 1e2, 1e4, 1e6]} yFmt={(v) => fmtSci(v, 0).replace('1 × ', '')} />
          <Plot {...common} series={[S((r) => r.sig, 'σ₁, S/sm', C4)]} yLabel="σ₁, S/sm" yFmt={(v) => (Math.abs(v) >= 1000 ? fmtSci(v, 0) : fmt(v, 0))} />
        </Card>
      </div>
      <Card title="Tanlangan energiyadagi qiymatlar">
        <Range label="Foton energiyasi E" v={Eprobe} set={setEprobe} min={0.05} max={12} step={0.01} text={`${fmt(Eprobe, 2)} eV · λ = ${fmt(HC / Eprobe, 0)} nm · ${bandOf(Eprobe).name}`} />
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          <KV k="ε₁ / ε₂" v={`${fmt(pr0.e1, 3)} / ${fmt(pr0.e2, 3)}`} />
          <KV k="n / k" v={`${fmt(pr0.n, 3)} / ${fmt(pr0.k, 4)}`} />
          <KV k="R (bitta sirt)" v={fmt(pr0.R, 3)} />
          <KV k="α" v={`${fmtSci(pr0.a, 2)} sm⁻¹`} />
          <KV k="Kirish chuqurligi 1/α" v={pr0.a > 0 ? (1e4 / pr0.a < 1 ? `${fmt(1e7 / pr0.a, 1)} nm` : `${fmtSci(1e4 / pr0.a, 2)} μm`) : '∞'} />
          <KV k="σ₁" v={`${fmtSci(pr0.sig, 2)} S/sm`} />
          <KV k="Plastinka: T / R / A" v={`${fmt(pr0.s.T, 3)} / ${fmt(pr0.s.R, 3)} / ${fmt(pr0.s.A, 3)}`} />
        </div>
        <Note>Formulalar: R = [(n − 1)² + k²]/[(n + 1)² + k²], α = 4πk/λ, σ₁ = ε₀ωε₂. Plastinkada ko‘p karrali aks etishlar kogerent bo‘lmagan holda (interferensiyasiz) hisoblangan.</Note>
      </Card>
    </div>
  );
}
/* ---------- Yutilish chegarasi, Tauc tahlili, eksitonlar ---------- */
const EDGE_MATS = SEMICONDUCTORS.filter((m) => m.v.eg != null);

export function MatSel({ v, set }: { v: string; set: (x: string) => void }) {
  return <Seg<string> opts={EDGE_MATS.map((m) => [m.id, m.formula] as [string, string])} v={v} set={set} />;
}

export function EdgeTab() {
  const [id, setId] = useState('gaas');
  const [T, setT] = useState(300);
  const m = EDGE_MATS.find((x) => x.id === id)!;
  const { eg, model } = egAt(m, T);
  const direct = m.gap === 'to‘g‘ri';
  const r = direct ? 0.5 : 2;
  const A = direct ? 5e4 : 1e4;
  const Eu = direct ? 0.01 : 0.02;
  const lo = eg - 0.25;
  const hi = eg + 0.8;
  const xs = useMemo(() => Array.from({ length: 300 }, (_, i) => lo + ((hi - lo) * i) / 299), [lo, hi]);
  const al = xs.map((E) => ({ x: E, y: Math.max(1, edgeAlpha(E, eg, r, A, Eu)) }));
  const tauc = xs.map((E) => ({ x: E, y: Math.pow(edgeAlpha(E, eg, r, A, Eu) * E, 1 / r) }));
  const fitPts = tauc.filter((p) => p.x > eg + 0.05 && p.x < eg + 0.35);
  const fit = linfit(fitPts);
  const egFit = -fit.a / fit.b;
  const ymax = Math.max(...tauc.map((p) => p.y));
  const ex = EXCITONS.find((e) => e.m === m.formula);
  const mu = m.v.me && m.v.mh ? (m.v.me * m.v.mh) / (m.v.me + m.v.mh) : null;
  const ryH = mu && m.v.eps ? (13.606 * mu) / m.v.eps ** 2 : null;
  return (
    <div className="space-y-4">
      <Card title="Optik energetik tirqish va yutilish chegarasi">
        <MatSel v={id} set={setId} />
        <Range label="Harorat T, K" v={T} set={setT} min={4} max={600} step={1} text={`${T} K`} />
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          <KV k="Eg(T)" v={`${fmt(eg, 3)} eV${model ? ' (Varshni modeli)' : ' (faqat 300 K qiymati)'}`} />
          <KV k="Tirqish turi" v={m.gap} />
          <KV k="Yutilish chegarasi λ = hc/Eg" v={`${fmt(HC / eg, 0)} nm · ${bandOf(eg).name}`} />
          <KV k="Tauc ekstrapolyatsiyasi natijasi" v={`${fmt(egFit, 3)} eV`} />
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <Plot series={[{ pts: al, name: 'α(E), model', color: C5 }]} xLabel="E, eV" yLabel="α, sm⁻¹" yLog yDomain={[1, 1e6]} yTicks={[1, 1e2, 1e4, 1e6]} yFmt={(v) => fmtSci(v, 0).replace('1 × ', '')} refX={[{ v: eg, label: 'Eg' }]} areas={bandAreas(lo, hi)} legend={false} tip />
          <Plot
            series={[
              { pts: tauc, name: direct ? '(αE)²' : '(αE)^½', color: C1 },
              { pts: [{ x: egFit, y: 0 }, { x: eg + 0.5, y: fit.a + fit.b * (eg + 0.5) }], name: 'Chiziqli ekstrapolyatsiya', color: C3, dash: true },
            ]}
            xLabel="E, eV"
            yLabel={direct ? '(αE)², nisbiy' : '(αE)^½, nisbiy'}
            yDomain={[0, ymax]}
            yFmt={(v) => fmtSci(v, 0)}
            refX={[{ v: eg }]}
          />
        </div>
        <Tex block>{String.raw`\alpha(E)\,E=A\,(E-E_g)^{r},\qquad r=\tfrac12\ \text{(to‘g‘ri)},\quad r=2\ \text{(bilvosita)};\qquad E<E_g:\ \alpha\propto e^{(E-E_g)/E_U}`}</Tex>
        <Note>
          Sxematik model: A va Urbax energiyasi E_U tipik tartibda tanlangan (to‘g‘ri tirqish: A = 5·10⁴, E_U = 10 meV; bilvosita: A = 10⁴, E_U = 20 meV), shuning uchun α ning mutlaq qiymati
          taxminiy. Bilvosita o‘tishdagi fonon yutilishi/chiqarilishi tarmoqlari alohida ko‘rsatilmagan. Eg(T) — Varshni parametrlari «Yarimo‘tkazgichlar» bo‘limidagi manbalardan.
        </Note>
      </Card>
      <ExcitonCard ry={ex?.eb ?? null} name={m.formula} ryH={ryH} />
    </div>
  );
}

function ExcitonCard({ ry, name, ryH }: { ry: number | null; name: string; ryH: number | null }) {
  const [sig, setSig] = useState(0.15);
  const data = useMemo(() => elliott(Array.from({ length: 330 }, (_, i) => -3 + (13 * i) / 329), 0, 1, sig), [sig]);
  return (
    <Card title="Eksitonlar — Elliott nazariyasi">
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div>
          <Plot
            series={[
              { pts: data.map((d) => ({ x: d.E, y: d.total })), name: 'Elliott (eksitonlar bilan)', color: C1 },
              { pts: data.map((d) => ({ x: d.E, y: d.free })), name: 'Kulon ta’sirisiz', color: 'rgb(var(--muted))', dash: true },
            ]}
            xLabel="(E − Eg) / R*"
            yLabel="α, nisbiy"
            xDomain={[-3, 10]}
            yDomain={[0, Math.ceil(Math.max(...data.map((d) => d.total)) * 1.05)]}
            refX={[{ v: -1, label: 'n = 1' }, { v: -0.25, label: '2' }, { v: 0, label: 'Eg' }]}
            tip
          />
          <Range label="Kengayish σ / R*" v={sig} set={setSig} min={0.03} max={1.5} step={0.01} text={fmt(sig, 2)} />
        </div>
        <div>
          <Tex block>{String.raw`E_n=E_g-\frac{R^*}{n^2},\qquad R^*=\frac{\mu}{m_0\varepsilon^2}\cdot 13{,}6\ \text{eV}`}</Tex>
          <KV k={`${name}: R* (tajriba)`} v={ry != null ? `${fmt(ry, 1)} meV` : 'Ma’lumot mavjud emas'} />
          <KV k={`${name}: vodorodsimon baho`} v={ryH != null ? `${fmt(ryH * 1000, 1)} meV · Taxminiy qiymat` : 'Ma’lumot mavjud emas'} />
          <KV k="Xona harorati kT" v="25,9 meV" />
          <Note>
            Kengayish R* dan katta bo‘lsa, eksiton cho‘qqilari yo‘qoladi, lekin kontinuum Sommerfeld ko‘paytuvchisi tufayli kuchaygan bo‘lib qoladi. Vodorodsimon baho holatlar zichligi
            massalaridan (vodiylar soni va anizotropiya hisobga olingan) olingan, shuning uchun bilvosita yarimo‘tkazgichlar uchun noaniq.
          </Note>
        </div>
      </div>
      <table className="mt-3 w-full text-left text-xs">
        <thead className="text-muted">
          <tr>
            <th className="py-1">Material</th>
            <th>R*, meV</th>
            <th>Izoh</th>
          </tr>
        </thead>
        <tbody>
          {EXCITONS.map((e) => (
            <tr key={e.m} className="border-t border-line/40">
              <td className="py-1">{e.m}</td>
              <td className="font-mono">
                {e.approx ? '≈ ' : ''}
                {fmt(e.eb, e.eb < 10 ? 2 : 0)}
              </td>
              <td>{[e.note, e.approx ? 'Taxminiy qiymat' : ''].filter(Boolean).join(' · ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Src>{EXC_SRC}</Src>
    </Card>
  );
}
