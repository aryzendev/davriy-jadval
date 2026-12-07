import type { ChemElement } from '../data/elements';

export interface Subshell {
  n: number;
  l: number; // 0=s,1=p,2=d,3=f
  count: number;
}

export const L_LETTER = ['s', 'p', 'd', 'f', 'g'];

const CORES: Record<string, string> = {
  He: '1s2',
  Ne: '[He] 2s2 2p6',
  Ar: '[Ne] 3s2 3p6',
  Kr: '[Ar] 3d10 4s2 4p6',
  Xe: '[Kr] 4d10 5s2 5p6',
  Rn: '[Xe] 4f14 5d10 6s2 6p6',
};

function expandString(cfg: string): string {
  return cfg.replace(/\[(\w+)\]/g, (_, s: string) => expandString(CORES[s]));
}

/** Konfiguratsiyani to‘liq pog‘onachalar ro‘yxatiga aylantiradi (n, l bo‘yicha tartiblangan). */
export function parseConfig(cfg: string): Subshell[] {
  const parts = expandString(cfg).trim().split(/\s+/);
  const list: Subshell[] = parts.map((p) => {
    const m = /^(\d)([spdf])(\d+)$/.exec(p);
    if (!m) throw new Error('Konfiguratsiya xato: ' + p);
    return { n: Number(m[1]), l: L_LETTER.indexOf(m[2]), count: Number(m[3]) };
  });
  return list.sort((a, b) => a.n - b.n || a.l - b.l);
}

export const subshellLabel = (s: Subshell) => `${s.n}${L_LETTER[s.l]}`;

/** Energetik qavatlar (K, L, M, …) bo‘yicha elektronlar taqsimoti. */
export function shells(cfg: string): number[] {
  const out: number[] = [];
  for (const s of parseConfig(cfg)) out[s.n - 1] = (out[s.n - 1] ?? 0) + s.count;
  return Array.from(out, (v) => v ?? 0);
}

export const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

/** Klechkovskiy (Madelung) qoidasi bo‘yicha to‘lish tartibi. */
export const MADELUNG_ORDER: Array<[number, number]> = (() => {
  const arr: Array<[number, number]> = [];
  for (let n = 1; n <= 7; n++) for (let l = 0; l < Math.min(n, 4); l++) arr.push([n, l]);
  return arr.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
})();

/** Oxirgi (farqlovchi) elektron joylashgan pog‘onacha — Madelung tartibidagi eng oxirgi band pog‘onacha. */
export function lastSubshell(cfg: string): Subshell {
  const list = parseConfig(cfg);
  return list.reduce((best, s) => {
    const kb = best.n + best.l;
    const ks = s.n + s.l;
    return ks > kb || (ks === kb && s.n > best.n) ? s : best;
  });
}

/**
 * Oxirgi elektronning kvant sonlari.
 * Hund qoidasi bo‘yicha: avval barcha orbitallarga spin yuqoriga (mₛ = +½) bittadan,
 * so‘ng spin pastga (mₛ = −½). mₗ qiymatlari +l dan −l gacha to‘ldiriladi (qabul qilingan shartlilik).
 */
export function lastElectronQuantumNumbers(cfg: string) {
  const s = lastSubshell(cfg);
  const orbitals = 2 * s.l + 1;
  const k = s.count;
  const up = k <= orbitals;
  const idx = up ? k - 1 : k - orbitals - 1;
  return { n: s.n, l: s.l, ml: s.l - idx, ms: up ? 0.5 : -0.5, subshell: s };
}

/** Pog‘onachadagi juftlashmagan elektronlar soni (Hund qoidasi). */
export function unpairedIn(s: Subshell): number {
  const o = 2 * s.l + 1;
  return s.count <= o ? s.count : 2 * o - s.count;
}

export function unpairedTotal(cfg: string): number {
  return parseConfig(cfg).reduce((acc, s) => acc + unpairedIn(s), 0);
}

/** Faqat spin hissasi bo‘yicha magnit moment, μ_B birligida: μ = √(n(n+2)). */
export const spinOnlyMoment = (n: number) => Math.sqrt(n * (n + 2));

/**
 * Valent elektronlar soni (qabul qilingan ta’rif):
 *  s- va p-elementlar: tashqi qavat elektronlari;
 *  d-elementlar: ns + (n−1)d;
 *  f-elementlar: ns + (n−1)d + (n−2)f.
 */
export function valenceElectrons(el: ChemElement): number {
  return valenceSubshells(el).reduce((a, s) => a + s.count, 0);
}

/** Valent pog‘onachalar (orbital diagramma uchun). Tashqi qavat raqami = davr raqami. */
export function valenceSubshells(el: ChemElement): Subshell[] {
  const n = el.period;
  return parseConfig(el.config).filter(
    (s) =>
      s.n === n ||
      ((el.block === 'd' || el.block === 'f') && s.n === n - 1 && s.l === 2) ||
      (el.block === 'f' && s.n === n - 2 && s.l === 3),
  );
}

/** Konfiguratsiyani yuqori indeksli matnga aylantiradi. */
export function prettyConfig(cfg: string): string {
  const sup: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return cfg.replace(/([spdf])(\d+)/g, (_, l: string, c: string) => l + c.split('').map((d) => sup[d]).join(''));
}
