import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSettings, type Settings } from '../../state/settings';

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm text-ink">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <button
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition ${value ? 'border-accent bg-accent/40' : 'border-line bg-bg2'}`}
      >
        <span className={`absolute top-0.5 h-4.5 h-[18px] w-[18px] rounded-full bg-ink transition-all ${value ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const set = (k: keyof Settings) => (v: boolean) => update({ [k]: v } as Partial<Settings>);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Foydalanuvchi sozlamalari"
            className="glass w-full max-w-md p-5"
            initial={{ y: 16, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="h-section">Foydalanuvchi sozlamalari</h2>
              <button className="btn h-8 w-8 p-0" onClick={onClose} aria-label="Yopish">
                ✕
              </button>
            </div>
            <div className="divide-y divide-line/40">
              <div className="flex items-center justify-between gap-4 py-3">
                <span>
                  <span className="block text-sm">Ko‘rinish rejimi</span>
                  <span className="block text-xs text-muted">Tungi yoki kunduzgi rang sxemasi</span>
                </span>
                <div className="flex gap-1">
                  <button className={`btn px-2.5 py-1.5 ${settings.theme === 'dark' ? 'btn-active' : ''}`} onClick={() => update({ theme: 'dark' })}>
                    Tungi
                  </button>
                  <button className={`btn px-2.5 py-1.5 ${settings.theme === 'light' ? 'btn-active' : ''}`} onClick={() => update({ theme: 'light' })}>
                    Kunduzgi
                  </button>
                </div>
              </div>
              <Toggle label="Animatsiyalar" hint="Silliq o‘tishlar va kattalashish effektlari" value={settings.animations} onChange={set('animations')} />
              <Toggle label="Kataklarda atom massasi" hint="Davriy jadval kataklarida nisbiy atom massasini ko‘rsatish" value={settings.showMass} onChange={set('showMass')} />
              <Toggle label="Kataklarda element nomi" hint="O‘zbekcha nomni ko‘rsatish" value={settings.showNames} onChange={set('showNames')} />
            </div>
            <p className="mt-3 text-xs text-muted">Sozlamalar shu brauzerda saqlanadi.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
