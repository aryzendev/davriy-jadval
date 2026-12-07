import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENTS, CATEGORIES } from '../../data/elements';
import { SECTIONS } from '../../data/sections';
import type { IndexHit } from '../../lib/searchIndex';

interface Hit {
  key: string;
  title: string;
  sub: string;
  to: string;
  badge: string;
}

/** O‘zbekcha apostroflarni yagona ko‘rinishga keltirish. */
const norm = (s: string) => s.toLowerCase().replace(/[‘’`ʻʼ']/g, "'").trim();

export function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const nav = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<IndexHit[] | null>(null);
  const loadIndex = () => {
    if (index) return;
    import('../../lib/searchIndex')
      .then((m) => setIndex(m.buildIndex()))
      .catch(() => setIndex([]));
  };

  const hits = useMemo<Hit[]>(() => {
    const t = norm(q);
    if (!t) return [];
    const out: Hit[] = [];
    // Materiallar, kristallar, mavzular, kalkulyatorlar — aniq formula mosligi birinchi
    const tn = t.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    // Qisqa so‘rovlar (< 4 belgi) faqat so‘z boshidan mos keladi: «gan» → GaN, lekin «markazlashgan» emas
    const words = (s: string) => s.split(/[\s(),·–—/-]+/);
    const extra = (index ?? []).filter((h) => h.exact === tn || (tn.length < 4 ? words(h.text).some((w) => w.startsWith(tn)) : h.text.includes(tn)));
    extra.sort((a, b) => Number(b.exact === tn) - Number(a.exact === tn));
    const exactExtra = extra.filter((h) => h.exact === tn);
    out.push(...exactExtra);
    for (const e of ELEMENTS) {
      const exactSym = e.symbol.toLowerCase() === t;
      if (exactSym || norm(e.name).includes(t) || String(e.z) === t || e.symbol.toLowerCase().startsWith(t)) {
        out.push({
          key: 'e' + e.z,
          title: `${e.name} (${e.symbol})`,
          sub: `Z = ${e.z} · ${CATEGORIES[e.category].label}`,
          to: `/element/${e.z}`,
          badge: e.symbol,
        });
      }
    }
    const els = out.splice(exactExtra.length);
    els.sort((a, b) => (a.badge.toLowerCase() === t ? -1 : b.badge.toLowerCase() === t ? 1 : 0));
    // Elementlar ko‘p bo‘lsa, boshqa natijalarga ham joy qoldiriladi
    out.push(...els.slice(0, extra.length > exactExtra.length ? 4 : 10));
    out.push(...extra.filter((h) => h.exact !== tn));
    for (const s of SECTIONS) {
      if (norm(s.label).includes(t) || norm(s.description).includes(t)) {
        out.push({ key: 's' + s.path, title: s.label, sub: 'Bo‘lim', to: s.path, badge: '§' });
      }
    }
    return out.slice(0, 10).map(({ key, title, sub, to, badge }) => ({ key, title, sub, to, badge }));
  }, [q, index]);

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, []);

  const go = (h: Hit) => {
    nav(h.to);
    setQ('');
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={boxRef} className="relative">
      <label className="flex h-9 items-center gap-2 rounded-xl border border-line/70 bg-bg2/70 px-3 text-sm focus-within:border-accent/70">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            loadIndex();
          }}
          onFocus={() => {
            setOpen(true);
            loadIndex();
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter' && hits[active]) {
              go(hits[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder="Qidiruv: element, material, mavzu…"
          aria-label="Umumiy qidiruv"
          className="w-32 bg-transparent text-ink placeholder:text-muted/80 focus:outline-none sm:w-56"
        />
        <kbd className="hidden rounded border border-line/70 px-1 font-mono text-[10px] text-muted md:inline">Ctrl K</kbd>
      </label>
      {open && q.trim() !== '' && (
        <div className="glass absolute right-0 top-11 z-50 w-[min(92vw,360px)] overflow-hidden p-1.5">
          {hits.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted">Hech narsa topilmadi. Element nomi yoki belgisi, material formulasi (GaAs), kristall, mavzu yoki kalkulyator nomini kiriting.</p>
          ) : (
            <ul role="listbox">
              {hits.map((h, i) => (
                <li key={h.key}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(h)}
                    className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${i === active ? 'bg-accent/15' : ''}`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/70 font-display text-sm font-semibold text-accent">
                      {h.badge}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-ink">{h.title}</span>
                      <span className="block truncate text-xs text-muted">{h.sub}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
