/** Qattiq jismlar nazariyasi uchun hisoblash funksiyalari. */
import { add, cross, dot, mul, norm, sub, type V3 } from './crystal';

/** ħ²/(2m₀) = 3,81 eV·Å² */
export const HB2M = 3.81;
export const KB = 8.617333262e-5; // eV/K

/** Simmetrik matritsaning xos qiymatlari (Yakobi usuli), o‘sish tartibida. */
export function eigSym(A0: number[][]): number[] {
  const n = A0.length;
  const A = A0.map((r) => r.slice());
  for (let sweep = 0; sweep < 50; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-14) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
      }
  }
  return A.map((r, i) => r[i]).sort((x, y) => x - y);
}

/**
 * Kronig–Penni modeli (delta-potensiallar zanjiri): cos(ka) = cos(αa) + P·sin(αa)/(αa), E = ħ²α²/2m.
 * Qaytaradi: ruxsat etilgan holatlar (ka ∈ [0, π], E eV da).
 */
export function kronigPenney(P: number, a: number, Emax: number) {
  const E0 = HB2M / (a * a);
  const pts: Array<{ ka: number; E: number }> = [];
  const xmax = Math.sqrt(Emax / E0);
  for (let i = 1; i <= 3000; i++) {
    const x = (xmax * i) / 3000;
    const rhs = Math.cos(x) + (P * Math.sin(x)) / x;
    if (Math.abs(rhs) <= 1) pts.push({ ka: Math.acos(rhs), E: E0 * x * x });
  }
  return pts;
}

/** 1D deyarli erkin elektron: V(x) = 2U·cos(Gx), 2N+1 ta yassi to‘lqin bazisida markaziy tenglama. */
export function nfeBands1D(U: number, a: number, nb = 4, N = 4, steps = 80) {
  const G = (2 * Math.PI) / a;
  const rows: Array<Record<string, number>> = [];
  for (let i = 0; i <= steps; i++) {
    const k = (-Math.PI / a) + ((2 * Math.PI) / a) * (i / steps);
    const M: number[][] = [];
    for (let p = -N; p <= N; p++) {
      const row: number[] = [];
      for (let q = -N; q <= N; q++) row.push(p === q ? HB2M * (k - p * G) ** 2 : Math.abs(p - q) === 1 ? U : 0);
      M.push(row);
    }
    const ev = eigSym(M);
    const r: Record<string, number> = { k: (k * a) / Math.PI };
    for (let b = 0; b < nb; b++) r['b' + b] = ev[b];
    // erkin elektron (taqqoslash uchun, eng past nb ta tarmoq)
    const free = Array.from({ length: 2 * N + 1 }, (_, j) => HB2M * (k - (j - N) * G) ** 2).sort((x, y) => x - y);
    for (let b = 0; b < nb; b++) r['f' + b] = free[b];
    rows.push(r);
  }
  return rows;
}

/** Kvadrat panjarada kuchli bog‘lanish: E = −2t(cos kx a + cos ky a) − 4t′·cos kx a·cos ky a (a = 1). */
export const tb2d = (kx: number, ky: number, t: number, tp: number) => -2 * t * (Math.cos(kx) + Math.cos(ky)) - 4 * tp * Math.cos(kx) * Math.cos(ky);

/** Γ → X → M → Γ yo‘li bo‘yicha zona va holatlar zichligi (Brillyuen zonasini to‘r bo‘yicha hisoblab, gistogramma). */
export function tbPathAndDos(t: number, tp: number) {
  const path: Array<{ s: number; E: number; label?: string }> = [];
  const seg = (a: [number, number], b: [number, number], s0: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const u = i / n;
      path.push({ s: s0 + u, E: tb2d(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, t, tp) });
    }
  };
  const P = Math.PI;
  seg([0, 0], [P, 0], 0, 50);
  seg([P, 0], [P, P], 1, 50);
  seg([P, P], [0, 0], 2, 70);
  path.push({ s: 3, E: tb2d(0, 0, t, tp) });
  const N = 300;
  const vals: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) vals.push(tb2d(-P + ((i + 0.5) * 2 * P) / N, -P + ((j + 0.5) * 2 * P) / N, t, tp));
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of vals) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const bins = 80;
  const h = new Array(bins).fill(0);
  for (const v of vals) h[Math.min(bins - 1, Math.floor(((v - lo) / (hi - lo)) * bins))]++;
  const dE = (hi - lo) / bins;
  const dos = h.map((c, i) => ({ E: lo + (i + 0.5) * dE, g: c / (vals.length * dE) }));
  return { path, dos };
}

