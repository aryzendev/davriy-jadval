import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { TOPICS } from '../data/solidTopics';
import { Tex } from '../components/Tex';

const SceneView = lazy(() => import('../components/solid/Scenes2'));
const ChartView = lazy(() => import('../components/solid/Charts2'));

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass rounded-2xl p-4 sm:p-5">
      <h2 className="h-section mb-3">{title}</h2>
      {children}
    </section>
  );
}

const Wait = () => <div className="py-10 text-center text-sm text-muted">Yuklanmoqda…</div>;

export function SolidStatePage() {
  const [params, setParams] = useSearchParams();
  const idx = Math.max(0, TOPICS.findIndex((t) => t.id === params.get('t')));
  const t = TOPICS[idx];
  const go = (i: number) => setParams({ t: TOPICS[i].id });
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [t.id]);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <header className="mb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Qattiq jismlar nazariyasi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          19 ta asosiy mavzu: ilmiy ta’rif, formulalar, fizik mazmun, 3D tasvir, interaktiv grafik va yarimo‘tkazgich texnologiyasidagi ahamiyati. Soddalashtirilgan modellar har doim shunday deb
          belgilangan.
        </p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Mavzular" className="glass h-fit rounded-2xl p-2 lg:sticky lg:top-20">
          <label className="block p-2 lg:hidden">
            <span className="mb-1 block text-xs text-muted">Mavzu</span>
            <select value={t.id} onChange={(e) => setParams({ t: e.target.value })} className="w-full rounded-lg border border-line bg-bg2 px-2 py-2 text-sm">
              {TOPICS.map((x, i) => (
                <option key={x.id} value={x.id}>
                  {i + 1}. {x.title}
                </option>
              ))}
            </select>
          </label>
          <ol className="hidden lg:block">
            {TOPICS.map((x, i) => (
              <li key={x.id}>
                <button
                  onClick={() => go(i)}
                  className={`w-full rounded-lg px-3 py-1.5 text-left text-sm transition ${i === idx ? 'bg-[rgb(var(--accent)/0.15)] font-semibold text-[rgb(var(--accent))]' : 'hover:bg-bg2'}`}
                >
                  <span className="mr-1.5 font-mono text-xs text-muted">{i + 1}.</span>
                  {x.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold sm:text-2xl">
              <span className="mr-2 font-mono text-base text-muted">{idx + 1}/19</span>
              {t.title}
            </h2>
            <div className="flex gap-1.5">
              <button className="btn px-3 py-1.5 text-sm" disabled={idx === 0} onClick={() => go(idx - 1)}>
                ← Oldingi
              </button>
              <button className="btn px-3 py-1.5 text-sm" disabled={idx === TOPICS.length - 1} onClick={() => go(idx + 1)}>
                Keyingi →
              </button>
            </div>
          </div>

          <Block title="Ilmiy ta’rif">
            <p className="leading-relaxed">{t.definition}</p>
          </Block>

          <Block title="Matematik ifoda">
            <div className="space-y-3">
              {t.formulas.map((f, i) => (
                <div key={i} className="rounded-xl bg-bg2/50 p-3">
                  <div className="overflow-x-auto">
                    <Tex block>{f.tex}</Tex>
                  </div>
                  <p className="mt-1 text-sm text-muted">{f.note}</p>
                </div>
              ))}
            </div>
          </Block>

          <Block title="Fizik mazmun">
            <ul className="list-disc space-y-1.5 pl-5">
              {t.meaning.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </Block>

          <div className="grid gap-4 2xl:grid-cols-2">
            <Block title="3D tasvir">
              <Suspense fallback={<Wait />}>
                <SceneView key={t.id} id={t.scene} />
              </Suspense>
            </Block>
            <Block title="Interaktiv grafik">
              <Suspense fallback={<Wait />}>
                <ChartView key={t.id} id={t.chart} />
              </Suspense>
            </Block>
          </div>

          <Block title="Amaliy misol">
            <p className="leading-relaxed">{t.example}</p>
          </Block>

          <Block title="Yarimo‘tkazgich texnologiyasidagi ahamiyati">
            <p className="leading-relaxed">{t.semi}</p>
            {t.link && (
              <Link to={t.link.to} className="btn btn-active mt-3 inline-block px-3 py-1.5 text-sm">
                {t.link.label} →
              </Link>
            )}
          </Block>
        </article>
      </div>
    </div>
  );
}
