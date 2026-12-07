import type { SemiMaterial } from '../data/semiconductors';

/** Boltsman doimiysi, eV/K (CODATA 2018, aniq). */
export const KB_EV = 8.617333262e-5;

/**
 * Parabolik zona uchun samarali holatlar zichligi:
 * Nc = 2·(2π m* kT / h²)^{3/2} = 2,509·10¹⁹ · (m* / m₀)^{3/2} · (T / 300)^{3/2} sm⁻³.
 */
const NC300 = 2.509e19;

/** Holatlar zichligi g(E) = G0 · (m* / m₀)^{3/2} · √E, sm⁻³·eV⁻¹ (E — zona chetidan, eV). */
export const G0 = 6.812e21;

export function egAt(m: SemiMaterial, T: number): { eg: number; model: boolean } {
  const eg300 = m.v.eg ?? 0;
  if (!m.varshni) return { eg: eg300, model: false };
  const { eg0, alpha, beta } = m.varshni;
  return { eg: eg0 - (alpha * T * T) / (T + beta), model: true };
}

export const effDos = (mass: number, T: number) => NC300 * Math.pow(mass, 1.5) * Math.pow(T / 300, 1.5);

export interface CarrierState {
  T: number;
  kT: number;
  eg: number;
  egModel: boolean;
  Nc: number;
  Nv: number;
  ni: number;
  n: number;
  p: number;
  /** Energiyalar valent zona shipidan (Ev = 0) hisoblangan, eV */
  Ec: number;
  Ei: number;
  Ef: number;
  degenerate: boolean;
}

/**
 * Elektroneytrallik sharti (aralashmalar to‘liq ionlashgan deb olinadi):
 * n − p = Nd − Na, n·p = ni². Fermi sathi Boltsman yaqinlashuvida.
 */
export function carriers(m: SemiMaterial, T: number, Nd: number, Na: number): CarrierState {
  const kT = KB_EV * T;
  const { eg, model } = egAt(m, T);
  const me = m.v.me ?? 1;
  const mh = m.v.mh ?? 1;
  const Nc = effDos(me, T);
  const Nv = effDos(mh, T);
  const ni = Math.sqrt(Nc * Nv) * Math.exp(-eg / (2 * kT));
  const D = Nd - Na;
  let n: number;
  let p: number;
  if (D >= 0) {
    n = D / 2 + Math.sqrt((D / 2) ** 2 + ni * ni);
    p = (ni * ni) / n;
  } else {
    p = -D / 2 + Math.sqrt((D / 2) ** 2 + ni * ni);
    n = (ni * ni) / p;
  }
  const Ec = eg;
  const Ei = eg / 2 + 0.75 * kT * Math.log(mh / me);
  const Ef = n >= p ? Ec - kT * Math.log(Nc / n) : kT * Math.log(Nv / p);
  const degenerate = n > 0.1 * Nc || p > 0.1 * Nv;
  return { T, kT, eg, egModel: model, Nc, Nv, ni, n, p, Ec, Ei, Ef, degenerate };
}

/** Fermi–Dirak taqsimoti. */
export const fermi = (E: number, Ef: number, kT: number) => 1 / (1 + Math.exp((E - Ef) / kT));

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

/** 1,45 × 10¹⁰ ko‘rinishidagi ilmiy yozuv. */
export function fmtSci(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  const mant = v / Math.pow(10, e);
  const ms = mant.toFixed(digits).replace('.', ',');
  const es = String(e)
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');
  return `${ms} × 10${es}`;
}
