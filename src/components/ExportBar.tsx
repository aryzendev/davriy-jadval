import { useRef, useState, type ReactNode } from 'react';
import { downloadCSV, mainSvg, savePNG, saveSVG } from '../lib/exporter';

/**
 * Grafik konteyneri: o‘ng yuqori burchakda SVG / PNG / CSV eksport tugmalari.
 * csv — grafik ma’lumotlari qatorlari (ixtiyoriy).
 */
export function Exportable({ name, csv, children, className = '', image = true }: { name: string; csv?: () => Array<Record<string, unknown>>; children: ReactNode; className?: string; /** false — SVG/PNG tugmalari yo‘q (grafik HTML elementlardan iborat) */ image?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState('');
  const file = name.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'grafik';
  const svg = () => {
    const s = mainSvg(ref.current);
    if (!s) setMsg('Grafik topilmadi');
    return s;
  };
  const btn = 'rounded border border-line/60 bg-panel/85 px-1.5 py-0.5 text-[10px] font-semibold text-muted hover:text-ink';
  return (
    <div ref={ref} className={`group/exp relative ${className}`}>
      {children}
      <div className="absolute right-1 top-0 z-10 flex gap-1 opacity-50 transition group-hover/exp:opacity-100" data-export-bar>
        {image && (<>
        <button
          type="button"
          className={btn}
          title="Grafikni SVG formatida saqlash"
          onClick={() => {
            const s = svg();
            if (s) saveSVG(s, file);
          }}
        >
          SVG
        </button>
        <button
          type="button"
          className={btn}
          title="Grafikni PNG formatida saqlash"
          onClick={async () => {
            const s = svg();
            if (!s) return;
            try {
              await savePNG(s, file);
            } catch {
              setMsg('PNG yaratilmadi');
            }
          }}
        >
          PNG
        </button>
        </>)}
        {csv && (
          <button type="button" className={btn} title="Grafik ma’lumotlarini CSV formatida yuklab olish" onClick={() => downloadCSV(csv(), file + '.csv')}>
            CSV
          </button>
        )}
      </div>
      {msg && <p className="text-xs text-red-400">{msg}</p>}
    </div>
  );
}
