import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PeriodicTable } from '../components/table/PeriodicTable';
import { SECTIONS } from '../data/sections';

export function HomePage() {
  return (
    <div className="mx-auto max-w-[1500px] space-y-6 px-4 py-6">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl">
        <p className="chip mb-3">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Interaktiv ilmiy laboratoriya
        </p>
        <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
          Davriy jadval — <span className="bg-gradient-to-r from-accent via-accent2 to-violet bg-clip-text text-transparent">yarimo‘tkazgichlar va qattiq jismlar fizikasi</span> ilmiy laboratoriyasi
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          Mendeleyev davriy jadvali kristallografiya, kvant fizikasi, materialshunoslik va yarimo‘tkazgich texnologiyasi nuqtai nazaridan.
          Har bir qiymat o‘lchov birligi va manbasi bilan keltiriladi; nazariy bashoratlar va taxminiy qiymatlar alohida belgilanadi.
        </p>
      </motion.header>

      <PeriodicTable />

      <section aria-label="Platforma bo‘limlari">
        <h2 className="h-section mb-3">Platforma bo‘limlari</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SECTIONS.slice(2).map((s) => (
            <Link key={s.path} to={s.path} className="glass group p-4 transition hover:border-accent/60">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="font-display font-semibold group-hover:text-accent">{s.label}</h3>
                <span className={`text-[11px] ${s.ready ? 'text-accent' : 'text-violet'}`}>{s.ready ? 'Tayyor' : `${s.stage}-bosqich`}</span>
              </div>
              <p className="text-sm text-muted">{s.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
