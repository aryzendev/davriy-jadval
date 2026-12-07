import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  byZ,
  CATEGORIES,
  CRYSTAL_LABEL,
  DATA_SOURCES,
  MAGNET_LABEL,
  PHASE_LABEL,
  type ChemElement,
} from '../data/elements';
import { ELEMENT_BANDGAPS, SEMICONDUCTOR_NOTES } from '../data/semiconductor-notes';
import {
  L_LETTER,
  MADELUNG_ORDER,
  lastElectronQuantumNumbers,
  parseConfig,
  prettyConfig,
  shells,
  SHELL_NAMES,
  spinOnlyMoment,
  subshellLabel,
  unpairedIn,
  unpairedTotal,
  valenceElectrons,
  valenceSubshells,
  type Subshell,
} from '../lib/electron';
import { conductivity } from '../lib/views';
import { fmt, fmtDensity, kToC, NO_DATA } from '../lib/format';
import { Tex } from '../components/Tex';
import { NotFoundPage } from './PlannedPage';
import { toggleFavorite, useFavorites } from '../state/research';

const COND_TEXT = {
  metall: 'O‘tkazgich (metall)',
  yarim: 'Yarimo‘tkazgich',
  semimetall: 'Yarim metall (semimetall)',
  dielektrik: 'Dielektrik',
} as const;

export function ElementPage() {
  const { z } = useParams();
  const el = byZ(Number(z));
  if (!el) return <NotFoundPage />;
  return <ElementProfile key={el.z} el={el} />;
}

function Row({ k, children, note }: { k: string; children: ReactNode; note?: string }) {
  return (
    <div className="kv-row">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-mono text-ink">
        {children}
        {note && <span className="ml-1.5 rounded bg-violet/15 px-1.5 py-0.5 font-sans text-[10px] text-violet">{note}</span>}
      </dd>
    </div>
  );
}

const val = (v: number | null, unit: string, digits?: number) => (v === null ? <Missing /> : `${fmt(v, digits)} ${unit}`.trim());
const Missing = () => <span className="font-sans text-xs text-muted">{NO_DATA}</span>;

function idealConfig(z: number): Subshell[] {
  let left = z;
  const out: Subshell[] = [];
  for (const [n, l] of MADELUNG_ORDER) {
    if (left <= 0) break;
    const c = Math.min(left, 2 * (2 * l + 1));
    out.push({ n, l, count: c });
    left -= c;
  }
  return out;
}

function FavButton({ z }: { z: number }) {
  const fav = useFavorites().includes(z);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(z)}
      aria-pressed={fav}
      title={fav ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo‘shish'}
      className={`rounded-lg border px-2 py-0.5 text-lg leading-none transition ${fav ? 'border-yellow-400/70 text-yellow-400' : 'border-line text-muted hover:text-ink'}`}
    >
      {fav ? '★' : '☆'}
    </button>
  );
}

