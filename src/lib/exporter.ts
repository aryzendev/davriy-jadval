/** Eksport yordamchilari: fayl yuklab olish, CSV/JSON, SVG/PNG, buferga nusxalash. */

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(text: string, name: string, mime: string) {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), name);
}

const csvCell = (v: unknown) => {
  if (v == null) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Obyektlar massividan CSV (UTF-8, BOM bilan — Excel o‘zbekcha harflarni to‘g‘ri o‘qishi uchun). */
export function toCSV(rows: Array<Record<string, unknown>>, cols?: string[]): string {
  const keys = cols ?? Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return '﻿' + [keys.join(','), ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(','))].join('\n');
}

export const downloadCSV = (rows: Array<Record<string, unknown>>, name: string, cols?: string[]) => downloadText(toCSV(rows, cols), name, 'text/csv');
export const downloadJSON = (data: unknown, name: string) => downloadText(JSON.stringify(data, null, 2), name, 'application/json');

export async function copyText(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = s;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** SVG ni mustaqil faylga aylantirish: CSS o‘zgaruvchilari (rgb(var(--x))) joriy mavzu qiymatlari bilan almashtiriladi. */
export function svgString(svg: SVGSVGElement): { text: string; w: number; h: number } {
  const r = svg.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width));
  const h = Math.max(1, Math.round(r.height));
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue('--panel').trim();
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  const vb = clone.getAttribute('viewBox')!.split(/\s+/).map(Number);
  rect.setAttribute('x', String(vb[0]));
  rect.setAttribute('y', String(vb[1]));
  rect.setAttribute('width', String(vb[2]));
  rect.setAttribute('height', String(vb[3]));
  rect.setAttribute('fill', `rgb(${bg})`);
  clone.insertBefore(rect, clone.firstChild);
  let text = new XMLSerializer().serializeToString(clone);
  text = text.replace(/rgb\(var\(--([a-z0-9-]+)\)(?:\s*\/\s*([\d.]+))?\)/g, (_, name: string, a?: string) => {
    const v = cs.getPropertyValue('--' + name).trim().split(/\s+/).join(',');
    return a ? `rgba(${v},${a})` : `rgb(${v})`;
  });
  text = text.replace(/font-family="[^"]*"/g, 'font-family="Inter, Arial, sans-serif"');
  return { text: '<?xml version="1.0" encoding="UTF-8"?>\n' + text, w, h };
}

export function saveSVG(svg: SVGSVGElement, name: string) {
  downloadText(svgString(svg).text, name.endsWith('.svg') ? name : name + '.svg', 'image/svg+xml');
}

export function savePNG(svg: SVGSVGElement, name: string, scale = 2): Promise<void> {
  const { text, w, h } = svgString(svg);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * scale;
      c.height = h * scale;
      const ctx = c.getContext('2d')!;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob((b) => {
        if (b) downloadBlob(b, name.endsWith('.png') ? name : name + '.png');
        resolve();
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('SVG rasmga aylantirilmadi'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
  });
}

/** Konteyner ichidagi eng katta SVG (Recharts grafigi yoki qo‘lda chizilgan diagramma). */
export function mainSvg(root: HTMLElement | null): SVGSVGElement | null {
  if (!root) return null;
  const all = Array.from(root.querySelectorAll('svg')) as SVGSVGElement[];
  let best: SVGSVGElement | null = null;
  let area = 0;
  for (const s of all) {
    const r = s.getBoundingClientRect();
    if (r.width * r.height > area) {
      area = r.width * r.height;
      best = s;
    }
  }
  return best;
}
