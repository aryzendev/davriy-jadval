import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ATOM_COLORS, CRYSTALS } from '../data/crystals';
import { BY_SYMBOL } from '../data/elements';
import { analyze, buildAtoms, dSpacing, findBonds, latticeVectors, neighborsOf, norm, planePolygon, planeRange, sub, type V3 } from '../lib/crystal';
import { fmt } from '../lib/format';
import { useSettings } from '../state/settings';
import { Tex } from '../components/Tex';
import type { PlaneSpec } from '../components/crystal/CrystalScene';

const CrystalScene = lazy(() => import('../components/crystal/CrystalScene').then((m) => ({ default: m.CrystalScene })));

const CU_KALPHA = 1.5406; // Å
const PRESET_PLANES: Array<{ hkl: V3; color: string }> = [
  { hkl: [1, 0, 0], color: '#ff922b' },
  { hkl: [1, 1, 0], color: '#51cf66' },
  { hkl: [1, 1, 1], color: '#cc5de8' },
];

const BAR = String.fromCharCode(0x304); // ustki chiziq (manfiy indeks)
const hklLabel = (h: V3) => '(' + h.map((x) => (x < 0 ? String(-x) + BAR : String(x))).join('') + ')';

function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-3 py-1 text-sm ${disabled ? 'opacity-50' : ''}`}>
      <span className="text-ink/90">{label}</span>
      <input type="checkbox" disabled={disabled} checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
    </label>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-line/40 pt-3 first:border-0 first:pt-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </div>
  );
}

function Row({ k, children }: { k: ReactNode; children: ReactNode }) {
  return (
    <div className="kv-row">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-mono">{children}</dd>
    </div>
  );
}

/** Tuzilma omili |F(hkl)|, atom sochilish omili f ≈ Z (taxminiy — faqat so‘nish qoidalari uchun). */
function structureFactor(basis: Array<{ el: string; f: V3 }>, hkl: V3): number {
  let re = 0;
  let im = 0;
  for (const b of basis) {
    const Z = BY_SYMBOL.get(b.el)?.z ?? 1;
    const ph = 2 * Math.PI * (hkl[0] * b.f[0] + hkl[1] * b.f[1] + hkl[2] * b.f[2]);
    re += Z * Math.cos(ph);
    im += Z * Math.sin(ph);
  }
  return Math.hypot(re, im);
}

export function CrystalPage() {
  const [params, setParams] = useSearchParams();
  const cs = CRYSTALS.find((c) => c.id === params.get('s')) ?? CRYSTALS.find((c) => c.id === 'si')!;
  const { settings } = useSettings();

  const [n, setN] = useState<V3>([1, 1, 1]);
  const [boundary, setBoundary] = useState(true);
  const [showBonds, setShowBonds] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showCell, setShowCell] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [planeOn, setPlaneOn] = useState<boolean[]>([false, false, false]);
  const [custom, setCustom] = useState<V3>([2, 1, 0]);
  const [customOn, setCustomOn] = useState(false);
  const [family, setFamily] = useState(false);
  const [vibration, setVibration] = useState(0);
  const [scale, setScale] = useState(0.45);
  const [hardSphere, setHardSphere] = useState(false);
  const [strain, setStrain] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const sceneBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelected(null);
    setStrain(0);
    setHardSphere(false);
    setN(cs.twoD ? [3, 3, 1] : [1, 1, 1]);
  }, [cs.id, cs.twoD]);

  const [nx, ny, nz0] = n;
  const nz = cs.twoD ? 1 : nz0;
  const nEff = useMemo<V3>(() => [nx, ny, nz], [nx, ny, nz]);
  const L = useMemo(() => latticeVectors(cs, strain / 100), [cs, strain]);
  const L0 = useMemo(() => latticeVectors(cs, 0), [cs]);
  const info = useMemo(() => analyze(cs, L, (el) => BY_SYMBOL.get(el)?.mass), [cs, L]);
  const atoms = useMemo(() => buildAtoms(cs, L, nEff, boundary), [cs, L, nEff, boundary]);
  const bonds = useMemo(() => (showBonds ? findBonds(atoms, info.bondCut) : []), [atoms, info.bondCut, showBonds]);

  // atomlar ro‘yxati o‘zgarsa, tanlangan indeks eskiradi
  useEffect(() => setSelected(null), [atoms.length]);

  const radiusOf = useCallback(
    (el: string) => {
      if (hardSphere && cs.monatomic) return info.dnn / 2;
      const cov = BY_SYMBOL.get(el)?.covalent ?? 120;
      return (cov / 100) * scale;
    },
    [hardSphere, cs.monatomic, info.dnn, scale],
  );

  const activePlanes = useMemo(() => {
    const list: Array<{ hkl: V3; color: string }> = [];
    PRESET_PLANES.forEach((p, i) => {
      if (planeOn[i]) list.push(p);
    });
    if (customOn && custom.some((x) => x !== 0)) list.push({ hkl: custom, color: '#ffd43b' });
    // 2D qatlamda faqat (hk0) tekisliklar fizik ma’noga ega
    return cs.twoD ? list.filter((p) => p.hkl[2] === 0) : list;
  }, [planeOn, customOn, custom, cs.twoD]);

  const planeSpecs: PlaneSpec[] = useMemo(
    () =>
      activePlanes.map((p) => {
        const box: V3 = family ? nEff : [1, 1, 1];
        const [lo, hi] = planeRange(p.hkl, box);
        const ms: number[] = [];
        if (family) {
          for (let m = lo; m <= hi && ms.length < 40; m++) ms.push(m);
        } else {
          ms.push(hi >= 1 ? 1 : lo <= -1 ? -1 : 0);
        }
        const polys = ms.map((m) => planePolygon(L, p.hkl, m, box)).filter((x) => x.length >= 3);
        return { key: hklLabel(p.hkl), polys, color: p.color };
      }),
    [activePlanes, family, L, nEff],
  );

  const sel = selected !== null ? atoms[selected] ?? null : null;
  const selNeighbors = useMemo(() => {
    if (!sel) return [];
    const list = neighborsOf(cs, L, sel.basisIndex, info.dnn * 1.95);
    const shells: Array<{ d: number; items: Map<string, number> }> = [];
    for (const nb of list) {
      let s = shells.find((x) => Math.abs(x.d - nb.d) < 0.01);
      if (!s) {
        s = { d: nb.d, items: new Map() };
        shells.push(s);
      }
      s.items.set(nb.el, (s.items.get(nb.el) ?? 0) + 1);
    }
    return shells.slice(0, 3);
  }, [sel, cs, L, info.dnn]);
  const highlight = useMemo(() => {
    if (!sel) return [];
    const res: number[] = [];
    atoms.forEach((a, i) => {
      const d = norm(sub(a.p, sel.p));
      if (d > 1e-3 && d <= info.bondCut) res.push(i);
    });
    return res;
  }, [sel, atoms, info.bondCut]);

  const savePng = () => {
    const canvas = sceneBox.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `kristall-${cs.id}.png`;
    a.click();
  };

  const species = [...new Set(cs.basis.map((b) => b.el))];
  const isHex = cs.lattice === 'hex';
  const mb = (h: V3) => `(${h[0]} ${h[1]} ${-(h[0] + h[1])} ${h[2]})`;
  const zSum = cs.basis.reduce((a, b) => a + (BY_SYMBOL.get(b.el)?.z ?? 1), 0);

  const braggRows = [...PRESET_PLANES.map((p) => p.hkl), ...(customOn ? [custom] : []), [2, 0, 0] as V3, [2, 2, 0] as V3, [3, 1, 1] as V3]
    .filter((h, i, arr) => arr.findIndex((x) => x.join() === h.join()) === i && h.some((x) => x !== 0))
    .filter((h) => !(cs.twoD && h[2] !== 0));

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Kristall panjaralarining 3D laboratoriyasi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Tuzilmani tanlang, uni aylantiring va kattalashtiring. Atomni bosing — uning koordinatalari va koordinatsion muhiti ko‘rsatiladi.
        </p>
      </header>

      <div className="space-y-2">
        {(['prototip', 'material'] as const).map((g) => (
          <div key={g} className="flex flex-wrap items-center gap-1.5">
            <span className="w-28 text-xs text-muted">{g === 'prototip' ? 'Tuzilma turlari' : 'Materiallar'}</span>
            {CRYSTALS.filter((c) => c.group === g).map((c) => (
              <button key={c.id} onClick={() => setParams({ s: c.id })} className={`btn px-2.5 py-1.5 text-xs ${c.id === cs.id ? 'btn-active' : ''}`} title={c.formula}>
                {c.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div ref={sceneBox} className="glass relative h-[64vh] min-h-[440px] overflow-hidden p-0">
          <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">3D sahna yuklanmoqda…</div>}>
            <CrystalScene
              atoms={atoms}
              bonds={bonds}
              L={L}
              n={nEff}
              radiusOf={radiusOf}
              showBonds={showBonds}
              showLabels={showLabels}
              showCell={showCell}
              showVectors={showVectors}
              planes={planeSpecs}
              vibration={vibration}
              selected={selected}
              highlight={highlight}
              onSelect={setSelected}
              autoRotate={autoRotate}
              resetKey={resetKey}
              dark={settings.theme === 'dark'}
            />
          </Suspense>

          <div className="pointer-events-none absolute left-3 top-3 space-y-2 text-xs">
            <div className="glass px-3 py-2">
              <div className="font-display text-base font-semibold">
                {cs.name} <span className="font-mono text-sm text-accent">{cs.formula}</span>
              </div>
              <div className="text-muted">
                {cs.spaceGroup} (№ {cs.spaceGroupNo}) · {atoms.length} atom
              </div>
            </div>
            <div className="glass flex flex-wrap gap-2 px-3 py-1.5">
              {species.map((el) => (
                <span key={el} className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: ATOM_COLORS[el] ?? '#ccc' }} />
                  {el}
                </span>
              ))}
            </div>
          </div>

          {sel && (
            <div className="glass absolute right-3 top-3 w-64 p-3 text-xs">
              <div className="mb-1 flex items-center justify-between">
                <b className="text-sm">
                  {BY_SYMBOL.get(sel.el)?.name} ({sel.el})
                </b>
                <button className="text-muted hover:text-ink" onClick={() => setSelected(null)} aria-label="Yopish">
                  ✕
                </button>
              </div>
              <div className="text-muted">Bazisdagi kasr koordinatalar:</div>
              <div className="font-mono">({cs.basis[sel.basisIndex].f.map((v) => fmt(v, 4)).join('; ')})</div>
              <div className="mt-1 text-muted">Dekart koordinatalar, Å:</div>
              <div className="font-mono">({sel.p.map((v) => fmt(v, 3)).join('; ')})</div>
              <div className="mt-2 text-muted">Koordinatsion muhit (cheksiz kristall):</div>
              <ul className="font-mono">
                {selNeighbors.map((s, i) => (
                  <li key={i}>
                    {i + 1}-sfera: {[...s.items.entries()].map(([e, c]) => `${c}×${e}`).join(' + ')} — {fmt(s.d, 3)} Å
                  </li>
                ))}
              </ul>
              <div className="mt-1 text-[10px] text-muted">Moviy halqa — sahnada ko‘rinib turgan eng yaqin qo‘shnilar.</div>
            </div>
          )}

          <div className="absolute bottom-3 right-3 flex gap-1.5">
            <button className="btn px-2.5 py-1.5 text-xs" onClick={() => setResetKey((k) => k + 1)}>
              Ko‘rinishni tiklash
            </button>
            <button className="btn px-2.5 py-1.5 text-xs" onClick={savePng}>
              PNG saqlash
            </button>
          </div>
        </div>

        <aside className="glass space-y-3 p-4 lg:max-h-[64vh] lg:overflow-y-auto">
          <Panel title="Ko‘rinish">
            <Toggle label="Kimyoviy bog‘lar" value={showBonds} onChange={setShowBonds} />
            <Toggle label="Elementar yacheyka chegaralari" value={showCell} onChange={setShowCell} />
            <Toggle label="Panjara vektorlari a, b, c" value={showVectors} onChange={setShowVectors} />
            <Toggle label={`Atom nomlari${atoms.length > 160 ? ' (≤ 160 atom)' : ''}`} value={showLabels} onChange={setShowLabels} disabled={atoms.length > 160} />
            <Toggle label="Chegaradagi atomlarni takrorlash" value={boundary} onChange={setBoundary} />
            <Toggle label="Avtomatik aylantirish" value={autoRotate} onChange={setAutoRotate} />
          </Panel>

          <Panel title="Superyacheyka">
            <div className="grid grid-cols-3 gap-2">
              {(['x', 'y', 'z'] as const).map((ax, i) => (
                <label key={ax} className="text-xs text-muted">
                  n<sub>{ax}</sub>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={nEff[i]}
                    disabled={cs.twoD && i === 2}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(5, Number(e.target.value) || 1));
                      setN((p) => p.map((x, k) => (k === i ? v : x)) as V3);
                    }}
                    className="mt-0.5 w-full rounded-md border border-line/70 bg-bg2 px-2 py-1 font-mono text-sm text-ink"
                  />
                </label>
              ))}
            </div>
          </Panel>

          <Panel title="Atomlar o‘lchami">
            {cs.monatomic && <Toggle label="Qattiq sharlar modeli (r = d/2)" value={hardSphere} onChange={setHardSphere} />}
            <label className={`block text-sm ${hardSphere && cs.monatomic ? 'opacity-50' : ''}`}>
              Kovalent radiusga nisbatan: <b className="font-mono">{Math.round(scale * 100)} %</b>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={scale}
                disabled={hardSphere && cs.monatomic}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full accent-[rgb(var(--accent))]"
              />
            </label>
          </Panel>

          <Panel title="Kristall o‘lchamlarini o‘zgartirish">
            <label className="block text-sm">
              Izotrop deformatsiya:{' '}
              <b className="font-mono">
                {strain > 0 ? '+' : ''}
                {fmt(strain, 1)} %
              </b>
              <input type="range" min={-5} max={5} step={0.5} value={strain} onChange={(e) => setStrain(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
            </label>
            <p className="text-[11px] text-muted">Barcha panjara doimiylari bir xil nisbatda o‘zgaradi (gidrostatik siqilish yoki cho‘zilish modeli).</p>
          </Panel>

          <Panel title="Atomlarning tebranishi">
            <label className="block text-sm">
              Amplituda: <b className="font-mono">{fmt(vibration, 2)} Å</b>
              <input type="range" min={0} max={0.3} step={0.02} value={vibration} onChange={(e) => setVibration(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
            </label>
            <p className="text-[11px] text-muted">
              Sxematik tasvir: har bir atom muvozanat holati atrofida tasodifiy fazada tebranadi. Bu fonon modalarining hisobi emas.
            </p>
          </Panel>

          <Panel title="Kristallografik tekisliklar">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_PLANES.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setPlaneOn((v) => v.map((x, k) => (k === i ? !x : x)))}
                  className={`btn px-2.5 py-1 font-mono text-xs ${planeOn[i] ? 'btn-active' : ''}`}
                  style={planeOn[i] ? { borderColor: p.color, color: p.color } : undefined}
                >
                  {hklLabel(p.hkl)}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <input type="checkbox" checked={customOn} onChange={(e) => setCustomOn(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" aria-label="Ixtiyoriy tekislikni ko‘rsatish" />
              <span className="text-sm">Ixtiyoriy (h k l):</span>
              {custom.map((v, i) => (
                <input
                  key={i}
                  type="number"
                  min={-4}
                  max={4}
                  value={v}
                  aria-label={['h', 'k', 'l'][i]}
                  onChange={(e) => {
                    const x = Math.max(-4, Math.min(4, Math.round(Number(e.target.value) || 0)));
                    setCustom((p) => p.map((y, k) => (k === i ? x : y)) as V3);
                    setCustomOn(true);
                  }}
                  className="w-12 rounded-md border border-line/70 bg-bg2 px-1.5 py-0.5 text-center font-mono text-sm"
                />
              ))}
            </div>
            <Toggle label="Parallel tekisliklar oilasi" value={family} onChange={setFamily} />
            {cs.twoD && <p className="text-[11px] text-muted">Bir atom qalinlikdagi qatlamda faqat (hk0) tekisliklar (qatlamga perpendikulyar) ko‘rsatiladi.</p>}
          </Panel>
        </aside>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass p-5">
          <h2 className="h-section mb-1">
            {cs.name} — {cs.formula}
          </h2>
          <p className="mb-3 text-sm text-muted">{cs.description}</p>
          <dl>
            <Row k="Kristall tizimi">{cs.system}</Row>
            <Row k="Bravais panjarasi">{cs.bravais}</Row>
            <Row k="Fazoviy guruh">
              {cs.spaceGroup} (№ {cs.spaceGroupNo})
            </Row>
            <Row k="Panjara doimiylari a, b, c">
              {fmt(L.a, 4)}; {fmt(L.b, 4)}; {cs.twoD ? `${fmt(L.c, 2)} (qatlamlararo, 2D)` : fmt(L.c, 4)} Å
            </Row>
            <Row k="Burchaklar α, β, γ">
              {L.alpha}°; {L.beta}°; {L.gamma}°
            </Row>
            {isHex && !cs.twoD && <Row k="c/a nisbati">{fmt(L.c / L.a, 4)}</Row>}
            <Row k="Elementar yacheyka hajmi">{cs.twoD ? <span className="font-sans text-xs text-muted">Ma’lumot mavjud emas (2D)</span> : `${fmt(L.volume, 3)} Å³`}</Row>
            <Row k="Yacheykadagi atomlar">
              {info.atomsPerCell} ({info.formulaUnits})
            </Row>
            <Row k="Koordinatsion son">{info.coordination.map((c) => `${c.el}: ${c.cn}`).join(', ')}</Row>
            <Row k="Eng yaqin qo‘shnilar masofasi">{fmt(info.dnn, 4)} Å</Row>
            <Row k="Joylashish koeffitsiyenti">
              {info.packing !== null ? (
                fmt(info.packing, 4)
              ) : (
                <span className="font-sans text-xs text-muted">Ma’lumot mavjud emas — ko‘p atomli tuzilmada atom radiuslari tanloviga bog‘liq</span>
              )}
            </Row>
            <Row k="Zichlik (hisoblangan)">
              {info.density !== null ? `${fmt(info.density, 4)} g/sm³` : <span className="font-sans text-xs text-muted">Ma’lumot mavjud emas</span>}
            </Row>
            <Row k="Harorat / manba">
              <span className="font-sans text-xs">
                {cs.temp}; {cs.source}
              </span>
            </Row>
          </dl>
          {strain !== 0 && (
            <p className="mt-2 rounded-lg border border-violet/50 bg-violet/10 p-2 text-xs">
              Deformatsiya qo‘llangan ({strain > 0 ? '+' : ''}
              {fmt(strain, 1)} %): yuqoridagi qiymatlar o‘zgartirilgan panjara uchun. Eksperimental qiymat: a = {fmt(L0.a, 4)} Å
              {isHex ? `, c = ${fmt(L0.c, 4)} Å` : ''}.
            </p>
          )}
          <p className="mt-3 text-xs text-muted">{cs.prototypeNote}</p>

          <h3 className="mb-2 mt-4 text-sm font-semibold">Bazis atomlarining kasr koordinatalari</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-3 font-sans font-medium">№</th>
                  <th className="py-1 pr-3 font-sans font-medium">Atom</th>
                  <th className="py-1 pr-3 font-sans font-medium">x</th>
                  <th className="py-1 pr-3 font-sans font-medium">y</th>
                  <th className="py-1 pr-3 font-sans font-medium">z</th>
                </tr>
              </thead>
              <tbody>
                {cs.basis.map((b, i) => (
                  <tr key={i} className="border-t border-line/30">
                    <td className="py-1 pr-3">{i + 1}</td>
                    <td className="py-1 pr-3" style={{ color: ATOM_COLORS[b.el] }}>
                      {b.el}
                    </td>
                    {b.f.map((v, k) => (
                      <td key={k} className="py-1 pr-3">
                        {fmt(v, 4)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="glass p-5 text-sm leading-relaxed">
          <h2 className="h-section mb-2">Miller indekslari va tekisliklararo masofa</h2>
          <p>
            Kristallografik tekislik <Tex>{'(hkl)'}</Tex> panjara o‘qlarini <Tex>{'a/h,\\ b/k,\\ c/l'}</Tex> nuqtalarda kesib o‘tadi. Parallel
            tekisliklar oilasi orasidagi masofa teskari panjara vektori orqali aniqlanadi:
          </p>
          <Tex block>{'d_{hkl}=\\frac{1}{|\\mathbf G_{hkl}|},\\quad \\mathbf G_{hkl}=h\\mathbf b_1+k\\mathbf b_2+l\\mathbf b_3,\\quad \\mathbf b_i\\cdot\\mathbf a_j=\\delta_{ij}'}</Tex>
          <p className="text-muted">
            Kubik panjara uchun <Tex>{'d_{hkl}=a/\\sqrt{h^2+k^2+l^2}'}</Tex>. Geksagonal panjarada to‘rt indeksli Miller–Brave belgisi{' '}
            <Tex>{'(hkil),\\ i=-(h+k)'}</Tex> ham ishlatiladi.
          </p>

          <h3 className="mb-2 mt-4 text-sm font-semibold">Vulf–Bregg sharti (Cu Kα, λ = 1,5406 Å)</h3>
          <Tex block>{'2d_{hkl}\\sin\\theta=n\\lambda'}</Tex>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-2 font-medium">(hkl)</th>
                  {isHex && <th className="py-1 pr-2 font-medium">(hkil)</th>}
                  <th className="py-1 pr-2 font-medium">d, Å</th>
                  <th className="py-1 pr-2 font-medium">2θ, °</th>
                  <th className="py-1 font-medium">Aks etish</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {braggRows.map((h) => {
                  const d = dSpacing(L, h[0], h[1], h[2]);
                  const s = CU_KALPHA / (2 * d);
                  const forbidden = structureFactor(cs.basis, h) / zSum < 1e-6;
                  return (
                    <tr key={h.join()} className="border-t border-line/30">
                      <td className="py-1 pr-2">{hklLabel(h)}</td>
                      {isHex && <td className="py-1 pr-2">{mb(h)}</td>}
                      <td className="py-1 pr-2">{fmt(d, 4)}</td>
                      <td className="py-1 pr-2">{s <= 1 ? fmt((2 * Math.asin(s) * 180) / Math.PI, 2) : '—'}</td>
                      <td className="py-1 font-sans">
                        {forbidden ? <span className="text-violet">so‘nadi (F = 0)</span> : <span className="text-accent">ruxsat etilgan</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">
            «So‘nadi» — tuzilma omili <Tex>{'F_{hkl}=\\sum_j f_j e^{2\\pi i(hx_j+ky_j+lz_j)}'}</Tex> nolga teng: bazis atomlaridan sochilgan to‘lqinlar
            o‘zaro so‘nadi (masalan, YMK va olmos tuzilmalarida (100) aks etishi kuzatilmaydi). Hisobda atom sochilish omili <Tex>{'f_j\\approx Z_j'}</Tex>{' '}
            deb olingan — bu faqat so‘nish qoidalarini aniqlash uchun yaroqli, intensivliklar uchun emas. 2θ ustunidagi «—» — bu tekislik Cu Kα uchun
            Bregg shartini qanoatlantirmaydi (λ/2d &gt; 1).
          </p>

          <h3 className="mb-2 mt-4 text-sm font-semibold">Joylashish koeffitsiyenti</h3>
          <Tex block>{'\\eta=\\frac{N\\cdot\\tfrac43\\pi r^3}{V_{\\text{yacheyka}}},\\qquad r=\\frac{d_{\\min}}{2}'}</Tex>
          <p className="text-muted">Ideal qiymatlar: oddiy kubik π/6 ≈ 0,524; HMK √3π/8 ≈ 0,680; YMK va GZJ π/(3√2) ≈ 0,740; olmos √3π/16 ≈ 0,340.</p>
        </section>
      </div>
    </div>
  );
}
