import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SECTIONS } from '../../data/sections';
import { useSettings } from '../../state/settings';
import { SearchBox } from './SearchBox';
import { SettingsDialog } from './SettingsDialog';

export function TopNav() {
  const { settings, update } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/50 bg-bg/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-2.5">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Bosh sahifa">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-accent/50 bg-accent/10 font-display text-sm font-bold text-accent shadow-glow">
            Si
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block font-display text-sm font-semibold">Davriy jadval</span>
            <span className="block text-[11px] text-muted">Yarimo‘tkazgichlar va qattiq jismlar fizikasi</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <SearchBox />
          <button
            className="btn h-9 w-9 p-0"
            title={settings.theme === 'dark' ? 'Kunduzgi ko‘rinishga o‘tish' : 'Tungi ko‘rinishga o‘tish'}
            aria-label="Ko‘rinish rejimini almashtirish"
            onClick={() => update({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          >
            {settings.theme === 'dark' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            )}
          </button>
          <button className="btn h-9 w-9 p-0" title="Foydalanuvchi sozlamalari" aria-label="Sozlamalar" onClick={() => setSettingsOpen(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </button>
          <button
            className="btn h-9 w-9 p-0 xl:hidden"
            aria-label="Menyuni ochish"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Keng ekranlar uchun doimiy menyu */}
      <nav className="mx-auto hidden max-w-[1500px] px-4 pb-2 xl:block" aria-label="Asosiy menyu">
        <ul className="flex flex-wrap gap-1">
          {SECTIONS.map((s, i) => (
            <li key={s.path}>
              <NavLink
                to={s.path}
                end={s.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] transition ${
                    isActive ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-bg2 hover:text-ink'
                  }`
                }
              >
                <span className="font-mono text-[10px] opacity-60">{i + 1}</span>
                {s.label}
                {!s.ready && <span className="h-1.5 w-1.5 rounded-full bg-violet/70" title="Ishlab chiqilmoqda" />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Mobil menyu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line/50 xl:hidden"
            aria-label="Asosiy menyu"
          >
            <ul className="mx-auto grid max-w-[1500px] grid-cols-1 gap-1 p-3 sm:grid-cols-2">
              {SECTIONS.map((s, i) => (
                <li key={s.path}>
                  <NavLink
                    to={s.path}
                    end={s.path === '/'}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                        isActive ? 'bg-accent/15 text-accent' : 'text-ink hover:bg-bg2'
                      }`
                    }
                  >
                    <span className="font-mono text-xs text-muted">{i + 1}.</span>
                    {s.label}
                    {!s.ready && <span className="ml-auto text-[11px] text-violet">{s.stage}-bosqich</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
