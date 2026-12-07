import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { byZ, CATEGORIES, ELEMENTS } from '../data/elements';
import { L_LETTER, lastSubshell, parseConfig, prettyConfig, shells, SHELL_NAMES } from '../lib/electron';
import { auToPm, radialInfo, REAL_ORBITALS, slaterZeff } from '../lib/quantum/orbitals';
import { fmt } from '../lib/format';
import { useSettings } from '../state/settings';
import { Tex } from '../components/Tex';
import type { AtomMode, SceneState } from '../components/atom/AtomScene';
import type { SlicePlane } from '../components/atom/QuantumViews';
import { PHASE_NEG, PHASE_POS } from '../components/atom/QuantumViews';
import { NEUTRON_COLOR, PROTON_COLOR } from '../components/atom/Nucleus';
import { SPIN_DOWN, SPIN_UP } from '../components/atom/BohrModel';

const AtomScene = lazy(() => import('../components/atom/AtomScene').then((m) => ({ default: m.AtomScene })));

const MODES: Array<{ key: AtomMode; label: string }> = [
  { key: 'bohr', label: 'Bor modeli' },
  { key: 'orbital', label: 'Kvant-mexanik orbital' },
  { key: 'cloud', label: 'Ehtimollik buluti' },
  { key: 'wave', label: 'To‘lqin funksiyasi' },
  { key: 'yadro', label: 'Yadro' },
];

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-sm">
      <span className="text-ink/90">{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
    </label>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-line/40 pt-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </div>
  );
}