/** Ikki atomli zanjir fonon dispersiyasi: akustik va optik tarmoqlar (ω birliklarida √(C/m₀)). */
export function diatomic(M1: number, M2: number, C: number, steps = 60) {
  const rows: Array<{ q: number; ac: number; op: number }> = [];
  const s = 1 / M1 + 1 / M2;
  for (let i = 0; i <= steps; i++) {
    const qa = (Math.PI * i) / steps;
    const d = Math.sqrt(Math.max(0, s * s - (4 * Math.sin(qa / 2) ** 2) / (M1 * M2)));
    rows.push({ q: qa / Math.PI, ac: Math.sqrt(Math.max(0, C * (s - d))), op: Math.sqrt(C * (s + d)) });
  }
  return rows;
}

/** Debay modeli: C/(3NkB) = 3(T/θ)³ ∫₀^{θ/T} x⁴eˣ/(eˣ−1)² dx. */
export function debyeC(T: number, theta: number) {
  if (T <= 0) return 0;
  const xm = theta / T;
  const n = 200;
  let s = 0;
  for (let i = 1; i <= n; i++) {
    const x = (xm * (i - 0.5)) / n;
    const ex = Math.exp(x);
    s += (x ** 4 * ex) / (ex - 1) ** 2;
  }
  return 3 * (T / theta) ** 3 * s * (xm / n);
}

/** Eynshteyn modeli: C/(3NkB) = (θ/T)² e^{θ/T}/(e^{θ/T} − 1)². */
export function einsteinC(T: number, theta: number) {
  if (T <= 0) return 0;
  const x = theta / T;
  if (x > 700) return 0;
  const ex = Math.exp(x);
  return (x * x * ex) / (ex - 1) ** 2;
}

export type CubicType = 'sc' | 'bcc' | 'fcc' | 'diamond';

/** An’anaviy kubik yacheykadagi bazis (kasr koordinatalar). */
export const CUBIC_BASIS: Record<CubicType, V3[]> = {
  sc: [[0, 0, 0]],
  bcc: [
    [0, 0, 0],
    [0.5, 0.5, 0.5],
  ],
  fcc: [
    [0, 0, 0],
    [0, 0.5, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0.5, 0],
  ],
  diamond: [
    [0, 0, 0],
    [0, 0.5, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0.5, 0],
    [0.25, 0.25, 0.25],
    [0.25, 0.75, 0.75],
    [0.75, 0.25, 0.75],
    [0.75, 0.75, 0.25],
  ],
};

export const sf2 = (basis: V3[], h: number, k: number, l: number) => {
  let re = 0;
  let im = 0;
  for (const f of basis) {
    const ph = 2 * Math.PI * (h * f[0] + k * f[1] + l * f[2]);
    re += Math.cos(ph);
    im += Math.sin(ph);
  }
  return re * re + im * im;
};

/**
 * Kukun rentgenogrammasi (sxematik): I ∝ Σ|F|² · (1 + cos²2θ)/(sin²θ·cosθ), atom sochilish omili f = const.
 * Bir xil h²+k²+l² li barcha tekisliklar (takrorlanish soni) yig‘iladi.
 */
