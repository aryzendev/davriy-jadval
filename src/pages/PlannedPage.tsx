import { Link } from 'react-router-dom';
import type { Section } from '../data/sections';

/** Hali ishlab chiqilmagan bo‘lim — rejalashtirilgan tarkib halol ko‘rsatiladi. */
export function PlannedPage({ section }: { section: Section }) {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8">
      <div className="glass p-6 sm:p-8">
        <p className="chip mb-4 border-violet/60 text-violet">
          <span className="h-1.5 w-1.5 rounded-full bg-violet" /> {section.stage}-bosqichda ishlab chiqiladi
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{section.label}</h1>
        <p className="mt-2 text-muted">{section.description}</p>
        {section.planned && (
          <>
            <h2 className="h-section mb-2 mt-6">Rejalashtirilgan imkoniyatlar</h2>
            <ul className="space-y-2">
              {section.planned.map((p) => (
                <li key={p} className="flex gap-2.5 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-6 text-sm text-muted">
          Ushbu bo‘lim hozircha mavjud emas. Ayni paytda{' '}
          <Link to="/jadval" className="text-accent hover:underline">
            davriy jadval
          </Link>{' '}
          va elementlarning ilmiy profillaridan foydalanishingiz mumkin.
        </p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-bold">Sahifa topilmadi</h1>
      <p className="mt-2 text-muted">So‘ralgan manzil mavjud emas.</p>
      <Link to="/" className="btn mt-6">
        Bosh sahifaga qaytish
      </Link>
    </div>
  );
}
