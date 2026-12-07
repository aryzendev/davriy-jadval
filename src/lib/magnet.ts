/** Magnetizm hisoblari: Zeeman, o‘rtacha maydon, Stoner modeli, klassik Heisenberg Monte Karlo. */

/** Bor magnetoni, eV/T (CODATA 2018). */
export const MU_B = 5.7883818060e-5;
/** Elektron g-omili (|gₑ|, CODATA 2018). */
export const G_E = 2.00231930436;

/** Brillyuen funksiyasi B_J(x). */
export function brillouinJ(J: number, x: number) {
  if (Math.abs(x) < 1e-6) return ((J + 1) / (3 * J)) * x;
  const a = (2 * J + 1) / (2 * J);
  const b = 1 / (2 * J);
  return a / Math.tanh(a * x) - b / Math.tanh(b * x);
}

/** O‘rtacha maydon (Veys) yaqinlashuvida m(T/Tc) = B_J(3J/(J+1) · m / t) ning yechimi. */
export function meanFieldM(t: number, J = 0.5) {
  if (t >= 1) return 0;
  let m = 1;
  for (let i = 0; i < 400; i++) {
    const next = brillouinJ(J, ((3 * J) / (J + 1)) * (m / Math.max(t, 1e-6)));
    if (Math.abs(next - m) < 1e-10) return next;
    m = next;
  }
  return m;
}

/**
 * Stoner modeli: ikki parabolik spin-zona (g_σ ∝ √(E ± Δ/2)), umumiy elektronlar soni n o‘zgarmas.
 * Birliklar: energiya — Δ = 0 dagi E_F birligida; n_σ = (1/2)·((E_F ± Δ/2)/1)^{3/2} (Δ = 0 da n = 1).
 */
export function stoner(delta: number) {
  const nOf = (ef: number) => {
    const up = Math.pow(Math.max(0, ef + delta / 2), 1.5) / 2;
    const dn = Math.pow(Math.max(0, ef - delta / 2), 1.5) / 2;
    return { up, dn };
  };
  let lo = -delta;
  let hi = 2 + delta;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const s = nOf(mid);
    if (s.up + s.dn > 1) hi = mid;
    else lo = mid;
  }
  const ef = (lo + hi) / 2;
  const { up, dn } = nOf(ef);
  const gUp = Math.sqrt(Math.max(0, ef + delta / 2));
  const gDn = Math.sqrt(Math.max(0, ef - delta / 2));
  return { ef, up, dn, m: up - dn, P: gUp + gDn > 0 ? (gUp - gDn) / (gUp + gDn) : 0 };
}

/* ---------- Klassik Heisenberg modeli, oddiy kub panjara, davriy chegaralar ---------- */

export interface McState {
  L: number;
  s: Float32Array; // 3N
}

export function mcInit(L: number, mode: 'random' | 'up' | 'neel'): McState {
  const N = L * L * L;
  const s = new Float32Array(3 * N);
  for (let i = 0; i < N; i++) {
    if (mode === 'random') {
      const z = 2 * Math.random() - 1;
      const p = 2 * Math.PI * Math.random();
      const r = Math.sqrt(1 - z * z);
      s[3 * i] = r * Math.cos(p);
      s[3 * i + 1] = r * Math.sin(p);
      s[3 * i + 2] = z;
    } else {
      const x = i % L;
      const y = Math.floor(i / L) % L;
      const zz = Math.floor(i / (L * L));
      s[3 * i + 2] = mode === 'neel' && (x + y + zz) % 2 ? -1 : 1;
    }
  }
  return { L, s };
}

/**
 * Metropolis algoritmi bo‘yicha bitta to‘liq qadam (har bir spin uchun bitta urinish).
 * H = −J Σ⟨ij⟩ Sᵢ·Sⱼ − h Σ Sᵢᶻ;  T — |J|/k_B birligida.
 */
export function mcSweep(st: McState, J: number, h: number, T: number) {
  const { L, s } = st;
  const N = L * L * L;
  const beta = 1 / Math.max(T, 1e-4);
  let acc = 0;
  for (let n = 0; n < N; n++) {
    const i = Math.floor(Math.random() * N);
    const x = i % L;
    const y = Math.floor(i / L) % L;
    const z = Math.floor(i / (L * L));
    const nb = [
      ((x + 1) % L) + y * L + z * L * L,
      ((x + L - 1) % L) + y * L + z * L * L,
      x + ((y + 1) % L) * L + z * L * L,
      x + ((y + L - 1) % L) * L + z * L * L,
      x + y * L + ((z + 1) % L) * L * L,
      x + y * L + ((z + L - 1) % L) * L * L,
    ];
    let hx = 0;
    let hy = 0;
    let hz = h;
    for (const j of nb) {
      hx += J * s[3 * j];
      hy += J * s[3 * j + 1];
      hz += J * s[3 * j + 2];
    }
    // yangi yo‘nalish: joriy spin atrofida kichik tasodifiy burilish
    let nx = s[3 * i] + 0.9 * (Math.random() * 2 - 1);
    let ny = s[3 * i + 1] + 0.9 * (Math.random() * 2 - 1);
    let nz = s[3 * i + 2] + 0.9 * (Math.random() * 2 - 1);
    const r = Math.hypot(nx, ny, nz) || 1;
    nx /= r;
    ny /= r;
    nz /= r;
    const dE = -(hx * (nx - s[3 * i]) + hy * (ny - s[3 * i + 1]) + hz * (nz - s[3 * i + 2]));
    if (dE <= 0 || Math.random() < Math.exp(-beta * dE)) {
      s[3 * i] = nx;
      s[3 * i + 1] = ny;
      s[3 * i + 2] = nz;
      acc++;
    }
  }
  return acc / N;
}

/** Magnitlanish |ΣS|/N, shtaggerlangan (Neel) magnitlanish va bog‘lanishga to‘g‘ri keladigan energiya. */
export function mcMeasure(st: McState, J: number) {
  const { L, s } = st;
  const N = L * L * L;
  let mx = 0;
  let my = 0;
  let mz = 0;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  let e = 0;
  for (let i = 0; i < N; i++) {
    const x = i % L;
    const y = Math.floor(i / L) % L;
    const z = Math.floor(i / (L * L));
    const sg = (x + y + z) % 2 ? -1 : 1;
    mx += s[3 * i];
    my += s[3 * i + 1];
    mz += s[3 * i + 2];
    sx += sg * s[3 * i];
    sy += sg * s[3 * i + 1];
    sz += sg * s[3 * i + 2];
    for (const j of [((x + 1) % L) + y * L + z * L * L, x + ((y + 1) % L) * L + z * L * L, x + y * L + ((z + 1) % L) * L * L])
      e -= J * (s[3 * i] * s[3 * j] + s[3 * i + 1] * s[3 * j + 1] + s[3 * i + 2] * s[3 * j + 2]);
  }
  return { M: Math.hypot(mx, my, mz) / N, Mz: mz / N, Ms: Math.hypot(sx, sy, sz) / N, E: e / (3 * N) };
}
