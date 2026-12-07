import {
  CATEGORIES,
  CRYSTAL_LABEL,
  MAGNET_LABEL,
  type ChemElement,
  type Crystal,
  type Magnet,
} from '../data/elements';
import { ELEMENT_BANDGAPS, SEMICONDUCTOR_ROLE, SEMIMETALS } from '../data/semiconductor-notes';
import { fmt, NO_DATA } from './format';

export type ViewKey =
  | 'oddiy'
  | 'yarim'
  | 'otkaz'
  | 'tirqish'
  | 'kristall'
  | 'radius'
  | 'em'
  | 'konfig'
  | 'magnit';

export const VIEWS: Array<{ key: ViewKey; label: string; hint: string }> = [
  { key: 'oddiy', label: 'Oddiy davriy jadval', hint: 'Elementlar kimyoviy turkumlari bo‘yicha.' },
  { key: 'yarim', label: 'Yarimo‘tkazgich elementlari', hint: 'Yarimo‘tkazgich materiallari va texnologiyasida qo‘llanilishi bo‘yicha.' },
  { key: 'otkaz', label: 'Elektr o‘tkazuvchanlik', hint: 'Oddiy moddaning 298 K dagi o‘tkazuvchanlik turi (sifat jihatdan).' },
  { key: 'tirqish', label: 'Taqiqlangan soha kengligi', hint: 'Oddiy moddaning Eg qiymati, eV. Faqat yarimo‘tkazgich allotroplar.' },
  { key: 'kristall', label: 'Kristall tuzilishi', hint: 'Normal sharoitdagi (gazlar uchun — qattiq holatdagi) kristall tuzilishi.' },
  { key: 'radius', label: 'Atom radiusi', hint: 'Empirik atom radiusi, pm (Slater, 1964).' },
  { key: 'em', label: 'Elektromanfiylik', hint: 'Poling shkalasi bo‘yicha elektromanfiylik (o‘lchamsiz).' },
  { key: 'konfig', label: 'Elektron konfiguratsiyasi', hint: 'Elektron bloklari: s, p, d, f.' },
  { key: 'magnit', label: 'Magnit xususiyatlar', hint: 'Oddiy moddaning 298 K dagi magnit tartibi.' },
];

export interface CellPaint {
  color: string | null; // null — ma’lumot yo‘q (xira)
  value?: string;
}

export interface LegendItem {
  label: string;
  color: string;
}

export interface ViewSpec {
  paint: (e: ChemElement) => CellPaint;
  legend: LegendItem[];
  scale?: { min: string; max: string; unit: string; stops: string[] };
}

