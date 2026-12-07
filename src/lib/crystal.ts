import type { CrystalStructure } from '../data/crystals';

export type V3 = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3) => Math.sqrt(dot(a, a));

/** Fizik koordinatalar (z — yuqoriga) → Three.js (Y — yuqoriga). */
export const toThree = (p: V3): V3 => [p[0], p[2], -p[1]];

export const AVOGADRO = 6.02214076e23;

export interface LatticeVectors {
  a1: V3;
  a2: V3;
  a3: V3;
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
  volume: number; // Å³
}

/** Panjara vektorlari; strain — panjara doimiysining nisbiy o‘zgarishi (izotrop). */
export function latticeVectors(cs: CrystalStructure, strain = 0): LatticeVectors {
  const s = 1 + strain;
  const a = cs.a * s;
  if (cs.lattice === 'cubic') {
    return { a1: [a, 0, 0], a2: [0, a, 0], a3: [0, 0, a], a, b: a, c: a, alpha: 90, beta: 90, gamma: 90, volume: a * a * a };
  }
  const c = (cs.c ?? cs.a) * s;
  const a1: V3 = [a, 0, 0];
  const a2: V3 = [-a / 2, (a * Math.sqrt(3)) / 2, 0];
  const a3: V3 = [0, 0, c];
  return { a1, a2, a3, a, b: a, c, alpha: 90, beta: 90, gamma: 120, volume: dot(a1, cross(a2, a3)) };
}

export const fracToCart = (L: LatticeVectors, f: V3): V3 => add(add(mul(L.a1, f[0]), mul(L.a2, f[1])), mul(L.a3, f[2]));

/** Teskari panjara vektorlari (2π ko‘paytuvchisiz): bᵢ·aⱼ = δᵢⱼ. */
export function reciprocal(L: LatticeVectors): [V3, V3, V3] {
  const V = L.volume;
  return [mul(cross(L.a2, L.a3), 1 / V), mul(cross(L.a3, L.a1), 1 / V), mul(cross(L.a1, L.a2), 1 / V)];
}

/** Tekisliklararo masofa d_hkl = 1 / |h b₁ + k b₂ + l b₃|. */
export function dSpacing(L: LatticeVectors, h: number, k: number, l: number): number {
  const [b1, b2, b3] = reciprocal(L);
  const G = add(add(mul(b1, h), mul(b2, k)), mul(b3, l));
  const g = norm(G);
  return g === 0 ? NaN : 1 / g;
}

export interface CrystalAtom {
  el: string;
  f: V3; // superyacheykadagi kasr koordinatalar
  p: V3; // dekart koordinatalar, Å
  basisIndex: number;
}

const EPS = 1e-6;
const wrap = (x: number) => {
  const y = x - Math.floor(x);
  return y > 1 - EPS ? 0 : y;
};

/**
 * Superyacheyka atomlari. includeBoundary = true bo‘lsa, yacheyka chegarasidagi (yoq, qirra, uch)
 * atomlar ham takrorlanadi — an’anaviy tasvir uchun.
 */
export function buildAtoms(cs: CrystalStructure, L: LatticeVectors, n: V3, includeBoundary: boolean): CrystalAtom[] {
  const out: CrystalAtom[] = [];
  const [nx, ny, nz] = n;
  const lo = includeBoundary ? -1 : 0;
  cs.basis.forEach((b, bi) => {
    const f0: V3 = [wrap(b.f[0]), wrap(b.f[1]), wrap(b.f[2])];
    for (let i = lo; i <= nx; i++)
      for (let j = lo; j <= ny; j++)
        for (let k = lo; k <= nz; k++) {
          const f: V3 = [f0[0] + i, f0[1] + j, f0[2] + k];
          const inside = (x: number, N: number) => (includeBoundary ? x >= -EPS && x <= N + EPS : x >= -EPS && x < N - EPS);
          if (inside(f[0], nx) && inside(f[1], ny) && inside(f[2], nz)) {
            out.push({ el: b.el, f, p: fracToCart(L, f), basisIndex: bi });
          }
        }
  });
  return out;
}

export interface Neighbor {
  el: string;
  d: number;
  vec: V3;
}

/** Cheksiz kristalldagi bazis atomining qo‘shnilari (davriy tasvirlar hisobga olingan). */
export function neighborsOf(cs: CrystalStructure, L: LatticeVectors, bi: number, rMax: number): Neighbor[] {
  const p0 = fracToCart(L, cs.basis[bi].f);
  const res: Neighbor[] = [];
  const R = 2;
  const zr = cs.twoD ? 0 : R;
  for (const b of cs.basis)
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++)
        for (let k = -zr; k <= zr; k++) {
          const p = fracToCart(L, [b.f[0] + i, b.f[1] + j, b.f[2] + k]);
          const v = sub(p, p0);
          const d = norm(v);
          if (d > 1e-4 && d <= rMax) res.push({ el: b.el, d, vec: v });
        }
  return res.sort((x, y) => x.d - y.d);
}

export interface StructureAnalysis {
  dnn: number; // eng yaqin qo‘shni masofasi, Å
  coordination: Array<{ el: string; cn: number; dnn: number }>;
  atomsPerCell: number;
  formulaUnits: string;
  packing: number | null;
  density: number | null; // g/sm³
  bondCut: number;
}