export function powderPattern(type: CubicType, a: number, lambda: number) {
  const basis = CUBIC_BASIS[type];
  const byS = new Map<number, { I: number; hkl: string }>();
  const N = 6;
  for (let h = -N; h <= N; h++)
    for (let k = -N; k <= N; k++)
      for (let l = -N; l <= N; l++) {
        const s = h * h + k * k + l * l;
        if (s === 0) continue;
        const F2 = sf2(basis, h, k, l);
        if (F2 < 1e-6) continue;
        const sinT = (lambda * Math.sqrt(s)) / (2 * a);
        if (sinT >= 1) continue;
        const th = Math.asin(sinT);
        const lp = (1 + Math.cos(2 * th) ** 2) / (Math.sin(th) ** 2 * Math.cos(th));
        const cur = byS.get(s);
        const lab = [Math.abs(h), Math.abs(k), Math.abs(l)].sort((x, y) => y - x).join('');
        if (cur) {
          cur.I += F2 * lp;
          if (!cur.hkl.split('/').includes(lab)) cur.hkl += '/' + lab;
        } else byS.set(s, { I: F2 * lp, hkl: lab });
      }
  const rows = [...byS.entries()].map(([s, v]) => ({ s, hkl: v.hkl, d: a / Math.sqrt(s), tt: (2 * Math.asin((lambda * Math.sqrt(s)) / (2 * a)) * 180) / Math.PI, I: v.I }));
  const mx = Math.max(...rows.map((r) => r.I), 1e-12);
  return rows.map((r) => ({ ...r, I: (100 * r.I) / mx })).sort((x, y) => x.tt - y.tt);
}

/** Brillyuen funksiyasi B_J(x). */
export function brillouin(J: number, x: number) {
  if (Math.abs(x) < 1e-6) return ((J + 1) / (3 * J)) * x;
  const a = (2 * J + 1) / (2 * J);
  const b = 1 / (2 * J);
  return a / Math.tanh(a * x) - b / Math.tanh(b * x);
}

/** BCS energetik tirqishining harorat bog‘liqligi — keng qo‘llaniladigan interpolyatsiya: Δ(T) ≈ Δ₀·tanh(1,74·√(Tc/T − 1)). */
export const bcsGap = (t: number) => (t >= 1 ? 0 : t <= 0 ? 1 : Math.tanh(1.74 * Math.sqrt(1 / t - 1)));

/** Kub panjaralar uchun primitiv vektorlar (a = 1) va teskari panjara vektorlari (2π/a birligida, ya’ni bᵢ·aⱼ = δᵢⱼ). */
export function primitive(type: 'sc' | 'bcc' | 'fcc'): [V3, V3, V3] {
  if (type === 'sc')
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  if (type === 'bcc')
    return [
      [-0.5, 0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, 0.5, -0.5],
    ];
  return [
    [0, 0.5, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0.5, 0],
  ];
}

export function reciprocalOf(A: [V3, V3, V3]): [V3, V3, V3] {
  const V = dot(A[0], cross(A[1], A[2]));
  return [mul(cross(A[1], A[2]), 1 / V), mul(cross(A[2], A[0]), 1 / V), mul(cross(A[0], A[1]), 1 / V)];
}

/** Vigner–Zeyts yacheykasi (yoki 1-Brillyuen zonasi): {k : k·G ≤ |G|²/2}. Uchlar va qirralar. */
export function voronoiCell(B: [V3, V3, V3]) {
  const Gs: V3[] = [];
  for (let h = -2; h <= 2; h++)
    for (let k = -2; k <= 2; k++)
      for (let l = -2; l <= 2; l++) if (h || k || l) Gs.push(add(add(mul(B[0], h), mul(B[1], k)), mul(B[2], l)));
  Gs.sort((x, y) => norm(x) - norm(y));
  const planes = Gs.slice(0, 26).map((g) => ({ n: g, d: dot(g, g) / 2 }));
  const verts: Array<{ p: V3; on: number[] }> = [];
  const eps = 1e-7;
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++)
      for (let k = j + 1; k < planes.length; k++) {
        const [a, b, c] = [planes[i], planes[j], planes[k]];
        const det = dot(a.n, cross(b.n, c.n));
        if (Math.abs(det) < 1e-9) continue;
        const p = mul(add(add(mul(cross(b.n, c.n), a.d), mul(cross(c.n, a.n), b.d)), mul(cross(a.n, b.n), c.d)), 1 / det);
        if (planes.some((q) => dot(q.n, p) > q.d + eps)) continue;
        const on = planes.map((q, qi) => (Math.abs(dot(q.n, p) - q.d) < 1e-6 ? qi : -1)).filter((x) => x >= 0);
        if (!verts.some((v) => norm(sub(v.p, p)) < 1e-6)) verts.push({ p, on });
      }
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < verts.length; i++)
    for (let j = i + 1; j < verts.length; j++) if (verts[i].on.filter((x) => verts[j].on.includes(x)).length >= 2) edges.push([i, j]);
  return { verts: verts.map((v) => v.p), edges };
}
