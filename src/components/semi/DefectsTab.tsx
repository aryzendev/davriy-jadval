import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { CRYSTALS, ATOM_COLORS } from '../../data/crystals';
import { BY_SYMBOL } from '../../data/elements';
import { DEFECTS, SEMICONDUCTORS, SI_ATOM_DENSITY, type DefectInfo } from '../../data/semiconductors';
import { buildAtoms, findBonds, latticeVectors, norm, type CrystalAtom, type V3 } from '../../lib/crystal';
import { minImage, shellsAround, tetraSites } from '../../lib/defects';
import { fmt } from '../../lib/format';
import { fmtSci } from '../../lib/semiconductor';
import { useSettings } from '../../state/settings';
import { Tex } from '../Tex';
import { ApproxBadge } from './MaterialsTab';

const CrystalScene = lazy(() => import('../crystal/CrystalScene').then((x) => ({ default: x.CrystalScene })));

const SI = CRYSTALS.find((c) => c.id === 'si')!;
const NO_PLANES: never[] = [];

type Mode = 'tanlash' | 'almashtirish' | 'oraliq' | 'vakansiya' | 'kompleks';

const MODES: Array<{ id: Mode; label: string; hint: string }> = [
  { id: 'tanlash', label: 'Tanlash', hint: 'Atomni bosing — koordinatsion muhiti ko‘rsatiladi.' },
  { id: 'almashtirish', label: 'Almashtiruvchi aralashma', hint: 'Si atomini bosing — u tanlangan aralashma atomi bilan almashtiriladi.' },
  { id: 'oraliq', label: 'Oraliq tugun', hint: 'Atomni bosing — unga eng yaqin bo‘sh tetraedrik oraliq tugunga qo‘shimcha atom joylashtiriladi.' },
  { id: 'vakansiya', label: 'Vakansiya', hint: 'Atomni bosing — u olib tashlanib, bo‘sh tugun (vakansiya) hosil bo‘ladi.' },
  { id: 'kompleks', label: 'Vakansiya–aralashma', hint: 'Atomni bosing — u P ga almashtiriladi va qo‘shni tugunlardan biri vakansiyaga aylanadi (E-markaz).' },
];

interface Placed {
  defId: string;
  subs: Array<[number, string]>; // asosiy panjara indeksi → yangi element ('Va' — vakansiya)
  inter?: { el: string; f: V3; p: V3; site: number };
  focus: { kind: 'base'; idx: number } | { kind: 'int' };
}

function useDefectLattice(n: number, placed: Placed[]) {
  const L = useMemo(() => latticeVectors(SI), []);
  const base = useMemo(() => buildAtoms(SI, L, [n, n, n], false), [L, n]);
  const tsites = useMemo(() => tetraSites(L, n), [L, n]);
  const box = n * SI.a;
  const atoms = useMemo(() => {
    const subs = new Map<number, string>();
    placed.forEach((r) => r.subs.forEach(([i, el]) => subs.set(i, el)));
    const out: CrystalAtom[] = base.map((a, i) => (subs.has(i) ? { ...a, el: subs.get(i)! } : a));
    placed.forEach((r) => {
      if (r.inter) out.push({ el: r.inter.el, f: r.inter.f, p: r.inter.p, basisIndex: -1 });
    });
    return out;
  }, [base, placed]);
  // har bir sahna indeksi qaysi nuqsonga tegishli
  const owner = useMemo(() => {
    const m = new Map<number, string>();
    let k = base.length;
    placed.forEach((r) => {
      if (r.focus.kind === 'base') m.set(r.focus.idx, r.defId);
      r.subs.forEach(([i, el]) => el === 'Va' && !m.has(i) && m.set(i, r.defId === 'VP' ? 'VP' : 'V'));
      if (r.inter) m.set(k++, r.defId);
    });
    return m;
  }, [base.length, placed]);
  return { L, base, tsites, box, atoms, owner };
}