export function AtomPage() {
  const [params, setParams] = useSearchParams();
  const zParam = Number(params.get('z'));
  const el = byZ(zParam >= 1 && zParam <= 118 ? zParam : 6)!;
  const { settings } = useSettings();

  const sub = useMemo(() => parseConfig(el.config), [el.config]);
  const shellArr = useMemo(() => shells(el.config), [el.config]);
  const last = useMemo(() => lastSubshell(el.config), [el.config]);

  const [mode, setMode] = useState<AtomMode>('orbital');
  const [n, setN] = useState(last.n);
  const [l, setL] = useState(last.l);
  const [mIdx, setMIdx] = useState<number | 'all'>(0);
  const [A, setA] = useState(el.isotopeA);
  const [visibleShells, setVisibleShells] = useState<boolean[]>(() => shellArr.map(() => true));
  const [showSpin, setShowSpin] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [showNucleus, setShowNucleus] = useState(true);
  const [showProtons, setShowProtons] = useState(true);
  const [showNeutrons, setShowNeutrons] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [animate, setAnimate] = useState(true);
  const [enclose, setEnclose] = useState(0.9);
  const [opacity, setOpacity] = useState(0.85);
  const [wire, setWire] = useState(false);
  const [cloudCount, setCloudCount] = useState(24000);
  const [cloudPhase, setCloudPhase] = useState(false);
  const [plane, setPlane] = useState<SlicePlane>('xz');
  const [height, setHeight] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const sceneBox = useRef<HTMLDivElement>(null);

  // element almashganda boshlang‘ich holat
  useEffect(() => {
    setN(last.n);
    setL(last.l);
    setMIdx(0);
    setA(el.isotopeA);
    setVisibleShells(shellArr.map(() => true));
  }, [el.z, last.n, last.l, el.isotopeA, shellArr]);

  const lMax = Math.min(n - 1, 3);
  const lSafe = Math.min(l, lMax);
  const orbList = REAL_ORBITALS[lSafe];
  const mSafe = mIdx === 'all' ? 'all' : Math.min(mIdx, orbList.length - 1);
  const orbs = mSafe === 'all' && mode !== 'wave' ? orbList : [orbList[mSafe === 'all' ? 0 : mSafe]];

  const Zeff = useMemo(() => slaterZeff(el.z, sub, n, lSafe), [el.z, sub, n, lSafe]);
  const radial = useMemo(() => radialInfo(n, lSafe, Zeff), [n, lSafe, Zeff]);
  const occupied = sub.find((s) => s.n === n && s.l === lSafe)?.count ?? 0;
  const rMeanAnalytic = (3 * n * n - lSafe * (lSafe + 1)) / (2 * Zeff);

  const scene: SceneState = {
    mode,
    z: el.z,
    neutrons: Math.max(0, A - el.z),
    sub,
    n,
    l: lSafe,
    orbs,
    Zeff,
    half: radial.rEnclose,
    visibleShells,
    showSpin,
    showAxes,
    showNucleus,
    showProtons,
    showNeutrons,
    autoRotate,
    animate: animate && settings.animations,
    enclose,
    opacity,
    wire,
    cloudCount,
    cloudPhase,
    plane,
    height,
    dark: settings.theme === 'dark',
    resetKey,
  };

  const savePng = () => {
    const canvas = sceneBox.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `atom-${el.symbol}-${mode}.png`;
    a.click();
  };

  const cat = CATEGORIES[el.category];
  const chartData = radial.points.map((p) => ({ r: Number(auToPm(p.r).toFixed(2)), P: p.P }));
  const o = 2 * lSafe + 1;

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">3D atom modellashtirish laboratoriyasi</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Atomni sichqoncha bilan aylantiring (chap tugma), siljiting (o‘ng tugma) va kattalashtiring (g‘ildirak). Sensorli ekranda — bir va ikki
            barmoq bilan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted" htmlFor="el-select">
            Element:
          </label>
          <select
            id="el-select"
            value={el.z}
            onChange={(e) => setParams({ z: e.target.value })}
            className="rounded-xl border border-line/70 bg-bg2 px-3 py-2 text-sm text-ink"
          >
            {ELEMENTS.map((e) => (
              <option key={e.z} value={e.z}>
                {e.z} — {e.name} ({e.symbol})
              </option>
            ))}
          </select>
          <Link to={`/element/${el.z}`} className="btn">
            Profil
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Atom modellari">
        {MODES.map((m, i) => (
          <button key={m.key} role="tab" aria-selected={mode === m.key} onClick={() => setMode(m.key)} className={`btn px-3 py-1.5 ${mode === m.key ? 'btn-active' : ''}`}>
            <span className="font-mono text-[10px] opacity-60">{i + 1}</span>
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* 3D sahna */}
        <div ref={sceneBox} className="glass relative h-[62vh] min-h-[420px] overflow-hidden p-0">
          <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">3D sahna yuklanmoqda…</div>}>
            <AtomScene s={scene} />
          </Suspense>

          {/* HUD */}
          <div className="pointer-events-none absolute left-3 top-3 max-w-[280px] space-y-2 text-xs">
            <div className="glass px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold" style={{ color: cat.color }}>
                  {el.symbol}
                </span>
                <span className="text-ink">{el.name}</span>
                <span className="font-mono text-muted">Z = {el.z}</span>
              </div>
              <div className="font-mono text-[11px] text-accent">{prettyConfig(el.config)}</div>
            </div>
            {(mode === 'orbital' || mode === 'cloud' || mode === 'wave') && (
              <div className="glass px-3 py-2">
                <div className="mb-1 text-muted">
                  Orbital {n}
                  {L_LETTER[lSafe]} — {occupied > 0 ? `${occupied} e⁻ (${el.symbol} da)` : `${el.symbol} da bo‘sh`}
                </div>
                <div className="flex flex-wrap gap-1">
                  {orbList.map((ob, i) => {
                    const up = occupied > i;
                    const dn = occupied > o + i;
                    return (
                      <span key={ob.key} className="flex items-center gap-1 rounded-md border border-line/60 bg-bg2/70 px-1.5 py-0.5">
                        <Tex>{ob.tex}</Tex>
                        <span style={{ color: up ? SPIN_UP : 'transparent' }}>↑</span>
                        <span style={{ color: dn ? SPIN_DOWN : 'transparent' }}>↓</span>
                      </span>
                    );
                  })}
                </div>
                <div className="mt-1 text-[10px] text-muted">
                  <span style={{ color: SPIN_UP }}>↑ spin yuqoriga (mₛ = +½)</span> · <span style={{ color: SPIN_DOWN }}>↓ spin pastga (mₛ = −½)</span>
                </div>
              </div>
            )}
            {mode === 'bohr' && (
              <div className="glass px-3 py-2 text-[11px]">
                <span style={{ color: SPIN_UP }}>● spin yuqoriga</span> · <span style={{ color: SPIN_DOWN }}>● spin pastga</span>
              </div>
            )}
            {mode === 'yadro' && (
              <div className="glass px-3 py-2 text-[11px]">
                <span style={{ color: PROTON_COLOR }}>● proton: {el.z}</span> · <span style={{ color: NEUTRON_COLOR }}>● neytron: {Math.max(0, A - el.z)}</span>
              </div>
            )}
          </div>

          {(mode === 'orbital' || mode === 'wave' || (mode === 'cloud' && cloudPhase)) && (
            <div className="pointer-events-none absolute bottom-3 left-3 glass px-3 py-2 text-[11px]">
              <span style={{ color: PHASE_POS }}>■ ψ &gt; 0</span> · <span style={{ color: PHASE_NEG }}>■ ψ &lt; 0</span>
              <span className="ml-2 text-muted">Kub yarim tomoni: {fmt(auToPm(radial.rEnclose), 0)} pm</span>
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

        {/* Boshqaruv paneli */}
        <aside className="glass space-y-3 p-4">
          <Panel title="Umumiy">
            <Toggle label="Koordinata o‘qlari" value={showAxes} onChange={setShowAxes} />
            <Toggle label="Avtomatik aylantirish" value={autoRotate} onChange={setAutoRotate} />
            {mode !== 'yadro' && <Toggle label="Yadroni ko‘rsatish" value={showNucleus} onChange={setShowNucleus} />}
          </Panel>

          {mode === 'bohr' && (
            <Panel title="Elektron qavatlari">
              <div className="flex flex-wrap gap-1.5">
                {shellArr.map((cnt, k) => (
                  <button
                    key={k}
                    onClick={() => setVisibleShells((v) => v.map((x, i) => (i === k ? !x : x)))}
                    className={`btn px-2 py-1 text-xs ${visibleShells[k] !== false ? 'btn-active' : 'opacity-60'}`}
                  >
                    {SHELL_NAMES[k]} · {cnt}
                  </button>
                ))}
              </div>
              <Toggle label="Spin strelkalari" value={showSpin} onChange={setShowSpin} />
              <Toggle label="Elektronlar harakati (sxematik)" value={animate} onChange={setAnimate} />
            </Panel>
          )}

          {mode === 'yadro' && (
            <Panel title="Yadro tarkibi">
              <Toggle label="Protonlar" value={showProtons} onChange={setShowProtons} />
              <Toggle label="Neytronlar" value={showNeutrons} onChange={setShowNeutrons} />
              <label className="mt-1 flex items-center justify-between gap-2 text-sm">
                <span>Izotop massa soni A</span>
                <input
                  type="number"
                  min={el.z}
                  max={el.z * 3 + 10}
                  value={A}
                  onChange={(e) => setA(Math.max(el.z, Math.min(el.z * 3 + 10, Number(e.target.value) || el.z)))}
                  className="w-20 rounded-md border border-line/70 bg-bg2 px-2 py-1 text-right font-mono"
                />
              </label>
            </Panel>
          )}

          {(mode === 'orbital' || mode === 'cloud' || mode === 'wave') && (
            <Panel title="Orbital tanlash">
              <div className="mb-2 flex flex-wrap gap-1">
                {sub.map((s) => (
                  <button
                    key={`${s.n}${s.l}`}
                    onClick={() => {
                      setN(s.n);
                      setL(s.l);
                      setMIdx(0);
                    }}
                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${
                      s.n === n && s.l === lSafe ? 'border-accent bg-accent/15 text-accent' : 'border-line/60 text-muted hover:text-ink'
                    }`}
                    title={`${s.count} elektron`}
                  >
                    {s.n}
                    {L_LETTER[s.l]}
                    <sup>{s.count}</sup>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <label className="flex items-center justify-between gap-2">
                  <Tex>n</Tex>
                  <select value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full rounded-md border border-line/70 bg-bg2 px-2 py-1">
                    {[1, 2, 3, 4, 5, 6, 7].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center justify-between gap-2">
                  <Tex>l</Tex>
                  <select value={lSafe} onChange={(e) => { setL(Number(e.target.value)); setMIdx(0); }} className="w-full rounded-md border border-line/70 bg-bg2 px-2 py-1">
                    {Array.from({ length: lMax + 1 }, (_, v) => (
                      <option key={v} value={v}>
                        {v} ({L_LETTER[v]})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {orbList.map((ob, i) => (
                  <button key={ob.key} onClick={() => setMIdx(i)} className={`btn px-2 py-1 text-xs ${mSafe === i ? 'btn-active' : ''}`} title={`|m| = ${ob.m}`}>
                    <Tex>{ob.tex}</Tex>
                  </button>
                ))}
                {orbList.length > 1 && mode !== 'wave' && (
                  <button onClick={() => setMIdx('all')} className={`btn px-2 py-1 text-xs ${mSafe === 'all' ? 'btn-active' : ''}`}>
                    Barchasi
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                Tanlangan: magnit kvant soni |m| = {mSafe === 'all' ? `0 … ${lSafe}` : orbList[mSafe].m.replace('±', '')}
              </p>
            </Panel>
          )}

          {mode === 'orbital' && (
            <Panel title="Isosirt">
              <label className="block text-sm">
                Ehtimollik ulushi: <b className="font-mono">{Math.round(enclose * 100)} %</b>
                <input type="range" min={0.5} max={0.95} step={0.05} value={enclose} onChange={(e) => setEnclose(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
              </label>
              <label className="block text-sm">
                Shaffoflik: <b className="font-mono">{Math.round(opacity * 100)} %</b>
                <input type="range" min={0.25} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
              </label>
              <Toggle label="Sim to‘r ko‘rinishi" value={wire} onChange={setWire} />
            </Panel>
          )}

          {mode === 'cloud' && (
            <Panel title="Bulut">
              <label className="block text-sm">
                Nuqtalar soni: <b className="font-mono">{cloudCount.toLocaleString('uz')}</b>
                <input type="range" min={4000} max={80000} step={4000} value={cloudCount} onChange={(e) => setCloudCount(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
              </label>
              <Toggle label="Fazani rang bilan ko‘rsatish" value={cloudPhase} onChange={setCloudPhase} />
            </Panel>
          )}

          {mode === 'wave' && (
            <Panel title="Kesim tekisligi">
              <div className="flex gap-1">
                {(['xz', 'xy', 'yz'] as SlicePlane[]).map((p) => (
                  <button key={p} onClick={() => setPlane(p)} className={`btn flex-1 px-2 py-1 font-mono text-xs ${plane === p ? 'btn-active' : ''}`}>
                    {p}
                  </button>
                ))}
              </div>
              <Toggle label="ψ qiymatini balandlik sifatida" value={height} onChange={setHeight} />
            </Panel>
          )}

          {(mode === 'orbital' || mode === 'cloud' || mode === 'wave') && (
            <Panel title="Orbital parametrlari">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-muted">Z_eff (Slater)</dt><dd className="font-mono">{fmt(Zeff, 2)} <span className="text-[10px] text-violet">taxminiy</span></dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">⟨r⟩</dt><dd className="font-mono">{fmt(auToPm(rMeanAnalytic), 1)} pm</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">Eng ehtimolli r</dt><dd className="font-mono">{fmt(auToPm(radial.rPeak), 1)} pm</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">Radial tugunlar</dt><dd className="font-mono">{n - lSafe - 1}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">Burchak tugunlari</dt><dd className="font-mono">{lSafe}</dd></div>
              </dl>
            </Panel>
          )}
        </aside>
      </div>

      <ModeExplanation mode={mode} />

      {(mode === 'orbital' || mode === 'cloud' || mode === 'wave') && (
        <section className="glass p-5">
          <h2 className="h-section mb-1">
            Radial ehtimollik taqsimoti — {n}
            {L_LETTER[lSafe]}
          </h2>
          <p className="mb-3 text-sm text-muted">
            <Tex>{'P(r)=r^2R_{nl}^2(r)'}</Tex> — elektronni yadrodan <Tex>r</Tex> masofadagi yupqa sferik qatlamda topish ehtimoli zichligi
            (Z_eff = {fmt(Zeff, 2)} bo‘lgan vodorodsimon yaqinlashuv).
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 24, right: 16, bottom: 22, left: 8 }}>
                <defs>
                  <linearGradient id="pr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgb(var(--line))" strokeOpacity={0.4} />
                <XAxis
                  dataKey="r"
                  type="number"
                  domain={[0, 'dataMax']}
                  tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
                  tickFormatter={(v: number) => fmt(Math.round(v))}
                  label={{ value: 'Yadrodan masofa r, pm', position: 'insideBottom', offset: -12, fill: 'rgb(var(--muted))', fontSize: 12 }}
                />
                <YAxis
                  tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
                  tickFormatter={() => ''}
                  width={28}
                  label={{ value: 'P(r), nisbiy birlik', angle: -90, position: 'insideLeft', fill: 'rgb(var(--muted))', fontSize: 12, dy: 50 }}
                />
                <Tooltip
                  contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', borderRadius: 10, fontSize: 12 }}
                  labelFormatter={(v) => `r = ${fmt(Number(v), 1)} pm`}
                  formatter={(v) => [fmt(Number(v), 4), 'P(r)']}
                />
                <ReferenceLine x={Number(auToPm(radial.rPeak).toFixed(2))} stroke={PHASE_POS} strokeDasharray="4 3" label={{ value: 'eng ehtimolli', fill: PHASE_POS, fontSize: 11, position: 'top' }} />
                <Area type="monotone" dataKey="P" stroke="rgb(var(--accent))" fill="url(#pr)" strokeWidth={2} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted">
            Grafikdagi nol nuqtalar radial tugunlarga mos keladi (soni <Tex>{'n-l-1'}</Tex>). Ko‘p elektronli atomlar uchun qiymatlar Slater
            qoidalari asosida baholangan — aniq taqsimot o‘z-o‘ziga moslashgan maydon (Xartri–Fok) yoki zichlik funksionali nazariyasi hisoblashlarini
            talab qiladi.
          </p>
        </section>
      )}
    </div>
  );
}

function ModeExplanation({ mode }: { mode: AtomMode }) {
  const box = 'glass p-5 text-sm leading-relaxed';
  if (mode === 'bohr')
    return (
      <section className={box}>
        <div className="mb-3 rounded-xl border border-violet/60 bg-violet/10 p-3">
          <b className="text-violet">Diqqat: soddalashtirilgan o‘quv modeli.</b> Bor modeli (1913) vodorod spektrini tushuntirgan tarixiy model.
          Unda elektronlar yadro atrofida sayyoralar kabi aniq orbitalar bo‘ylab harakatlanadi — bu tasavvur kvant mexanikasiga zid. Haqiqiy
          atomda elektronning aniq trayektoriyasi mavjud emas (Geyzenberg noaniqlik prinsipi). Bu yerda model faqat elektronlarning energetik
          qavatlar bo‘yicha taqsimlanishini ko‘rsatish uchun ishlatiladi; qavat radiuslari masshtabsiz, harakat esa sxematik.
        </div>
        <Tex block>{'r_n=\\frac{n^2}{Z}\\,a_0,\\qquad E_n=-\\frac{Z^2}{n^2}\\cdot 13{,}6\\ \\text{eV}\\quad(\\text{faqat vodorodsimon ionlar uchun})'}</Tex>
        <p>
          Qavatlardagi elektronlar spin yo‘nalishi bo‘yicha ranglangan: Hund qoidasiga ko‘ra har bir pog‘onachada avval spin yuqoriga, so‘ng spin
          pastga yo‘nalgan elektronlar joylashadi.
        </p>
      </section>
    );
  if (mode === 'yadro')
    return (
      <section className={box}>
        <h2 className="h-section mb-2">Atom yadrosi</h2>
        <p>
          Yadro <Tex>Z</Tex> ta proton va <Tex>N=A-Z</Tex> ta neytrondan iborat. Yadro radiusi taxminan <Tex>{'R\\approx r_0A^{1/3}'}</Tex>,{' '}
          <Tex>{'r_0\\approx1{,}2'}</Tex> fm (1 fm = 10⁻¹⁵ m). Atom radiusi esa yuzlab pikometr (10⁻¹⁰ m tartibida) — ya’ni yadro atomdan taxminan
          10⁴–10⁵ marta kichik. Shu sababli boshqa modellarda yadro masshtabsiz nuqta sifatida ko‘rsatilgan.
        </p>
        <p className="mt-2 text-muted">
          Nuklonlarning joylashuvi vizual sxema: haqiqiy yadroda protonlar va neytronlar ham kvant-mexanik taqsimlangan bo‘lib, aniq o‘ringa ega
          emas.
        </p>
      </section>
    );
  return (
    <section className={box}>
      <div className="mb-3 rounded-xl border border-accent/50 bg-accent/10 p-3">
        <b className="text-accent">Kvant-mexanik tasavvur.</b> Orbital — elektronning harakat yo‘li emas, balki to‘lqin funksiyasi{' '}
        <Tex>{'\\psi_{nlm}(\\mathbf r)'}</Tex>. Uning modul kvadrati <Tex>{'|\\psi|^2'}</Tex> elektronni fazoning berilgan nuqtasida topish ehtimoli
        zichligini beradi. Shuning uchun bu modellarda elektronlar «aylanib yurgan» zarralar sifatida ko‘rsatilmaydi.
      </div>
      {mode === 'orbital' && (
        <p>
          Sirt <Tex>{'|\\psi|^2'}</Tex> ning doimiy qiymatli (isosirt) chegarasi bo‘lib, elektronni topish ehtimolining tanlangan ulushini (odatda 90 %)
          o‘z ichiga oladi. Ranglar to‘lqin funksiyasi ishorasini (fazasini) bildiradi — kimyoviy bog‘lanishda orbitallarning bir xil fazali
          qismlari ustma-ust tushganda bog‘lovchi orbital hosil bo‘ladi.
        </p>
      )}
      {mode === 'cloud' && (
        <p>
          Har bir nuqta <Tex>{'|\\psi|^2'}</Tex> taqsimotidan Monte-Karlo usulida tanlangan bitta «o‘lchash natijasi»ga mos keladi: nuqtalar zich
          joylashgan sohada elektronni topish ehtimoli yuqori. Bu elektron zichligining statistik tasviri.
        </p>
      )}
      {mode === 'wave' && (
        <p>
          Tekislik kesimida to‘lqin funksiyasining o‘zi ko‘rsatilgan: to‘q sariq — <Tex>{'\\psi>0'}</Tex>, ko‘k — <Tex>{'\\psi<0'}</Tex>, ular orasidagi to‘q
          chiziqlar — tugun sirtlarining kesimlari (<Tex>{'\\psi=0'}</Tex>). Radial tugunlar soni <Tex>{'n-l-1'}</Tex>, burchak tugunlari soni <Tex>l</Tex>.
        </p>
      )}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <Tex block>{'\\hat H\\psi=E\\psi,\\qquad \\psi_{nlm}(r,\\theta,\\varphi)=R_{nl}(r)\\,Y_{lm}(\\theta,\\varphi)'}</Tex>
          <Tex block>{'R_{nl}\\propto\\rho^{\\,l}e^{-\\rho/2}L^{(2l+1)}_{n-l-1}(\\rho),\\quad \\rho=\\frac{2Z_{\\text{eff}}r}{na_0}'}</Tex>
        </div>
        <div className="text-muted">
          Tasvirlar vodorodsimon (bir elektronli) yechimlarga asoslangan; ko‘p elektronli atomlarda elektronlararo o‘zaro ta’sir samarali yadro zaryadi{' '}
          <Tex>{'Z_{\\text{eff}}'}</Tex> orqali taxminan hisobga olinadi. Haqiqiy (real) orbitallar <Tex>{'p_x,\\,p_y,\\,d_{xy}'}</Tex> va hokazo —
          kompleks <Tex>{'\\pm m'}</Tex> holatlarning chiziqli kombinatsiyalari. Spin to‘lqin funksiyaning fazoviy qismiga kirmaydi: har bir orbitalda
          spinlari qarama-qarshi (<Tex>{'m_s=\\pm\\tfrac12'}</Tex>) ikkita elektron joylashishi mumkin.
        </div>
      </div>
    </section>
  );
}
