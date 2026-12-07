import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tex } from '../components/Tex';
import { CALCS, CONSTANTS_TABLE, nf, type Calc } from '../lib/calc';
import { fmt } from '../lib/format';

const GROUPS = Array.from(new Set(CALCS.map((c) => c.group)));

/** Foydalanuvchi kiritgan matnni songa aylantirish: vergul, «×10^», «e» yozuvlari qabul qilinadi. */
function parseNum(s: string): number | null {
  const t = s
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/−/g, '-')
    .replace(/[×x*]10\^?/i, 'e');
  if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

/** Birlik almashtirilganda maydonga yoziladigan matn (kiritishda qayta o‘qiladigan ko‘rinishda). */
const show = (v: number) => {
  const a = Math.abs(v);
  const s = a === 0 || (a >= 1e-3 && a < 1e6) ? String(Number(v.toPrecision(6))) : v.toExponential(5).replace(/\.?0+e/, 'e').replace('e+', 'e');
  return s.replace('.', ',');
};

function CalcPanel({ calc }: { calc: Calc }) {
  const [txt, setTxt] = useState<Record<string, string>>(() => Object.fromEntries(calc.inputs.map((i) => [i.key, show(i.def)])));
  const [iu, setIu] = useState<Record<string, number>>(() => Object.fromEntries(calc.inputs.map((i) => [i.key, 0])));
  const [ou, setOu] = useState<Record<string, number>>(() => Object.fromEntries(calc.outputs.map((o) => [o.key, 0])));

  const parsed = useMemo(() => {
    const si: Record<string, number> = {};
    const bad: string[] = [];
    for (const i of calc.inputs) {
      if (i.choices) {
        si[i.key] = Number(txt[i.key]) || 0;
        continue;
      }
      const v = parseNum(txt[i.key] ?? '');
      if (v === null || (i.min !== undefined && v < i.min) || (i.int && !Number.isInteger(v))) bad.push(i.key);
      else si[i.key] = v * i.units[iu[i.key]].f;
    }
    return { si, bad };
  }, [txt, iu, calc]);

  const res = useMemo(() => (parsed.bad.length ? null : calc.compute(parsed.si)), [parsed, calc]);

  const changeUnit = (key: string, idx: number) => {
    const inp = calc.inputs.find((i) => i.key === key)!;
    const v = parseNum(txt[key] ?? '');
    if (v !== null) {
      const siv = v * inp.units[iu[key]].f;
      setTxt((t) => ({ ...t, [key]: show(siv / inp.units[idx].f) }));
    }
    setIu((u) => ({ ...u, [key]: idx }));
  };
  const reset = () => {
    setTxt(Object.fromEntries(calc.inputs.map((i) => [i.key, show(i.def)])));
    setIu(Object.fromEntries(calc.inputs.map((i) => [i.key, 0])));
  };

  return (
    <article className="min-w-0 space-y-4">
      <div className="glass rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted">{calc.group}</p>
            <h2 className="font-display text-xl font-bold sm:text-2xl">{calc.title}</h2>
          </div>
          <button className="btn px-3 py-1.5 text-sm" onClick={reset}>
            Namuna qiymatlarni tiklash
          </button>
        </div>
        <div className="mt-3 rounded-xl bg-bg2/50 p-3">
          <Tex block>{calc.tex}</Tex>
        </div>
        {calc.note && <p className="mt-2 text-xs text-muted">{calc.note}</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass rounded-2xl p-4 sm:p-5">
          <h3 className="h-section mb-3">Kiritish</h3>
          <div className="space-y-3">
            {calc.inputs.map((i) => {
              const bad = parsed.bad.includes(i.key);
              return (
                <label key={i.key} className="block text-sm">
                  <span className="mb-1 flex justify-between gap-2">
                    <span>{i.label}</span>
                    {i.sym && <span className="font-mono text-muted">{i.sym}</span>}
                  </span>
                  {i.choices ? (
                    <select value={txt[i.key]} onChange={(e) => setTxt((t) => ({ ...t, [i.key]: e.target.value }))} className="w-full rounded-lg border border-line bg-bg2 px-2 py-2">
                      {i.choices.map((c, k) => (
                        <option key={c} value={k}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="flex gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={txt[i.key]}
                        onChange={(e) => setTxt((t) => ({ ...t, [i.key]: e.target.value }))}
                        aria-invalid={bad}
                        className={`min-w-0 flex-1 rounded-lg border bg-bg2 px-2 py-2 font-mono ${bad ? 'border-red-400' : 'border-line'}`}
                      />
                      {i.units.length > 1 ? (
                        <select value={iu[i.key]} onChange={(e) => changeUnit(i.key, Number(e.target.value))} className="rounded-lg border border-line bg-bg2 px-2 py-2 text-sm" aria-label={`${i.label} birligi`}>
                          {i.units.map((u, k) => (
                            <option key={u.u} value={k}>
                              {u.u}
                            </option>
                          ))}
                        </select>
                      ) : (
                        i.units[0].u && <span className="self-center px-1 text-sm text-muted">{i.units[0].u}</span>
                      )}
                    </span>
                  )}
                  {bad && <span className="mt-0.5 block text-xs text-red-400">{i.int ? 'Butun son kiriting' : 'Noto‘g‘ri yoki ruxsat etilmagan qiymat'}{i.min !== undefined ? ` (≥ ${fmt(i.min)})` : ''}</span>}
                  {i.hint && <span className="mt-0.5 block text-xs text-muted">{i.hint}</span>}
                </label>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">Sonlar «1,5», «2.5e16» yoki «3×10^16» ko‘rinishida kiritilishi mumkin. Natija avtomatik hisoblanadi.</p>
        </section>

        <section className="glass rounded-2xl p-4 sm:p-5">
          <h3 className="h-section mb-3">Natija</h3>
          {!res ? (
            <p className="text-sm text-red-400">Kiritilgan qiymatlarni tekshiring.</p>
          ) : res.error ? (
            <p className="rounded-lg border border-red-400/50 bg-red-400/10 p-3 text-sm">{res.error}</p>
          ) : (
            <div>
              {calc.outputs.map((o) => {
                const v = res.out[o.key];
                const u = o.units[ou[o.key]];
                return (
                  <div key={o.key} className="kv-row">
                    <span className="text-muted">
                      {o.label} <span className="font-mono">{o.sym}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <b className="font-mono text-ink" data-out={o.key}>
                        {v === undefined || Number.isNaN(v) ? '—' : Number.isFinite(v) ? nf(v / u.f, 5) : '∞'}
                      </b>
                      {o.units.length > 1 ? (
                        <select value={ou[o.key]} onChange={(e) => setOu((x) => ({ ...x, [o.key]: Number(e.target.value) }))} className="rounded-md border border-line bg-bg2 px-1 py-0.5 text-xs" aria-label={`${o.label} birligi`}>
                          {o.units.map((uu, k) => (
                            <option key={uu.u} value={k}>
                              {uu.u}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-muted">{u.u}</span>
                      )}
                    </span>
                  </div>
                );
              })}
              <h4 className="mt-4 text-sm font-semibold">Bosqichma-bosqich yechim (SI birliklarida)</h4>
              <ol className="mt-1 list-decimal space-y-1 pl-5 font-mono text-xs leading-relaxed">
                {res.steps.map((s, k) => (
                  <li key={k}>{s}</li>
                ))}
              </ol>
              <h4 className="mt-4 text-sm font-semibold">Fizik talqin</h4>
              <p className="mt-1 text-sm leading-relaxed">{res.interp}</p>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}

export function CalculatorPage() {
  const [params, setParams] = useSearchParams();
  const calc = CALCS.find((c) => c.id === params.get('c')) ?? CALCS[0];
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <header className="mb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Ilmiy kalkulyator</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          {CALCS.length} ta kalkulyator: SI birliklarida hisoblash, birliklarni almashtirish, formula, bosqichma-bosqich yechim va natijaning fizik talqini. Doimiylar — CODATA 2018.
        </p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[270px_1fr]">
        <nav aria-label="Kalkulyatorlar" className="glass h-fit rounded-2xl p-2 lg:sticky lg:top-20">
          <label className="block p-2 lg:hidden">
            <span className="mb-1 block text-xs text-muted">Kalkulyator</span>
            <select value={calc.id} onChange={(e) => setParams({ c: e.target.value })} className="w-full rounded-lg border border-line bg-bg2 px-2 py-2 text-sm">
              {CALCS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <div className="hidden lg:block">
            {GROUPS.map((g) => (
              <div key={g} className="mb-2">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{g}</p>
                {CALCS.filter((c) => c.group === g).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setParams({ c: c.id })}
                    className={`w-full rounded-lg px-3 py-1.5 text-left text-sm transition ${c.id === calc.id ? 'bg-[rgb(var(--accent)/0.15)] font-semibold text-[rgb(var(--accent))]' : 'hover:bg-bg2'}`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>
        <div className="min-w-0 space-y-5">
          <CalcPanel key={calc.id} calc={calc} />
          <section className="glass rounded-2xl p-4 sm:p-5">
            <h3 className="h-section mb-2">Fundamental doimiylar (CODATA 2018)</h3>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {CONSTANTS_TABLE.map((c) => (
                <div key={c.sym} className="kv-row">
                  <span className="text-muted">
                    <span className="font-mono">{c.sym}</span> — {c.name}
                  </span>
                  <span className="text-right font-mono">
                    {c.v}
                    {c.exact && <span className="ml-1 rounded bg-[rgb(var(--accent)/0.15)] px-1 font-sans text-[10px] text-[rgb(var(--accent))]">aniq</span>}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Manba: E. Tiesinga va boshq., «CODATA Recommended Values of the Fundamental Physical Constants: 2018», Rev. Mod. Phys. 93, 025010 (2021). «aniq» — 2019 yildagi SI ta’rifi bo‘yicha.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
