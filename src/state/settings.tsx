import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface Settings {
  theme: 'dark' | 'light';
  animations: boolean;
  showMass: boolean;
  showNames: boolean;
}

const DEFAULTS: Settings = { theme: 'dark', animations: true, showMass: true, showNames: true };
const KEY = 'dj-sozlamalar';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* brauzer xotirasi mavjud emas — standart sozlamalar */
  }
  return DEFAULTS;
}

interface Ctx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('no-anim', !settings.animations);
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* saqlab bo‘lmadi — e’tiborsiz qoldiriladi */
    }
  }, [settings]);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  return <SettingsContext.Provider value={{ settings, update }}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('SettingsProvider topilmadi');
  return ctx;
}
