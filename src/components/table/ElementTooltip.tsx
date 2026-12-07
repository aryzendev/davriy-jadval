import { CATEGORIES, type ChemElement } from '../../data/elements';
import { SEMICONDUCTOR_NOTES } from '../../data/semiconductor-notes';
import { prettyConfig, valenceElectrons } from '../../lib/electron';
import { fmt } from '../../lib/format';
import type { CellPaint } from '../../lib/views';

const W = 300;

export function ElementTooltip({ el, rect, paint, viewLabel }: { el: ChemElement; rect: DOMRect; paint: CellPaint; viewLabel: string }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = rect.right + 12;
  if (left + W > vw - 8) left = rect.left - W - 12;
  if (left < 8) left = Math.max(8, Math.min(vw - W - 8, rect.left));
  let top = rect.top - 10;
  const estH = 270;
  if (top + estH > vh - 8) top = Math.max(8, vh - estH - 8);

  const cat = CATEGORIES[el.category];
  const note = SEMICONDUCTOR_NOTES[el.symbol];

  return (
    <div
      role="tooltip"
      className="glass pointer-events-none fixed z-[70] p-3.5 text-sm"
      style={{ left, top, width: W, borderColor: cat.color + '88' }}
    >
      <div className="flex items-start gap-3">
        <div
          className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border font-display text-xl font-bold"
          style={{ borderColor: cat.color, color: cat.color, background: cat.color + '1a' }}
        >
          {el.symbol}
        </div>
        <div className="min-w-0">
          <div className="font-display text-base font-semibold leading-tight">{el.name}</div>
          <div className="text-xs" style={{ color: cat.color }}>
            {cat.label}
            {el.predicted && <span className="text-muted"> · nazariy bashorat</span>}
          </div>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted">Atom raqami</dt>
        <dd className="font-mono">{el.z}</dd>
        <dt className="text-muted">Atom massasi</dt>
        <dd className="font-mono">{el.massIsMassNumber ? `[${el.mass}]` : fmt(el.mass)}</dd>
        <dt className="text-muted">Konfiguratsiya</dt>
        <dd className="font-mono">{prettyConfig(el.config)}</dd>
        <dt className="text-muted">Valent elektronlar</dt>
        <dd className="font-mono">{valenceElectrons(el)}</dd>
        {paint.value && (
          <>
            <dt className="text-muted">{viewLabel}</dt>
            <dd className="font-mono">{paint.value}</dd>
          </>
        )}
      </dl>
      <div className="mt-2.5 border-t border-line/50 pt-2 text-xs leading-relaxed">
        <span className="text-accent">Yarimo‘tkazgichlar fizikasidagi ahamiyati: </span>
        <span className="text-ink/90">{note ?? 'Yarimo‘tkazgich texnologiyasida keng qo‘llanilishi qayd etilmagan.'}</span>
      </div>
    </div>
  );
}
