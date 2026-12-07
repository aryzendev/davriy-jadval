/**
 * Vodorodsimon (bir elektronli) to‘lqin funksiyalari.
 *
 * ψ_nlm(r,θ,φ) = R_nl(r) · Y_lm(θ,φ), atom birliklarida (a₀ = 1).
 * Radial qism: R_nl ∝ ρ^l · e^{−ρ/2} · L_{n−l−1}^{(2l+1)}(ρ),  ρ = 2Z r / n.
 * Burchak qismi — haqiqiy (real) sferik garmonikalar, dekart ko‘phadlari ko‘rinishida.
 *
 * Ko‘p elektronli atomlar uchun samarali yadro zaryadi Z_eff Slater qoidalari bilan baholanadi.
 * Bu — taxminiy yaqinlashuv: orbital shakli sifat jihatdan to‘g‘ri, o‘lchami esa taxminiy.
 */

export const BOHR_PM = 52.917721; // a₀, pm (CODATA 2018)

export interface RealOrbital {
  key: string;
  /** KaTeX belgisi */
  tex: string;
  /** Mos keluvchi |m| qiymati */
  m: string;
  /** Burchak ko‘phadi (darajasi l), fizik koordinatalarda (z — yuqoriga) */
  poly: (x: number, y: number, z: number) => number;
}

export const REAL_ORBITALS: RealOrbital[][] = [
  [{ key: 's', tex: 's', m: '0', poly: () => 1 }],
  [
    { key: 'pz', tex: 'p_z', m: '0', poly: (_x, _y, z) => z },
    { key: 'px', tex: 'p_x', m: '±1', poly: (x) => x },
    { key: 'py', tex: 'p_y', m: '±1', poly: (_x, y) => y },
  ],
  [
    { key: 'dz2', tex: 'd_{z^2}', m: '0', poly: (x, y, z) => 2 * z * z - x * x - y * y },
    { key: 'dxz', tex: 'd_{xz}', m: '±1', poly: (x, _y, z) => x * z },
    { key: 'dyz', tex: 'd_{yz}', m: '±1', poly: (_x, y, z) => y * z },
    { key: 'dx2y2', tex: 'd_{x^2-y^2}', m: '±2', poly: (x, y) => x * x - y * y },
    { key: 'dxy', tex: 'd_{xy}', m: '±2', poly: (x, y) => x * y },
  ],
  [
    { key: 'fz3', tex: 'f_{z^3}', m: '0', poly: (x, y, z) => z * (2 * z * z - 3 * x * x - 3 * y * y) },
    { key: 'fxz2', tex: 'f_{xz^2}', m: '±1', poly: (x, y, z) => x * (4 * z * z - x * x - y * y) },
    { key: 'fyz2', tex: 'f_{yz^2}', m: '±1', poly: (x, y, z) => y * (4 * z * z - x * x - y * y) },
    { key: 'fxyz', tex: 'f_{xyz}', m: '±2', poly: (x, y, z) => x * y * z },
    { key: 'fzx2y2', tex: 'f_{z(x^2-y^2)}', m: '±2', poly: (x, y, z) => z * (x * x - y * y) },
    { key: 'fx3', tex: 'f_{x(x^2-3y^2)}', m: '±3', poly: (x, y) => x * (x * x - 3 * y * y) },
    { key: 'fy3', tex: 'f_{y(3x^2-y^2)}', m: '±3', poly: (x, y) => y * (3 * x * x - y * y) },
  ],
];

/** Umumlashgan Lagerr ko‘phadi L_k^{(α)}(x) — rekurrent formula orqali. */
export function laguerre(k: number, a: number, x: number): number {
  if (k === 0) return 1;
  let l0 = 1;
  let l1 = 1 + a - x;
  for (let i = 1; i < k; i++) {
    const l2 = ((2 * i + 1 + a - x) * l1 - (i + a) * l0) / (i + 1);
    l0 = l1;
    l1 = l2;
  }
  return l1;
}