export function DefectsTab({ sel }: { sel: string }) {
  const { settings } = useSettings();
  const [n, setN] = useState(2);
  const [mode, setMode] = useState<Mode>('almashtirish');
  const [subEl, setSubEl] = useState('P');
  const [intDef, setIntDef] = useState('Mni');
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [labels, setLabels] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const { L, base, tsites, box, atoms, owner } = useDefectLattice(n, placed);
  const dnn = (Math.sqrt(3) / 4) * SI.a;
  const nv = useMemo<V3>(() => [n, n, n], [n]);

  const bonds = useMemo(() => findBonds(atoms, dnn * 1.12).filter((b) => atoms[b.i].el !== 'Va' && atoms[b.j].el !== 'Va'), [atoms, dnn]);
  const radiusOf = useCallback((el: string) => (el === 'Va' ? 0.6 : ((BY_SYMBOL.get(el)?.covalent ?? 110) / 100) * 0.45), []);

  const usedBase = (i: number) => placed.some((r) => r.subs.some(([j]) => j === i));
  const usedT = (k: number) => placed.some((r) => r.inter?.site === k);

  const apply = (r: Placed, focusIdx: number) => {
    setPlaced((p) => [...p, r]);
    setSelected(focusIdx);
    setMsg(null);
  };

  const onPick = (i: number | null) => {
    if (i === null) return setSelected(null);
    if (mode === 'tanlash') return setSelected(i);
    const a = atoms[i];
    if (mode === 'oraliq') {
      let best = -1;
      let bd = Infinity;
      tsites.forEach((t, k) => {
        if (usedT(k)) return;
        const d = norm(minImage(a.p, t.p, box));
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      if (best < 0) return setMsg('Bo‘sh oraliq tugun qolmadi.');
      const def = DEFECTS.find((d) => d.id === intDef)!;
      const t = tsites[best];
      const k = placed.filter((r) => r.inter).length;
      return apply({ defId: def.id, subs: [], inter: { el: def.el, f: t.f, p: t.p, site: best }, focus: { kind: 'int' } }, base.length + k);
    }
    if (i >= base.length || usedBase(i)) return setMsg('Bu tugunda allaqachon nuqson bor — boshqa Si atomini tanlang.');
    if (mode === 'almashtirish') return apply({ defId: subEl, subs: [[i, subEl]], focus: { kind: 'base', idx: i } }, i);
    if (mode === 'vakansiya') return apply({ defId: 'V', subs: [[i, 'Va']], focus: { kind: 'base', idx: i } }, i);
    // kompleks: P + qo‘shni vakansiya
    const nb = base.findIndex((b, j) => j !== i && !usedBase(j) && Math.abs(norm(minImage(a.p, b.p, box)) - dnn) < 0.05);
    if (nb < 0) return setMsg('Bo‘sh qo‘shni tugun topilmadi.');
    return apply({ defId: 'VP', subs: [[i, 'P'], [nb, 'Va']], focus: { kind: 'base', idx: i } }, i);
  };

  const sa = selected !== null ? atoms[selected] ?? null : null;
  const shells = useMemo(() => (sa && selected !== null ? shellsAround(sa.p, atoms, box, 4.0, selected).slice(0, 3) : []), [sa, selected, atoms, box]);
  const defInfo: DefectInfo | null = selected !== null && owner.has(selected) ? DEFECTS.find((d) => d.id === owner.get(selected)) ?? null : null;

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    placed.forEach((r) => m.set(r.defId, (m.get(r.defId) ?? 0) + 1));
    return [...m.entries()].map(([id, c]) => ({ def: DEFECTS.find((d) => d.id === id)!, c, conc: (c / base.length) * SI_ATOM_DENSITY }));
  }, [placed, base.length]);

  const reset = (nn = n) => {
    setN(nn);
    setPlaced([]);
    setSelected(null);
    setMsg(null);
  };
  const undo = () => {
    setPlaced((p) => p.slice(0, -1));
    setSelected(null);
  };
  const subDefs = DEFECTS.filter((d) => d.kind === 'sub');
  const intDefs = DEFECTS.filter((d) => d.kind === 'int');
  const legend = [...new Set(atoms.map((a) => a.el))];

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="glass relative h-[62vh] min-h-[420px] overflow-hidden">
          <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">3D sahna yuklanmoqda…</div>}>
            <CrystalScene
              atoms={atoms}
              bonds={bonds}
              L={L}
              n={nv}
              radiusOf={radiusOf}
              showBonds
              showLabels={labels && atoms.length <= 160}
              showCell
              showVectors={false}
              planes={NO_PLANES}
              vibration={0}
              selected={selected}
              highlight={shells[0]?.idx ?? []}
              onSelect={onPick}
              autoRotate={false}
              resetKey={resetKey}
              dark={settings.theme === 'dark'}
            />
          </Suspense>
          <div className="pointer-events-none absolute left-3 top-3 space-y-2 text-xs">
            <div className="glass px-3 py-2">
              <div className="font-display text-base font-semibold">Kremniy superyacheykasi {n}×{n}×{n}</div>
              <div className="text-muted">
                {base.length} tugun · nuqsonlar: {placed.length}
              </div>
            </div>
            <div className="glass flex flex-wrap gap-2 px-3 py-1.5">
              {legend.map((el) => (
                <span key={el} className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: ATOM_COLORS[el] ?? '#ccc', opacity: el === 'Va' ? 0.5 : 1 }} />
                  {el === 'Va' ? 'vakansiya' : el}
                </span>
              ))}
            </div>
          </div>
          <div className="absolute bottom-3 right-3 flex gap-1.5">
            <button className="btn px-2.5 py-1.5 text-xs" onClick={() => setResetKey((k) => k + 1)}>
              Ko‘rinishni tiklash
            </button>
          </div>
        </div>

        <aside className="glass space-y-3 p-4 lg:max-h-[62vh] lg:overflow-y-auto">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Asbob</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {MODES.map((x) => (
                <button key={x.id} onClick={() => setMode(x.id)} className={`btn px-2 py-1.5 text-xs ${mode === x.id ? 'btn-active' : ''}`}>
                  {x.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{MODES.find((x) => x.id === mode)!.hint}</p>
          </div>
          {mode === 'almashtirish' && (
            <div className="flex flex-wrap gap-1.5">
              {subDefs.map((d) => (
                <button key={d.id} onClick={() => setSubEl(d.el)} className={`btn px-2.5 py-1 text-xs ${subEl === d.el ? 'btn-active' : ''}`} title={d.label}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: ATOM_COLORS[d.el] }} />
                  Si:{d.el}
                </button>
              ))}
            </div>
          )}
          {mode === 'oraliq' && (
            <div className="flex flex-wrap gap-1.5">
              {intDefs.map((d) => (
                <button key={d.id} onClick={() => setIntDef(d.id)} className={`btn px-2.5 py-1 text-xs ${intDef === d.id ? 'btn-active' : ''}`}>
                  {d.label.split(' — ')[0].split(' (')[0]} ({d.el}ᵢ)
                </button>
              ))}
            </div>
          )}
          {msg && <p className="rounded-lg border border-violet/50 bg-violet/10 p-2 text-xs">{msg}</p>}
          <div className="flex flex-wrap gap-1.5">
            <button className="btn px-2.5 py-1 text-xs" onClick={undo} disabled={!placed.length}>
              Oxirgisini bekor qilish
            </button>
            <button className="btn px-2.5 py-1 text-xs" onClick={() => reset()}>
              Tozalash
            </button>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Superyacheyka</h3>
            <div className="flex gap-1.5">
              {[2, 3].map((x) => (
                <button key={x} onClick={() => reset(x)} className={`btn flex-1 px-2 py-1 text-xs ${n === x ? 'btn-active' : ''}`}>
                  {x}×{x}×{x} ({8 * x * x * x} atom)
                </button>
              ))}
            </div>
            <label className="mt-2 flex items-center justify-between text-sm">
              Atom nomlari {atoms.length > 160 && <span className="text-xs text-muted">(≤ 160 atom)</span>}
              <input type="checkbox" checked={labels} disabled={atoms.length > 160} onChange={(e) => setLabels(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
            </label>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Konsentratsiya</h3>
            {counts.length === 0 ? (
              <p className="text-xs text-muted">Hali nuqson qo‘yilmagan.</p>
            ) : (
              <ul className="space-y-0.5 text-xs">
                {counts.map((c) => (
                  <li key={c.def.id} className="flex justify-between gap-2">
                    <span>
                      {c.def.label.split(' — ')[0]} × {c.c}
                    </span>
                    <span className="font-mono">{fmtSci(c.conc, 1)} sm⁻³</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-[11px] text-muted">
              Superyacheykadagi bitta nuqson ≈ {fmtSci(SI_ATOM_DENSITY / base.length, 1)} sm⁻³ ga mos — bu real legirlashdan (10¹⁴–10¹⁹ sm⁻³) ancha
              yuqori; model faqat mahalliy geometriyani ko‘rsatadi.
            </p>
          </div>
        </aside>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass p-5">
          <h2 className="h-section">Tanlangan tugunning koordinatsion muhiti</h2>
          {!sa ? (
            <p className="mt-2 text-sm text-muted">Sahnadagi atom yoki nuqsonni bosing (yoki «Tanlash» asbobidan foydalaning).</p>
          ) : (
            <>
              <p className="mt-2 text-sm">
                <b>{sa.el === 'Va' ? 'Vakansiya (bo‘sh tugun)' : `${BY_SYMBOL.get(sa.el)?.name ?? sa.el} (${sa.el})`}</b>
                {sa.basisIndex === -1 ? ' — oraliq tugunda' : ''}. Dekart koordinatalar:{' '}
                <span className="font-mono">({sa.p.map((v) => fmt(v, 3)).join('; ')}) Å</span>
              </p>
              <ul className="mt-2 space-y-1 font-mono text-sm">
                {shells.map((s, i) => (
                  <li key={i}>
                    {i + 1}-sfera: {[...s.items.entries()].map(([e, c]) => `${c}×${e === 'Va' ? 'V' : e}`).join(' + ')} — {fmt(s.d, 3)} Å
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                Ideal kremniyda har bir tugun 4 ta qo‘shniga ega ({fmt(dnn, 3)} Å, sp³ tetraedr); tetraedrik oraliq tugunda ham 4 ta qo‘shni xuddi shu
                masofada, keyingi 6 tasi {fmt(SI.a / 2, 3)} Å da. Masofalar ideal (relaksatsiyasiz) panjara uchun, davriy chegaraviy shartlar bilan
                hisoblangan — haqiqiy nuqson atrofida atomlar bir necha foizga siljiydi.
              </p>
            </>
          )}
        </section>

        <section className="glass p-5">
          <h2 className="h-section">Nuqsonning xossalarga ta’siri</h2>
          {!defInfo ? (
            <p className="mt-2 text-sm text-muted">Nuqson qo‘yilgan tugunni tanlang. Quyidagi ro‘yxatdan istalgan nuqson haqida ham o‘qish mumkin.</p>
          ) : (
            <DefectCard d={defInfo} />
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {DEFECTS.map((d) => (
              <details key={d.id} className="w-full rounded-lg border border-line/50 px-3 py-1.5 text-sm">
                <summary className="cursor-pointer">{d.label}</summary>
                <DefectCard d={d} />
              </details>
            ))}
          </div>
        </section>
      </div>

      <QuantumDot sel={sel} />
    </div>
  );
}

function DefectCard({ d }: { d: DefectInfo }) {
  return (
    <dl className="mt-2 space-y-1.5 text-sm">
      <div>
        <dt className="inline font-semibold">{d.role}. </dt>
        <dd className="inline">
          Energetik sath: <span className="font-mono">{d.level}</span>
          {d.levelApprox && <ApproxBadge />}
        </dd>
      </div>
      <div>
        <dt className="inline text-accent">Elektron xossalar: </dt>
        <dd className="inline">{d.electronic}</dd>
      </div>
      <div>
        <dt className="inline text-accent">Optik xossalar: </dt>
        <dd className="inline">{d.optical}</dd>
      </div>
      <div>
        <dt className="inline text-accent">Magnit xossalar: </dt>
        <dd className="inline">{d.magnetic}</dd>
      </div>
      <p className="text-xs text-muted">Manba: {d.source}</p>
    </dl>
  );
}

/** Brus modeli: E(R) = Eg + (ħ²π²/2R²)(1/mₑ + 1/mₕ) − 1,786 e²/(4πεε₀R). Birliklar: eV, nm. */
const HBAR2PI2_2M0 = 0.376; // eV·nm²
const E2_4PIE0 = 1.44; // eV·nm
const BOHR_NM = 0.0529;

function brus(eg: number, me: number, mh: number, eps: number, R: number) {
  return eg + (HBAR2PI2_2M0 / (R * R)) * (1 / me + 1 / mh) - (1.786 * E2_4PIE0) / (eps * R);
}

function QuantumDot({ sel }: { sel: string }) {
  const [id, setId] = useState(sel === 'mos2' || sel === 'mapi' ? 'cdte' : sel);
  const [R, setR] = useState(3);
  const m = SEMICONDUCTORS.find((x) => x.id === id) ?? SEMICONDUCTORS[0];
  const { eg, me, mh, eps } = m.v;
  const ok = eg !== null && me !== null && mh !== null && eps !== null;
  const E = ok ? brus(eg!, me!, mh!, eps!, R) : null;
  const mu = ok ? (me! * mh!) / (me! + mh!) : null;
  const aB = ok ? (BOHR_NM * eps!) / mu! : null;
  return (
    <section className="glass p-5">
      <h2 className="h-section">Nanostrukturalar: kvant nuqtasida o‘lcham kvantlanishi</h2>
      <p className="mt-1 text-sm">
        Radiusi eksitonning Bor radiusi bilan solishtirsa bo‘ladigan nanokristallda elektron va kovak harakati cheklanadi va effektiv tirqish kengayadi.
        Hisob <b>Brus modeli</b> bo‘yicha (cheksiz chuqur sferik o‘ra, parabolik zonalar) — soddalashtirilgan o‘quv modeli; juda kichik radiuslarda u
        tirqishni oshirib baholaydi.
      </p>
      <Tex block>{'E(R)\\approx E_g+\\frac{\\hbar^2\\pi^2}{2R^2}\\left(\\frac{1}{m_e^*}+\\frac{1}{m_h^*}\\right)-\\frac{1{,}786\\,e^2}{4\\pi\\varepsilon\\varepsilon_0 R}'}</Tex>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SEMICONDUCTORS.map((x) => (
          <button key={x.id} onClick={() => setId(x.id)} className={`btn px-2.5 py-1 text-xs ${x.id === m.id ? 'btn-active' : ''}`}>
            {x.formula}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-sm">
        Kvant nuqtasi radiusi R: <b className="font-mono">{fmt(R, 1)} nm</b>
        <input type="range" min={1} max={10} step={0.1} value={R} onChange={(e) => setR(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
      </label>
      {!ok ? (
        <p className="mt-2 text-sm text-muted">Ma’lumot mavjud emas: bu material uchun Eg, samarali massalar yoki ε dan biri yo‘q, hisob bajarilmaydi.</p>
      ) : (
        <dl className="mt-2 grid gap-x-6 sm:grid-cols-2">
          <div className="kv-row">
            <dt className="text-muted">Hajmiy Eg (300 K)</dt>
            <dd className="font-mono">{fmt(eg, 3)} eV</dd>
          </div>
          <div className="kv-row">
            <dt className="text-muted">Kvant nuqtasining effektiv tirqishi</dt>
            <dd className="font-mono">{fmt(E, 3)} eV</dd>
          </div>
          <div className="kv-row">
            <dt className="text-muted">Mos to‘lqin uzunligi λ = hc/E</dt>
            <dd className="font-mono">{fmt(1239.84 / E!, 0)} nm</dd>
          </div>
          <div className="kv-row">
            <dt className="text-muted">Eksiton Bor radiusi a_B</dt>
            <dd className="font-mono">{fmt(aB, 1)} nm</dd>
          </div>
        </dl>
      )}
      {ok && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
          <li>{R < aB! ? 'R < a_B — kuchli cheklanish rejimi: model sifat jihatdan qo‘llaniladi.' : 'R ≥ a_B — kuchsiz cheklanish: o‘lcham effekti kichik, Brus modeli aniqligi pasayadi.'}</li>
          {m.gap === 'bilvosita' && <li>Material bilvosita tirqishli: tirqish kengaysa ham nurlanish samaradorligi past bo‘lib qoladi.</li>}
          {m.approx.some((k) => k === 'me' || k === 'mh' || k === 'eps') && <li>Hisobda taxminiy parametrlar ishlatilgan — natija taxminiy.</li>}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        Dislokatsiyalar, nanotolalar va yupqa pardalar kabi kengaytirilgan nuqsonlar va nanostrukturalarning 3D modellari keyingi bosqichlarda qo‘shiladi.
      </p>
    </section>
  );
}
