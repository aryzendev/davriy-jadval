import { memo, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ELEMENTS, type ChemElement } from '../../data/elements';
import { buildView, VIEWS, type ViewKey, type ViewSpec } from '../../lib/views';
import { fmt } from '../../lib/format';
import { useSettings } from '../../state/settings';
import { ElementTooltip } from './ElementTooltip';

interface HoverState {
  el: ChemElement;
  rect: DOMRect;
}

export function PeriodicTable({ initialView = 'oddiy' }: { initialView?: ViewKey }) {
  const [view, setView] = useState<ViewKey>(initialView);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const spec = useMemo(() => buildView(view, ELEMENTS), [view]);
  const viewMeta = VIEWS.find((v) => v.key === view)!;

  return (
    <section className="glass p-3 sm:p-5" aria-label="Interaktiv davriy jadval">
      {/* Ko‘rinishlarni tanlash */}
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Davriy jadval ko‘rinishlari">
        {VIEWS.map((v, i) => (
          <button
            key={v.key}
            role="tab"
            aria-selected={view === v.key}
            onClick={() => {
              setView(v.key);
              setHighlight(null);
            }}
            className={`btn px-2.5 py-1.5 text-xs sm:text-[13px] ${view === v.key ? 'btn-active' : ''}`}
          >
            <span className="font-mono text-[10px] opacity-60">{i + 1}</span>
            {v.label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-muted">{viewMeta.hint}</p>

      <div className="-mx-3 overflow-x-auto px-3 pb-2 sm:-mx-5 sm:px-5">
        <div className="pt-grid relative">
          {/* Guruh raqamlari */}
          {ELEMENTS.map((el) => (
            <Cell
              key={el.z}
              el={el}
              spec={spec}
              highlight={highlight}
              onHover={(rect) => setHover(rect ? { el, rect } : null)}
            />
          ))}
          <Placeholder row={6} label="57–71" sub="Lantanoidlar" />
          <Placeholder row={7} label="89–103" sub="Aktinoidlar" />
          <Legend spec={spec} highlight={highlight} setHighlight={setHighlight} />
        </div>
      </div>

      {hover &&
        createPortal(<ElementTooltip el={hover.el} rect={hover.rect} paint={spec.paint(hover.el)} viewLabel={viewMeta.label} />, document.body)}
    </section>
  );
}

const Cell = memo(function Cell({
  el,
  spec,
  highlight,
  onHover,
}: {
  el: ChemElement;
  spec: ViewSpec;
  highlight: string | null;
  onHover: (r: DOMRect | null) => void;
}) {
  const nav = useNavigate();
  const { settings } = useSettings();
  const paint = spec.paint(el);
  const dim = paint.color === null || (highlight !== null && paint.color !== highlight);
  const color = paint.color ?? 'rgb(var(--muted))';

  return (
    <motion.button
      style={{
        gridColumn: el.col,
        gridRow: el.row,
        borderColor: paint.color ? `color-mix(in srgb, ${color} 65%, transparent)` : undefined,
        background: paint.color
          ? `linear-gradient(160deg, color-mix(in srgb, ${color} 30%, transparent), color-mix(in srgb, ${color} 10%, transparent))`
          : undefined,
      }}
      className={`group relative flex aspect-square min-h-[56px] flex-col rounded-md border border-line/50 bg-bg2/50 p-1 text-left outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-accent ${
        dim ? 'opacity-30' : ''
      }`}
      whileHover={settings.animations ? { scale: 1.18, zIndex: 20 } : undefined}
      whileFocus={settings.animations ? { scale: 1.12, zIndex: 20 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      onMouseEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => onHover(null)}
      onFocus={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onBlur={() => onHover(null)}
      onClick={() => nav(`/element/${el.z}`)}
      aria-label={`${el.name}, ${el.symbol}, tartib raqami ${el.z}`}
    >
      <span className="pointer-events-none absolute inset-0 rounded-md opacity-0 transition-opacity group-hover:opacity-100" style={{ boxShadow: `0 0 18px ${color}, inset 0 0 0 1px ${color}` }} />
      <span className="flex justify-between font-mono text-[9px] leading-none text-muted">
        <span>{el.z}</span>
      </span>
      <span className="mt-auto font-display text-[17px] font-bold leading-none text-ink">{el.symbol}</span>
      {settings.showNames && <span className="mt-0.5 truncate text-[8.5px] leading-tight text-ink/80">{el.name}</span>}
      {(settings.showMass || paint.value) && (
        <span className="truncate font-mono text-[8px] leading-tight text-muted">
          {paint.value ?? (el.massIsMassNumber ? `[${el.mass}]` : fmt(el.mass))}
        </span>
      )}
    </motion.button>
  );
});

function Placeholder({ row, label, sub }: { row: number; label: string; sub: string }) {
  return (
    <div
      style={{ gridColumn: 3, gridRow: row }}
      className="flex flex-col items-center justify-center rounded-md border border-dashed border-line/70 text-center"
    >
      <span className="font-mono text-[10px] text-muted">{label}</span>
      <span className="text-[8.5px] text-muted">{sub}</span>
    </div>
  );
}

function Legend({
  spec,
  highlight,
  setHighlight,
}: {
  spec: ViewSpec;
  highlight: string | null;
  setHighlight: (c: string | null) => void;
}) {
  return (
    <div style={{ gridColumn: '3 / 13', gridRow: '1 / 4' }} className="flex flex-col justify-start gap-2 px-3 pt-1">
      {spec.scale && (
        <div>
          <div
            className="h-2.5 w-full max-w-md rounded-full"
            style={{ background: `linear-gradient(90deg, ${spec.scale.stops.join(',')})` }}
          />
          <div className="mt-1 flex max-w-md justify-between font-mono text-[11px] text-muted">
            <span>
              {spec.scale.min} {spec.scale.unit}
            </span>
            <span>
              {spec.scale.max} {spec.scale.unit}
            </span>
          </div>
        </div>
      )}
      {spec.legend.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {spec.legend.map((l) => (
            <button
              key={l.label}
              onMouseEnter={() => setHighlight(l.color)}
              onMouseLeave={() => setHighlight(null)}
              onFocus={() => setHighlight(l.color)}
              onBlur={() => setHighlight(null)}
              className={`chip transition ${highlight === l.color ? 'border-accent text-ink' : ''}`}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
              {l.label}
            </button>
          ))}
        </div>
      )}
      <p className="text-[11px] text-muted">
        <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-line/70 align-middle opacity-40" /> Xira kataklar — ma’lumot mavjud emas.
        Elementni bosing — to‘liq ilmiy profil ochiladi.
      </p>
    </div>
  );
}
