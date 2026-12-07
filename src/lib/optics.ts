/** Optik hisoblar: dielektrik funksiya modellari, optik konstantalar, yutilish chegarasi, PL, IQ detektorlar. */

/** hc, eV·nm (CODATA 2018 asosida). */
export const HC = 1239.84198;
const HBAR_EVS = 6.582119569e-16; // eV·s
const EPS0 = 8.8541878128e-12; // F/m
export const KB_EV = 8.617333262e-5;

export interface DielParams {
  epsInf: number;
  /** Lorentz ossilyatori: rezonans energiyasi E0 (eV), kuchi f (ε(0) − ε∞ ga hissa), so‘nish γ (eV). f = 0 — ossilyator yo‘q. */
  E0: number;
  f: number;
  gamma: number;
  /** Drude: plazma energiyasi ħω_p (eV), so‘nish ħΓ (eV). Ep = 0 — erkin tashuvchilar yo‘q. */
  Ep: number;
  G: number;
}

/** ε(E) = ε∞ + f·E0²/(E0² − E² − iγE) − Ep²/(E² + iΓE). Qaytaradi [ε₁, ε₂]. */
export function epsilon(E: number, p: DielParams): [number, number] {
  let e1 = p.epsInf;
  let e2 = 0;
  if (p.f > 0) {
    const a = p.E0 * p.E0 - E * E;
    const b = p.gamma * E;
    const d = a * a + b * b;
    e1 += (p.f * p.E0 * p.E0 * a) / d;
    e2 += (p.f * p.E0 * p.E0 * b) / d;
  }
  if (p.Ep > 0) {
    const d = E * E * E * E + p.G * p.G * E * E;
    e1 -= (p.Ep * p.Ep * E * E) / d;
    e2 += (p.Ep * p.Ep * p.G * E) / d;
  }
  return [e1, e2];
}

/** ε dan murakkab sindirish ko‘rsatkichi ñ = n + ik. */
export function nk(e1: number, e2: number): [number, number] {
  const m = Math.hypot(e1, e2);
  return [Math.sqrt(Math.max(0, (m + e1) / 2)), Math.sqrt(Math.max(0, (m - e1) / 2))];
}

/** Normal tushishdagi qaytarish koeffitsiyenti (havo/muhit). */
export const reflect = (n: number, k: number) => ((n - 1) ** 2 + k * k) / ((n + 1) ** 2 + k * k);

/** Yutilish koeffitsiyenti α = 4πk/λ, sm⁻¹. */
export const alphaOf = (k: number, E: number) => (4 * Math.PI * k) / ((HC / E) * 1e-7);

/** Optik o‘tkazuvchanlik σ₁ = ε₀ωε₂, S/sm. */
export const sigmaOf = (e2: number, E: number) => (EPS0 * (E / HBAR_EVS) * e2) / 100;

/** Qalinligi d (sm) bo‘lgan plastinka: ko‘p karrali aks etishlar kogerent bo‘lmagan holda yig‘iladi. */
export function slab(R: number, alpha: number, d: number) {
  const x = Math.exp(-alpha * d);
  const T = ((1 - R) ** 2 * x) / (1 - R * R * x * x);
  const Rt = R + ((1 - R) ** 2 * R * x * x) / (1 - R * R * x * x);
  return { T, R: Rt, A: Math.max(0, 1 - T - Rt) };
}

const gauss = (x: number, s: number) => Math.exp((-x * x) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

/**
 * Elliott formulasi (3D, to‘g‘ri ruxsat etilgan o‘tish): eksiton chiziqlari + Sommerfeld ko‘paytuvchisi bilan kuchaygan kontinuum.
 * α ∝ Σ (4π/n³)·Ry·δ(E − Eg + Ry/n²) + Θ(E − Eg)·π·e^{π/√Δ}/sinh(π/√Δ),  Δ = (E − Eg)/Ry.  Gauss kengayishi σ.
 * Kulon ta’sirisiz holat (erkin juftlar): √Δ·Θ(Δ). Natija nisbiy birliklarda.
 */
export function elliott(Es: number[], Eg: number, Ry: number, sig: number) {
  const dE = Es[1] - Es[0];
  const rawC = Es.map((E) => {
    const D = (E - Eg) / Ry;
    if (D <= 0) return 0;
    const x = Math.PI / Math.sqrt(D);
    return x > 30 ? 2 * Math.PI : (Math.PI * Math.exp(x)) / Math.sinh(x);
  });
  const rawF = Es.map((E) => Math.sqrt(Math.max(0, (E - Eg) / Ry)));
  const conv = (raw: number[]) =>
    Es.map((E) => {
      let s = 0;
      for (let j = 0; j < Es.length; j++) s += raw[j] * gauss(E - Es[j], sig) * dE;
      return s;
    });
  const cont = conv(rawC);
  const free = conv(rawF);
  const lines = Es.map((E) => {
    let s = 0;
    for (let n = 1; n <= 30; n++) s += ((4 * Math.PI) / n ** 3) * Ry * gauss(E - (Eg - Ry / (n * n)), sig);
    return s;
  });
  return Es.map((E, i) => ({ E, total: cont[i] + lines[i], cont: cont[i], free: free[i] }));
}

/**
 * Tasmalararo yutilish chegarasi modeli (Tauc ko‘rinishi): α(E) = A·(E − Eg)^r / E, E > Eg;
 * E < Eg da Urbax dumi α = α(Eg + Eu)·exp((E − Eg − Eu)/Eu) (uzluksiz ulanish uchun).
 * r = 1/2 — to‘g‘ri ruxsat etilgan, r = 2 — bilvosita (fonon ishtirokida, soddalashtirilgan).
 */
export function edgeAlpha(E: number, Eg: number, r: number, A: number, Eu: number) {
  const above = (x: number) => (A * Math.pow(x - Eg, r)) / x;
  if (E >= Eg + Eu) return above(E);
  return above(Eg + Eu) * Math.exp((E - Eg - Eu) / Eu);
}

/** Chiziqli regressiya: y = a + b·x. */
export function linfit(pts: Array<{ x: number; y: number }>) {
  const n = pts.length;
  if (n < 2) return { a: 0, b: 0 };
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  }
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { a: (sy - b * sx) / n, b };
}

/**
 * Tasmalararo fotolyuminessensiya (van Rusbruk–Shokli, parabolik zonalar, Boltsman taqsimoti):
 * I(E) ∝ (E − Eg)^{1/2}·exp(−(E − Eg)/kT), Gauss kengayishi σ bilan.
 */
export function plSpectrum(Es: number[], Eg: number, T: number, sig: number) {
  const kT = KB_EV * T;
  const raw = Es.map((E) => (E > Eg ? Math.sqrt(E - Eg) * Math.exp(-(E - Eg) / kT) : 0));
  const dE = Es[1] - Es[0];
  const out = Es.map((E) => {
    let s = 0;
    for (let j = 0; j < Es.length; j++) if (raw[j] > 0) s += raw[j] * gauss(E - Es[j], sig) * dE;
    return s;
  });
  const mx = Math.max(...out, 1e-30);
  return out.map((v) => v / mx);
}

/** Hg₁₋ₓCdₓTe taqiqlangan soha kengligi (Hansen–Shmit–Kasselman, 1982), eV. */
export const hgcdteEg = (x: number, T: number) => -0.302 + 1.93 * x - 0.81 * x * x + 0.832 * x ** 3 + 5.35e-4 * T * (1 - 2 * x);

/** Kesish to‘lqin uzunligi, μm. */
export const cutoffUm = (Eg: number) => (Eg > 0 ? HC / Eg / 1000 : Infinity);