/** ψ(x,y,z) normallashtirilmagan (doimiy ko‘paytuvchi aniqligida). */
export function psi(n: number, l: number, Z: number, orb: RealOrbital, x: number, y: number, z: number): number {
  const r = Math.sqrt(x * x + y * y + z * z);
  const rho = (2 * Z * r) / n;
  return Math.pow((2 * Z) / n, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho) * orb.poly(x, y, z);
}

/** Radial funksiya R(r) (normallashtirilmagan). */
export function radialR(n: number, l: number, Z: number, r: number): number {
  const rho = (2 * Z * r) / n;
  return Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho);
}

export interface RadialInfo {
  /** r (a₀) va P(r) = r²R² (normallashgan, ∫P dr = 1) */
  points: Array<{ r: number; P: number }>;
  /** Ehtimollikning 99,5 % qismi joylashgan radius (a₀) */
  rEnclose: number;
  /** Eng ehtimolli radius (a₀) */
  rPeak: number;
  /** O‘rtacha radius ⟨r⟩ (a₀) — sonli hisob */
  rMean: number;
}

export function radialInfo(n: number, l: number, Z: number): RadialInfo {
  const rMax = (4 * n * n + 12) / Z;
  const N = 3000;
  const dr = rMax / N;
  const raw: number[] = [];
  let sum = 0;
  for (let i = 0; i <= N; i++) {
    const r = i * dr;
    const R = radialR(n, l, Z, r);
    const p = r * r * R * R;
    raw.push(p);
    sum += p * dr;
  }
  let acc = 0;
  let rEnclose = rMax;
  let rPeak = 0;
  let pMax = -1;
  let mean = 0;
  for (let i = 0; i <= N; i++) {
    const p = raw[i] / sum;
    raw[i] = p;
    const r = i * dr;
    mean += r * p * dr;
    if (p > pMax) {
      pMax = p;
      rPeak = r;
    }
    acc += p * dr;
    if (acc >= 0.995 && rEnclose === rMax) rEnclose = r;
  }
  const step = Math.ceil(N / 240);
  const points = [];
  for (let i = 0; i <= N; i += step) {
    const r = i * dr;
    if (r > rEnclose * 1.1) break;
    points.push({ r, P: raw[i] });
  }
  return { points, rEnclose, rPeak, rMean: mean };
}

/* ---------- Slater qoidalari ---------- */

export interface Sub {
  n: number;
  l: number;
  count: number;
}

const groupKey = (n: number, l: number) => (l <= 1 ? n * 10 : n * 10 + l); // ns,np — bitta guruh
const groupOrder = (n: number, l: number) => n * 10 + (l <= 1 ? 0 : l);

/**
 * Slater qoidalari bo‘yicha samarali yadro zaryadi Z_eff = Z − S.
 * Tanlangan pog‘onacha band bo‘lmasa, elektron qo‘shimcha (uyg‘ongan) elektron sifatida qaraladi.
 */
export function slaterZeff(Z: number, config: Sub[], n: number, l: number): number {
  const tKey = groupKey(n, l);
  const tOrd = groupOrder(n, l);
  let S = 0;
  for (const s of config) {
    let c = s.count;
    const key = groupKey(s.n, s.l);
    if (s.n === n && s.l === l) c -= 1; // elektronning o‘zi
    if (c <= 0) continue;
    if (key === tKey) {
      S += (n === 1 ? 0.3 : 0.35) * c;
    } else if (l <= 1) {
      if (s.n === n - 1) S += 0.85 * c;
      else if (s.n <= n - 2) S += 1.0 * c;
    } else if (groupOrder(s.n, s.l) < tOrd) {
      S += 1.0 * c;
    }
  }
  return Math.max(1, Z - S);
}

/* ---------- 3D namunalar ---------- */

/** Fizik (x,y,z; z — yuqoriga) → Three.js (X, Y — yuqoriga, Z) koordinatalari. */
export const toThree = (x: number, y: number, z: number): [number, number, number] => [x, z, -y];