export function analyze(cs: CrystalStructure, L: LatticeVectors, massOf: (el: string) => number | undefined): StructureAnalysis {
  let dnn = Infinity;
  const coordination: StructureAnalysis['coordination'] = [];
  const seen = new Set<string>();
  cs.basis.forEach((b, bi) => {
    const nb = neighborsOf(cs, L, bi, Math.max(L.a, L.c) * 1.6);
    if (!nb.length) return;
    dnn = Math.min(dnn, nb[0].d);
    if (!seen.has(b.el)) {
      seen.add(b.el);
      const d0 = nb[0].d;
      coordination.push({ el: b.el, cn: nb.filter((x) => x.d <= d0 * 1.06).length, dnn: d0 });
    }
  });
  const n = cs.basis.length;
  const packing = cs.monatomic ? (n * (4 / 3) * Math.PI * Math.pow(dnn / 2, 3)) / L.volume : null;
  let massSum = 0;
  let ok = true;
  for (const b of cs.basis) {
    const m = massOf(b.el);
    if (m === undefined) ok = false;
    else massSum += m;
  }
  const density = ok && !cs.twoD ? massSum / (AVOGADRO * L.volume * 1e-24) : null;
  const counts = new Map<string, number>();
  cs.basis.forEach((b) => counts.set(b.el, (counts.get(b.el) ?? 0) + 1));
  const formulaUnits = [...counts.entries()].map(([e, c]) => `${e}: ${c}`).join(', ');
  return { dnn, coordination, atomsPerCell: n, formulaUnits, packing, density, bondCut: dnn * 1.12 };
}

export interface Bond {
  i: number;
  j: number;
}

/** Ko‘rsatilgan atomlar orasidagi bog‘lar (masofa ≤ cut). */
export function findBonds(atoms: CrystalAtom[], cut: number): Bond[] {
  const res: Bond[] = [];
  const c2 = cut * cut;
  // panjara bo‘yicha guruhlash (tezlik uchun)
  const cell = cut;
  const grid = new Map<string, number[]>();
  const key = (p: V3) => `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`;
  atoms.forEach((a, i) => {
    const k = key(a.p);
    const arr = grid.get(k);
    if (arr) arr.push(i);
    else grid.set(k, [i]);
  });
  atoms.forEach((a, i) => {
    const cx = Math.floor(a.p[0] / cell);
    const cy = Math.floor(a.p[1] / cell);
    const cz = Math.floor(a.p[2] / cell);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const arr = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
          if (!arr) continue;
          for (const j of arr) {
            if (j <= i) continue;
            const v = sub(atoms[j].p, a.p);
            if (dot(v, v) <= c2) res.push({ i, j });
          }
        }
  });
  return res;
}

/**
 * Miller tekisligi h·x + k·y + l·z = m (kasr koordinatalarda) ning [0,nx]×[0,ny]×[0,nz] quti bilan kesishmasi.
 * Ko‘pburchak uchlari dekart koordinatalarda, aylanma tartibda.
 */
export function planePolygon(L: LatticeVectors, hkl: V3, m: number, n: V3): V3[] {
  const [h, k, l] = hkl;
  const corners: V3[] = [];
  for (const x of [0, n[0]]) for (const y of [0, n[1]]) for (const z of [0, n[2]]) corners.push([x, y, z]);
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) {
      const d = sub(corners[i], corners[j]).filter((v) => v !== 0).length;
      if (d === 1) edges.push([i, j]);
    }
  const val = (p: V3) => h * p[0] + k * p[1] + l * p[2] - m;
  const pts: V3[] = [];
  for (const [i, j] of edges) {
    const a = corners[i];
    const b = corners[j];
    const va = val(a);
    const vb = val(b);
    if (Math.abs(va) < 1e-9) pts.push(a);
    if (va * vb < 0) {
      const t = va / (va - vb);
      pts.push(add(a, mul(sub(b, a), t)));
    }
  }
  // takrorlarni olib tashlash
  const uniq: V3[] = [];
  for (const p of pts) if (!uniq.some((q) => norm(sub(p, q)) < 1e-6)) uniq.push(p);
  if (uniq.length < 3) return [];
  const cart = uniq.map((f) => fracToCart(L, f));
  const c = mul(cart.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / cart.length);
  const nrm = (() => {
    const [b1, b2, b3] = reciprocal(L);
    return add(add(mul(b1, h), mul(b2, k)), mul(b3, l));
  })();
  const u = (() => {
    const t = sub(cart[0], c);
    return mul(t, 1 / norm(t));
  })();
  const w = cross(mul(nrm, 1 / norm(nrm)), u);
  return cart
    .map((p) => ({ p, ang: Math.atan2(dot(sub(p, c), w), dot(sub(p, c), u)) }))
    .sort((x, y) => x.ang - y.ang)
    .map((x) => x.p);
}

/** Tekisliklar oilasi uchun m qiymatlari diapazoni (quti uchlari bo‘yicha). */
export function planeRange(hkl: V3, n: V3): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of [0, n[0]]) for (const y of [0, n[1]]) for (const z of [0, n[2]]) {
    const v = hkl[0] * x + hkl[1] * y + hkl[2] * z;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return [Math.ceil(lo), Math.floor(hi)];
}