function ElementProfile({ el }: { el: ChemElement }) {
  const cat = CATEGORIES[el.category];
  const [A, setA] = useState(el.isotopeA);
  useEffect(() => setA(el.isotopeA), [el.isotopeA]);

  const sub = useMemo(() => parseConfig(el.config), [el.config]);
  const shellArr = useMemo(() => shells(el.config), [el.config]);
  const qn = useMemo(() => lastElectronQuantumNumbers(el.config), [el.config]);
  const unpaired = unpairedTotal(el.config);
  const valence = valenceElectrons(el);
  const vSub = valenceSubshells(el);
  const lTotals = [0, 1, 2, 3].map((l) => sub.filter((s) => s.l === l).reduce((a, s) => a + s.count, 0));

  const ideal = idealConfig(el.z);
  const key = (s: Subshell) => `${s.n}${s.l}:${s.count}`;
  const anomaly = ideal.map(key).sort().join() !== sub.map(key).sort().join();

  const gap = ELEMENT_BANDGAPS[el.symbol];
  const cond = conductivity(el);
  const neutrons = A - el.z;
  const prev = byZ(el.z - 1);
  const next = byZ(el.z + 1);
  const predicted = el.predicted ? 'Nazariy bashorat' : undefined;

  return (
    <div className="mx-auto max-w-[1300px] space-y-5 px-4 py-6">
      {/* Sarlavha */}
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <div
          className="relative grid h-32 w-32 shrink-0 place-items-center rounded-2xl border-2"
          style={{ borderColor: cat.color, background: `radial-gradient(circle at 30% 20%, ${cat.color}33, transparent 70%)`, boxShadow: `0 0 40px -10px ${cat.color}` }}
        >
          <span className="absolute left-2.5 top-2 font-mono text-sm text-muted">{el.z}</span>
          <span className="font-display text-5xl font-bold" style={{ color: cat.color }}>
            {el.symbol}
          </span>
          <span className="absolute bottom-2 font-mono text-xs text-muted">{el.massIsMassNumber ? `[${el.mass}]` : fmt(el.mass)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-bold tracking-tight">{el.name}</h1>
            <FavButton z={el.z} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="chip" style={{ borderColor: cat.color + '99', color: cat.color }}>
              {cat.label}
            </span>
            <span className="chip">{el.block}-blok</span>
            <span className="chip">{el.period}-davr</span>
            <span className="chip">{el.group ? `${el.group}-guruh` : 'f-elementlar qatori'}</span>
            <span className="chip">298 K da: {PHASE_LABEL[el.phase]}</span>
            {el.predicted && <span className="chip border-violet/60 text-violet">Xossalar nazariy bashorat</span>}
          </div>
          <p className="mt-3 font-mono text-lg text-accent">{prettyConfig(el.config)}</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-col">
          <Link className="btn btn-active" to={`/atom?z=${el.z}`}>
            3D atom modeli
          </Link>
          {prev && (
            <Link className="btn" to={`/element/${prev.z}`} title={prev.name}>
              ← {prev.symbol}
            </Link>
          )}
          {next && (
            <Link className="btn" to={`/element/${next.z}`} title={next.name}>
              {next.symbol} →
            </Link>
          )}
        </div>
      </motion.header>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Umumiy xususiyatlar */}
        <section className="glass p-5">
          <h2 className="h-section mb-2">Umumiy fizik-kimyoviy xususiyatlari</h2>
          <dl>
            <Row k="Element nomi">{el.name}</Row>
            <Row k="Kimyoviy belgisi">{el.symbol}</Row>
            <Row k="Atom raqami (Z)">{el.z}</Row>
            <Row k="Nisbiy atom massasi (Aᵣ)" note={el.massIsMassNumber ? 'Eng barqaror izotop' : undefined}>
              {el.massIsMassNumber ? `[${el.mass}]` : fmt(el.mass)}
            </Row>
            <Row k="Guruh va davr">
              {el.group ? `${el.group}-guruh` : 'f-blok'}, {el.period}-davr
            </Row>
            <Row k="Elektron qobig‘i">{shellArr.map((n, i) => `${SHELL_NAMES[i]}: ${n}`).join(', ')}</Row>
            <Row k="Elektron konfiguratsiyasi" note={predicted}>
              {prettyConfig(el.config)}
            </Row>
            <Row k="Oksidlanish darajalari">{el.oxidation.length ? el.oxidation.join(', ').replace(/-/g, '−') : <Missing />}</Row>
            <Row k="Elektromanfiylik (Poling)">{val(el.en, '')}</Row>
            <Row k="Atom radiusi (empirik)">{val(el.radius, 'pm')}</Row>
            <Row k="Kovalent radius">{val(el.covalent, 'pm')}</Row>
            <Row k="1-ionlanish energiyasi">
              {el.ie1 === null ? <Missing /> : `${fmt(el.ie1)} kJ/mol (${fmt(el.ie1 / 96.485, 3)} eV)`}
            </Row>
            <Row k="Elektronga moyillik">
              {el.ea === null ? <Missing /> : `${fmt(el.ea)} kJ/mol (${fmt(el.ea / 96.485, 3)} eV)`}
            </Row>
            <Row k="Zichlik">{fmtDensity(el.density)}</Row>
            <Row k="Erish harorati">{el.melt === null ? <Missing /> : `${fmt(el.melt)} K (${fmt(kToC(el.melt), 1)} °C)`}</Row>
            <Row k="Qaynash harorati" note={el.symbol === 'C' || el.symbol === 'As' ? 'Sublimatsiya' : undefined}>
              {el.boil === null ? <Missing /> : `${fmt(el.boil)} K (${fmt(kToC(el.boil), 1)} °C)`}
            </Row>
            <Row k="Kristall tuzilishi">{el.crystal ? CRYSTAL_LABEL[el.crystal] : <Missing />}</Row>
            <Row k="Magnit tartibi (298 K)">{el.magnet ? MAGNET_LABEL[el.magnet] : <Missing />}</Row>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Sharoit: zichlik 20–25 °C da (gazlar uchun 0 °C va 101,325 kPa da); erish va qaynash haroratlari 101,325 kPa bosimda. Elektronga
            moyillik qiymati «Ma’lumot mavjud emas» bo‘lsa — manfiy ion barqaror emas yoki qiymat ishonchli o‘lchanmagan.
          </p>
        </section>

        {/* Kvant va elektron xususiyatlari */}
        <section className="glass p-5">
          <h2 className="h-section mb-2">Kvant va elektron xususiyatlari</h2>
          <dl>
            <Row k="Protonlar soni">{el.z}</Row>
            <Row k="Elektronlar soni (neytral atom)">{el.z}</Row>
            <Row k="Neytronlar soni (N = A − Z)">
              <span className="inline-flex items-center gap-2">
                <span className="font-sans text-xs text-muted">A =</span>
                <input
                  type="number"
                  min={el.z}
                  max={el.z * 3 + 10}
                  value={A}
                  onChange={(e) => setA(Math.max(el.z, Number(e.target.value) || el.z))}
                  className="w-16 rounded-md border border-line/70 bg-bg2 px-1.5 py-0.5 text-right font-mono text-sm"
                  aria-label="Izotop massa soni"
                />
                <span>→ {neutrons}</span>
              </span>
            </Row>
            <Row k="Tanlangan izotop">
              <sup>{A}</sup>
              {el.symbol}
              {A === el.isotopeA && (
                <span className="ml-1.5 font-sans text-[10px] text-muted">({el.massIsMassNumber ? 'eng barqaror' : 'eng ko‘p tarqalgan'})</span>
              )}
            </Row>
            <Row k="Valent elektronlar soni">{valence}</Row>
            <Row k="Juftlashmagan elektronlar (asosiy holat)">{unpaired}</Row>
            <Row k="Spin magnit momenti (erkin atom)" note="Taxminiy">
              {fmt(spinOnlyMoment(unpaired), 2)} μ_B
            </Row>
          </dl>

          <h3 className="mb-2 mt-5 text-sm font-semibold">Oxirgi elektronning kvant sonlari</h3>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              ['n', 'Bosh kvant soni', String(qn.n)],
              ['l', 'Orbital kvant soni', `${qn.l} (${L_LETTER[qn.l]})`],
              ['mₗ', 'Magnit kvant soni', fmt(qn.ml)],
              ['mₛ', 'Spin kvant soni', qn.ms > 0 ? '+½ ↑' : '−½ ↓'],
            ].map(([s, label, v]) => (
              <div key={s} className="rounded-xl border border-line/60 bg-bg2/60 p-2">
                <div className="font-display text-lg text-accent">{s}</div>
                <div className="font-mono text-base">{v}</div>
                <div className="text-[10px] leading-tight text-muted">{label}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            Oxirgi elektron {subshellLabel(qn.subshell)} pog‘onachasida. Shartlilik: mₗ qiymatlari +l dan −l gacha, Hund qoidasiga ko‘ra
            avval spin yuqoriga (mₛ = +½) yo‘nalgan elektronlar joylashadi.
          </p>
        </section>
      </div>

      {/* Qavatlar va orbitallar */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass p-5">
          <h2 className="h-section mb-3">Energetik qavatlar bo‘yicha taqsimlanish</h2>
          <div className="space-y-2">
            {shellArr.map((n, i) => {
              const cap = 2 * (i + 1) ** 2;
              return (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0 whitespace-nowrap font-mono text-muted">
                    {SHELL_NAMES[i]} (n={i + 1})
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-bg2">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-accent2 to-accent"
                      initial={{ width: 0 }}
                      animate={{ width: `${(n / cap) * 100}%` }}
                      transition={{ duration: 0.6, delay: i * 0.05 }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono">
                    {n} / {cap}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            Qavatning maksimal sig‘imi <Tex>{'N_{\\max}=2n^2'}</Tex>.
          </p>

          <h3 className="mb-2 mt-5 text-sm font-semibold">s, p, d, f orbitallarning to‘lishi</h3>
          <div className="grid grid-cols-4 gap-2 text-center">
            {lTotals.map((t, l) => (
              <div key={l} className="rounded-xl border border-line/60 bg-bg2/60 p-2">
                <div className="font-display text-lg text-accent">{L_LETTER[l]}</div>
                <div className="font-mono">{t}</div>
                <div className="text-[10px] text-muted">elektron</div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass p-5">
          <h2 className="h-section mb-1">Valent pog‘onachalarning orbital diagrammasi</h2>
          <p className="mb-3 text-xs text-muted">Har bir katak — bitta orbital (mₗ qiymati); ↑ — spin yuqoriga, ↓ — spin pastga.</p>
          <div className="space-y-3">
            {vSub
              .slice()
              .sort((a, b) => a.n + a.l - (b.n + b.l) || a.n - b.n)
              .map((s) => (
                <OrbitalBoxes key={subshellLabel(s)} s={s} />
              ))}
          </div>
          {anomaly && (
            <div className="mt-4 rounded-xl border border-violet/50 bg-violet/10 p-3 text-xs leading-relaxed">
              <b className="text-violet">Klechkovskiy qoidasidan chetlanish.</b> Qoida bo‘yicha kutiladigan konfiguratsiya:{' '}
              <span className="font-mono">{prettyConfig(ideal.map((s) => `${subshellLabel(s)}${s.count}`).join(' '))}</span>. Haqiqiy asosiy
              holatda elektronlarning bir qismi energiyasi yaqin pog‘onachaga o‘tadi — yarim to‘lgan yoki to‘liq to‘lgan d/f pog‘onachalarning
              almashinuv energiyasi hisobiga qo‘shimcha barqarorligi va elektronlararo o‘zaro ta’sir sababli.
            </div>
          )}
        </section>
      </div>

      {/* To‘lish tartibi va tamoyillar */}
      <section className="glass p-5">
        <h2 className="h-section mb-3">Energetik sathlarning to‘lish tartibi</h2>
        <div className="flex flex-wrap gap-1.5">
          {MADELUNG_ORDER.map(([n, l], i) => {
            const have = sub.find((s) => s.n === n && s.l === l);
            const cap = 2 * (2 * l + 1);
            return (
              <span
                key={`${n}${l}`}
                className={`rounded-lg border px-2 py-1 font-mono text-xs ${
                  have ? (have.count === cap ? 'border-accent/70 bg-accent/15 text-accent' : 'border-violet/70 bg-violet/15 text-violet') : 'border-line/50 text-muted/70'
                }`}
                title={have ? `${have.count} / ${cap} elektron` : 'Bo‘sh'}
              >
                <span className="mr-1 opacity-50">{i + 1}.</span>
                {n}
                {L_LETTER[l]}
                {have && <sup>{have.count}</sup>}
              </span>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Moviy — to‘liq to‘lgan, binafsha — qisman to‘lgan, xira — bo‘sh pog‘onachalar.</p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-line/60 bg-bg2/40 p-4 text-sm leading-relaxed">
            <h3 className="mb-1.5 font-semibold text-accent">Pauli taqiqlash prinsipi</h3>
            <p>
              Atomda to‘rtta kvant soni <Tex>{'(n,\\,l,\\,m_l,\\,m_s)'}</Tex> bir xil bo‘lgan ikkita elektron bo‘lishi mumkin emas. Shu sababli
              bitta orbitalda spinlari qarama-qarshi yo‘nalgan ko‘pi bilan ikkita elektron joylashadi, pog‘onacha sig‘imi esa{' '}
              <Tex>{'2(2l+1)'}</Tex> ga teng: s — 2, p — 6, d — 10, f — 14.
            </p>
          </article>
          <article className="rounded-xl border border-line/60 bg-bg2/40 p-4 text-sm leading-relaxed">
            <h3 className="mb-1.5 font-semibold text-accent">Hund qoidasi</h3>
            <p>
              Energiyasi teng (aynigan) orbitallar avval bittadan, bir xil spin yo‘nalishidagi elektronlar bilan to‘ldiriladi; shundan
              so‘nggina juftlashish boshlanadi. Natijada asosiy holatda to‘liq spin <Tex>{'S=\\sum m_s'}</Tex> maksimal bo‘ladi. Bu
              qoida almashinuv o‘zaro ta’siri bilan izohlanadi va atomlarning magnit momentini belgilaydi.
            </p>
          </article>
          <article className="rounded-xl border border-line/60 bg-bg2/40 p-4 text-sm leading-relaxed">
            <h3 className="mb-1.5 font-semibold text-accent">Klechkovskiy (Madelung) qoidasi</h3>
            <p>
              Pog‘onachalar <Tex>{'n+l'}</Tex> yig‘indisi ortib borishi tartibida to‘ladi; yig‘indi teng bo‘lsa, avval <Tex>n</Tex> kichik
              bo‘lgani to‘ladi. Bu empirik qoida bo‘lib, Cr, Cu, Nb, Mo, Pd, Ag, Pt, Au va ayrim f-elementlarda chetlanishlar kuzatiladi.
            </p>
          </article>
        </div>
        <div className="mt-4 rounded-xl border border-line/60 bg-bg2/40 p-4 text-sm leading-relaxed">
          <h3 className="mb-1.5 font-semibold text-accent">Spin magnit momenti</h3>
          <Tex block>{'\\mu_{s}=\\sqrt{n(n+2)}\\;\\mu_B,\\qquad \\mu_B=\\frac{e\\hbar}{2m_e}\\approx 9{,}274\\times10^{-24}\\ \\text{J/T}'}</Tex>
          <p>
            Bu yerda <Tex>n</Tex> — juftlashmagan elektronlar soni. Formula faqat spin hissasini hisobga oladi (orbital moment «muzlatilgan»
            deb qaraladi) va erkin atom uchun taxminiy baho beradi. Qattiq jismdagi haqiqiy magnit moment kristall maydon, kimyoviy bog‘lanish
            va zonaviy effektlar tufayli boshqacha bo‘ladi (masalan, metall temirda ≈ 2,2 μ_B).
          </p>
        </div>
      </section>

      {/* Yarimo‘tkazgich ahamiyati */}
      <section className="glass p-5">
        <h2 className="h-section mb-3">Yarimo‘tkazgichlar fizikasidagi ahamiyati</h2>
        <p className="text-sm leading-relaxed">
          {SEMICONDUCTOR_NOTES[el.symbol] ?? 'Yarimo‘tkazgich texnologiyasida keng qo‘llanilishi qayd etilmagan.'}
        </p>
        <dl className="mt-3 max-w-xl">
          <Row k="Oddiy moddaning o‘tkazuvchanlik turi (298 K)">{cond ? COND_TEXT[cond] : <Missing />}</Row>
          <Row k="Taqiqlangan soha kengligi, Eg" note={gap?.approx ? 'Taxminiy qiymat' : undefined}>
            {gap ? `${fmt(gap.eg, 2)} eV` : cond === 'metall' ? 'Metall — taqiqlangan soha yo‘q' : <Missing />}
          </Row>
          {gap && (
            <>
              <Row k="Energetik o‘tish turi">{gap.type === 'nol' ? 'Nol tirqishli' : gap.type}</Row>
              <Row k="Allotrop / harorat">
                {gap.allotrop}, {gap.t}
              </Row>
              <Row k="Manba">
                <span className="font-sans text-xs">{gap.src}</span>
              </Row>
            </>
          )}
        </dl>
      </section>

      <section className="glass p-5">
        <h2 className="h-section mb-2">Ma’lumot manbalari</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          {DATA_SOURCES.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function OrbitalBoxes({ s }: { s: Subshell }) {
  const o = 2 * s.l + 1;
  const boxes = Array.from({ length: o }, (_, i) => {
    const up = s.count > i;
    const down = s.count > o + i;
    return { ml: s.l - i, up, down };
  });
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 font-mono text-sm text-accent">{subshellLabel(s)}</span>
      <div className="flex flex-wrap gap-1">
        {boxes.map((b) => (
          <div key={b.ml} className="flex flex-col items-center">
            <div className="flex h-10 w-9 items-center justify-center gap-0.5 rounded-md border border-line/70 bg-bg2/70 text-lg leading-none">
              <span className={b.up ? 'text-accent' : 'opacity-0'}>↑</span>
              <span className={b.down ? 'text-violet' : 'opacity-0'}>↓</span>
            </div>
            <span className="mt-0.5 font-mono text-[9px] text-muted">{fmt(b.ml)}</span>
          </div>
        ))}
      </div>
      <span className="ml-auto text-xs text-muted">
        {s.count} e⁻ · juftlashmagan: {unpairedIn(s)}
      </span>
    </div>
  );
}