const SEQ = ['#1b2f6b', '#2563eb', '#22d3ee', '#a78bfa', '#f472b6'];

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function seqColor(t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (SEQ.length - 1);
  const i = Math.min(SEQ.length - 2, Math.floor(x));
  const f = x - i;
  const a = hexToRgb(SEQ[i]);
  const b = hexToRgb(SEQ[i + 1]);
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

const ROLE_COLORS = {
  asos: '#22d3ee',
  legirlovchi: '#a78bfa',
  birikma: '#4dabf7',
  texnologik: '#94a3b8',
} as const;
const ROLE_LABEL = {
  asos: 'Asosiy elementar yarimo‘tkazgich',
  legirlovchi: 'Legirlovchi aralashma',
  birikma: 'Yarimo‘tkazgich birikmalari tarkibida',
  texnologik: 'Texnologik jarayon / dielektrik / kontakt',
} as const;

export type Conductivity = 'metall' | 'yarim' | 'semimetall' | 'dielektrik';
const COND_COLORS: Record<Conductivity, string> = {
  metall: '#ffd43b',
  yarim: '#22d3ee',
  semimetall: '#38d9a9',
  dielektrik: '#6366f1',
};
const COND_LABEL: Record<Conductivity, string> = {
  metall: 'O‘tkazgich (metall)',
  yarim: 'Yarimo‘tkazgich',
  semimetall: 'Yarim metall (semimetall)',
  dielektrik: 'Dielektrik (izolyator)',
};

export function conductivity(e: ChemElement): Conductivity | null {
  if (e.predicted || e.symbol === 'At' || e.symbol === 'Fr') return null;
  if (SEMIMETALS.includes(e.symbol)) return 'semimetall';
  if (['Si', 'Ge', 'B', 'Se', 'Te', 'P', 'I', 'C'].includes(e.symbol)) return 'yarim';
  if (['nm', 'hal', 'ng'].includes(e.category)) return 'dielektrik';
  return 'metall';
}

const CRYSTAL_COLORS: Record<Crystal, string> = {
  sc: '#f472b6',
  bcc: '#ff8787',
  fcc: '#ffd43b',
  hcp: '#69db7c',
  dhcp: '#38d9a9',
  dia: '#22d3ee',
  hex: '#4dabf7',
  rho: '#a78bfa',
  orth: '#e599f7',
  tet: '#ffa94d',
  mono: '#94a3b8',
  cub: '#f783ac',
};

const MAGNET_COLORS: Record<Magnet, string> = {
  d: '#4dabf7',
  p: '#a78bfa',
  f: '#ff6b6b',
  a: '#ffa94d',
};

const BLOCK_COLORS = { s: '#ff6b81', p: '#4dabf7', d: '#ffd43b', f: '#b197fc' } as const;

export function buildView(key: ViewKey, elements: ChemElement[]): ViewSpec {
  switch (key) {
    case 'oddiy':
      return {
        paint: (e) => ({ color: CATEGORIES[e.category].color }),
        legend: Object.values(CATEGORIES).map((c) => ({ label: c.label, color: c.color })),
      };
    case 'yarim':
      return {
        paint: (e) => {
          const r = SEMICONDUCTOR_ROLE[e.symbol];
          return { color: r ? ROLE_COLORS[r] : null };
        },
        legend: (Object.keys(ROLE_COLORS) as Array<keyof typeof ROLE_COLORS>).map((k) => ({
          label: ROLE_LABEL[k],
          color: ROLE_COLORS[k],
        })),
      };
    case 'otkaz':
      return {
        paint: (e) => {
          const c = conductivity(e);
          return { color: c ? COND_COLORS[c] : null };
        },
        legend: (Object.keys(COND_COLORS) as Conductivity[]).map((k) => ({ label: COND_LABEL[k], color: COND_COLORS[k] })),
      };
    case 'tirqish': {
      const max = 5.5;
      return {
        paint: (e) => {
          const g = ELEMENT_BANDGAPS[e.symbol];
          if (g) return { color: seqColor(g.eg / max), value: `${g.approx ? '≈' : ''}${fmt(g.eg)} eV` };
          if (conductivity(e) === 'metall') return { color: 'rgb(120,128,150)', value: 'metall' };
          return { color: null };
        },
        legend: [{ label: 'Metall (taqiqlangan soha yo‘q)', color: 'rgb(120,128,150)' }],
        scale: { min: '0', max: '5,5', unit: 'eV', stops: SEQ },
      };
    }
    case 'kristall':
      return {
        paint: (e) => ({ color: e.crystal ? CRYSTAL_COLORS[e.crystal] : null }),
        legend: (Object.keys(CRYSTAL_COLORS) as Crystal[]).map((k) => ({ label: CRYSTAL_LABEL[k], color: CRYSTAL_COLORS[k] })),
      };
    case 'radius':
      return numeric(elements, (e) => e.radius, 'pm', 0);
    case 'em':
      return numeric(elements, (e) => e.en, '', 2);
    case 'konfig':
      return {
        paint: (e) => ({ color: BLOCK_COLORS[e.block] }),
        legend: (Object.keys(BLOCK_COLORS) as Array<keyof typeof BLOCK_COLORS>).map((k) => ({
          label: `${k}-blok`,
          color: BLOCK_COLORS[k],
        })),
      };
    case 'magnit':
      return {
        paint: (e) => ({ color: e.magnet ? MAGNET_COLORS[e.magnet] : null }),
        legend: (Object.keys(MAGNET_COLORS) as Magnet[]).map((k) => ({ label: MAGNET_LABEL[k], color: MAGNET_COLORS[k] })),
      };
  }
}

function numeric(elements: ChemElement[], get: (e: ChemElement) => number | null, unit: string, digits: number): ViewSpec {
  const vals = elements.map(get).filter((v): v is number => v !== null);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  return {
    paint: (e) => {
      const v = get(e);
      if (v === null) return { color: null };
      return { color: seqColor((v - min) / (max - min)), value: `${fmt(v, digits)}${unit ? ' ' + unit : ''}` };
    },
    legend: [],
    scale: { min: fmt(min, digits), max: fmt(max, digits), unit, stops: SEQ },
  };
}

export const NO_DATA_LABEL = NO_DATA;