/**
 * |ψ|² bo‘yicha nuqtalar to‘plami (Monte-Karlo): radius radial taqsimotdan teskari funksiya usulida,
 * yo‘nalish esa burchak qismining |Y|² bo‘yicha rad etish usulida tanlanadi.
 */
export function sampleCloud(n: number, l: number, Z: number, orb: RealOrbital, count: number, seed = 1) {
  let s = seed >>> 0 || 1;
  const rand = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const info = radialInfo(n, l, Z);
  const rMax = info.rEnclose * 1.1;
  const M = 4000;
  const cdf = new Float64Array(M + 1);
  for (let i = 1; i <= M; i++) {
    const r = (i / M) * rMax;
    const R = radialR(n, l, Z, r);
    cdf[i] = cdf[i - 1] + r * r * R * R;
  }
  const total = cdf[M];
  // burchak qismining maksimumi
  let aMax = 0;
  const G = 3000;
  for (let i = 0; i < G; i++) {
    const zz = 1 - (2 * (i + 0.5)) / G;
    const rr = Math.sqrt(1 - zz * zz);
    const ph = i * 2.399963;
    const a = orb.poly(rr * Math.cos(ph), rr * Math.sin(ph), zz);
    aMax = Math.max(aMax, a * a);
  }
  aMax *= 1.05;

  const pos = new Float32Array(count * 3);
  const sign = new Int8Array(count);
  let k = 0;
  let guard = 0;
  while (k < count && guard < count * 200) {
    guard++;
    // yo‘nalish
    const zz = 2 * rand() - 1;
    const ph = 2 * Math.PI * rand();
    const rr = Math.sqrt(1 - zz * zz);
    const ux = rr * Math.cos(ph);
    const uy = rr * Math.sin(ph);
    const a = orb.poly(ux, uy, zz);
    if (rand() * aMax > a * a) continue;
    // radius
    const t = rand() * total;
    let lo = 0;
    let hi = M;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < t) lo = mid;
      else hi = mid;
    }
    const r = ((lo + rand()) / M) * rMax;
    const x = r * ux;
    const y = r * uy;
    const z = r * zz;
    const [X, Y, Zt] = toThree(x, y, z);
    pos[k * 3] = X;
    pos[k * 3 + 1] = Y;
    pos[k * 3 + 2] = Zt;
    sign[k] = Math.sign(psi(n, l, Z, orb, x, y, z)) as -1 | 0 | 1;
    k++;
  }
  return { pos: pos.subarray(0, k * 3), sign: sign.subarray(0, k), extent: rMax };
}

/**
 * Isosirt uchun panjara: Three.js o‘qlari bo‘yicha N³ tugunda ψ qiymati
 * va berilgan ehtimollik ulushini (masalan 90 %) o‘rab oluvchi |ψ|² chegarasi.
 */
export function orbitalGrid(n: number, l: number, Z: number, orb: RealOrbital, N: number, half: number, enclose: number) {
  const vals = new Float32Array(N * N * N);
  const h = N / 2;
  for (let k = 0; k < N; k++) {
    const Yt = ((k - h) / h) * half; // Three Z
    for (let j = 0; j < N; j++) {
      const Ythree = ((j - h) / h) * half;
      for (let i = 0; i < N; i++) {
        const Xt = ((i - h) / h) * half;
        // Three (X, Y, Z) → fizik (x = X, y = −Z, z = Y)
        vals[i + j * N + k * N * N] = psi(n, l, Z, orb, Xt, -Yt, Ythree);
      }
    }
  }
  const sq = Float32Array.from(vals, (v) => v * v);
  const sorted = Float32Array.from(sq).sort().reverse();
  let total = 0;
  for (let i = 0; i < sorted.length; i++) total += sorted[i];
  let acc = 0;
  let thr = sorted[sorted.length - 1];
  for (let i = 0; i < sorted.length; i++) {
    acc += sorted[i];
    if (acc >= enclose * total) {
      thr = sorted[i];
      break;
    }
  }
  return { vals, sq, thr };
}

/** Atom birliklaridagi masofani pikometrga aylantirish. */
export const auToPm = (r: number) => r * BOHR_PM;
