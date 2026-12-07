import { Link, useLocation } from 'react-router-dom';
import { SECTIONS } from '../../data/sections';
import { byZ } from '../../data/elements';

/** Sahifalararo yo‘nalish ko‘rsatkichi. */
export function Breadcrumbs() {
  const { pathname } = useLocation();
  if (pathname === '/') return null;

  const crumbs: Array<{ label: string; to?: string }> = [{ label: 'Bosh sahifa', to: '/' }];
  const m = /^\/element\/(\d+)/.exec(pathname);
  if (m) {
    const el = byZ(Number(m[1]));
    crumbs.push({ label: 'Davriy jadval', to: '/jadval' });
    crumbs.push({ label: el ? `${el.name} (${el.symbol})` : 'Element topilmadi' });
  } else {
    const s = SECTIONS.find((x) => x.path === pathname);
    crumbs.push({ label: s ? s.label : 'Sahifa topilmadi' });
  }

  return (
    <nav aria-label="Yo‘nalish ko‘rsatkichi" className="mx-auto max-w-[1500px] px-4 pt-4 text-xs text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {crumbs.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="opacity-50">/</span>}
            {c.to ? (
              <Link to={c.to} className="hover:text-accent">
                {c.label}
              </Link>
            ) : (
              <span className="text-ink">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
