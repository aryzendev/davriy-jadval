/**
 * Ilmiy kalkulyatorlar: kiritish → SI → hisoblash → bosqichma-bosqich yechim.
 * Barcha doimiylar CODATA 2018 (SI 2019 ta’rifi bo‘yicha aniq yoki tavsiya etilgan qiymatlar).
 */
import { fmt } from './format';
import { fmtSci } from './semiconductor';

export const K = {
  h: 6.62607015e-34, // J·s (aniq)
  hbar: 1.054571817e-34, // J·s
  e: 1.602176634e-19, // C (aniq)
  kB: 1.380649e-23, // J/K (aniq)
  NA: 6.02214076e23, // mol⁻¹ (aniq)
  me: 9.1093837015e-31, // kg
  c: 299792458, // m/s (aniq)
  eps0: 8.8541878128e-12, // F/m
};

export const CONSTANTS_TABLE: Array<{ sym: string; name: string; v: string; exact: boolean }> = [
  { sym: 'h', name: 'Plank doimiysi', v: '6,62607015 × 10⁻³⁴ J·s', exact: true },
  { sym: 'ħ', name: 'Keltirilgan Plank doimiysi', v: '1,054571817 × 10⁻³⁴ J·s', exact: false },
  { sym: 'e', name: 'Elementar zaryad', v: '1,602176634 × 10⁻¹⁹ C', exact: true },
  { sym: 'k_B', name: 'Boltsman doimiysi', v: '1,380649 × 10⁻²³ J/K', exact: true },
  { sym: 'N_A', name: 'Avogadro doimiysi', v: '6,02214076 × 10²³ mol⁻¹', exact: true },
  { sym: 'm₀', name: 'Elektron massasi', v: '9,1093837015 × 10⁻³¹ kg', exact: false },
  { sym: 'c', name: 'Yorug‘likning vakuumdagi tezligi', v: '299 792 458 m/s', exact: true },
  { sym: 'ε₀', name: 'Elektr doimiysi', v: '8,8541878128 × 10⁻¹² F/m', exact: false },
];

export interface UnitOpt {
  u: string;
  f: number; // SI = qiymat × f
}
const U = (u: string, f: number): UnitOpt => ({ u, f });

export const UN = {
  len: [U('Å', 1e-10), U('nm', 1e-9), U('pm', 1e-12), U('μm', 1e-6), U('m', 1)],
  lenNm: [U('nm', 1e-9), U('μm', 1e-6), U('Å', 1e-10), U('m', 1)],
  lenUm: [U('μm', 1e-6), U('nm', 1e-9), U('mm', 1e-3), U('sm', 1e-2), U('m', 1)],
  ang: [U('°', Math.PI / 180), U('rad', 1)],
  conc: [U('sm⁻³', 1e6), U('m⁻³', 1)],
  energy: [U('eV', K.e), U('meV', 1e-3 * K.e), U('J', 1)],
  T: [U('K', 1)],
  one: [U('', 1)],
  mob: [U('sm²/(V·s)', 1e-4), U('m²/(V·s)', 1)],
  cond: [U('S/sm', 100), U('S/m', 1)],
  res: [U('Ω·sm', 1e-2), U('Ω·m', 1)],
  diff: [U('sm²/s', 1e-4), U('m²/s', 1)],
  time: [U('ps', 1e-12), U('fs', 1e-15), U('ns', 1e-9), U('μs', 1e-6), U('ms', 1e-3), U('s', 1)],
  timeUs: [U('μs', 1e-6), U('ns', 1e-9), U('ms', 1e-3), U('s', 1)],
  molar: [U('g/mol', 1e-3), U('kg/mol', 1)],
  dens: [U('g/sm³', 1000), U('kg/m³', 1)],
  freq: [U('THz', 1e12), U('GHz', 1e9), U('Hz', 1)],
  wavenum: [U('sm⁻¹', 100), U('m⁻¹', 1)],
  vel: [U('m/s', 1), U('km/s', 1000), U('sm/s', 0.01)],
  invLen: [U('Å⁻¹', 1e10), U('nm⁻¹', 1e9), U('m⁻¹', 1)],
  alpha: [U('sm⁻¹', 100), U('m⁻¹', 1), U('μm⁻¹', 1e6)],
  vol: [U('Å³', 1e-30), U('nm³', 1e-27), U('m³', 1)],
  angFreq: [U('rad/s', 1)],
};

export interface CalcInput {
  key: string;
  label: string;
  sym: string;
  units: UnitOpt[];
  def: number; // birinchi birlikda
  min?: number;
  max?: number;
  int?: boolean;
  /** Tanlov maydoni: qiymat — variant indeksi */
  choices?: string[];
  hint?: string;
}
export interface CalcOutput {
  key: string;
  label: string;
  sym: string;
  units: UnitOpt[];
}
export interface CalcResult {
  out: Record<string, number>;
  steps: string[];
  interp: string;
  error?: string;
}
export interface Calc {
  id: string;
  title: string;
  group: 'Kristallografiya' | 'Elektron statistikasi' | 'Transport' | 'Optika' | 'Panjara dinamikasi';
  tex: string;
  inputs: CalcInput[];
  outputs: CalcOutput[];
  compute: (v: Record<string, number>) => CalcResult;
  note?: string;
}

/** Sonni qadamlar uchun formatlash: o‘rtacha qiymatlar oddiy, juda katta/kichik — ilmiy yozuvda. */
export const nf = (x: number, d = 4): string => {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a === 0) return '0';
  if (a >= 1e-3 && a < 1e5) return fmt(Number(x.toPrecision(d)));
  return fmtSci(x, d - 1);
};
const fail = (error: string): CalcResult => ({ out: {}, steps: [], interp: '', error });
const deg = (r: number) => (r * 180) / Math.PI;
const kTeV = (T: number) => (K.kB * T) / K.e;

export const CALCS: Calc[] = [
  {
    id: 'bregg',
    title: 'Vulf–Bregg qonuni',
    group: 'Kristallografiya',
    tex: String.raw`2d\sin\theta=n\lambda`,
    inputs: [
      { key: 'd', label: 'Tekisliklararo masofa', sym: 'd', units: UN.len, def: 3.1356, min: 0 },
      { key: 'lam', label: 'To‘lqin uzunligi', sym: 'λ', units: UN.len, def: 1.5406, min: 0 },
      { key: 'n', label: 'Aks etish tartibi', sym: 'n', units: UN.one, def: 1, min: 1, int: true },
    ],
    outputs: [
      { key: 'th', label: 'Bregg burchagi', sym: 'θ', units: UN.ang },
      { key: 'tt', label: 'Difraktometr burchagi', sym: '2θ', units: UN.ang },
    ],
    compute: ({ d, lam, n }) => {
      if (d <= 0 || lam <= 0) return fail('d va λ musbat bo‘lishi kerak.');
      const s = (n * lam) / (2 * d);
      if (s > 1) return fail(`sin θ = nλ/(2d) = ${nf(s)} > 1 — bu tartibda difraksiya mumkin emas (nλ > 2d).`);
      const th = Math.asin(s);
      return {
        out: { th, tt: 2 * th },
        steps: [
          `sin θ = nλ / (2d) = ${n} · ${nf(lam)} m / (2 · ${nf(d)} m) = ${nf(s)}`,
          `θ = arcsin(${nf(s)}) = ${nf(deg(th))}°`,
          `2θ = ${nf(deg(2 * th))}°`,
        ],
        interp: `Nur (${n}-tartib) tekisliklarga ${fmt(deg(th), 2)}° burchak ostida tushganda qo‘shni tekisliklardan qaytgan to‘lqinlar yo‘l farqi nλ ga teng bo‘lib, bir-birini kuchaytiradi. Standart misol: Si (111), Cu Kα₁ → 2θ ≈ 28,44°.`,
      };
    },
  },
  {
    id: 'panjara',
    title: 'Kub panjara doimiysini aniqlash',
    group: 'Kristallografiya',
    tex: String.raw`d_{hkl}=\frac{\lambda}{2\sin\theta},\qquad a=d_{hkl}\sqrt{h^2+k^2+l^2}`,
    inputs: [
      { key: 'tt', label: 'Cho‘qqi holati', sym: '2θ', units: UN.ang, def: 28.443, min: 0 },
      { key: 'lam', label: 'To‘lqin uzunligi', sym: 'λ', units: UN.len, def: 1.5406, min: 0 },
      { key: 'h', label: 'Miller indeksi h', sym: 'h', units: UN.one, def: 1, int: true },
      { key: 'k', label: 'Miller indeksi k', sym: 'k', units: UN.one, def: 1, int: true },
      { key: 'l', label: 'Miller indeksi l', sym: 'l', units: UN.one, def: 1, int: true },
    ],
    outputs: [
      { key: 'd', label: 'Tekisliklararo masofa', sym: 'd_hkl', units: UN.len },
      { key: 'a', label: 'Panjara doimiysi', sym: 'a', units: UN.len },
    ],
    compute: ({ tt, lam, h, k, l }) => {
      const s2 = h * h + k * k + l * l;
      if (s2 === 0) return fail('Miller indekslari bir vaqtda nolga teng bo‘lishi mumkin emas.');
      if (tt <= 0 || tt >= Math.PI) return fail('2θ 0° va 180° oralig‘ida bo‘lishi kerak.');
      const th = tt / 2;
      const d = lam / (2 * Math.sin(th));
      const a = d * Math.sqrt(s2);
      return {
        out: { d, a },
        steps: [
          `θ = 2θ / 2 = ${nf(deg(th))}°,  sin θ = ${nf(Math.sin(th))}`,
          `d = λ / (2 sin θ) = ${nf(lam)} m / (2 · ${nf(Math.sin(th))}) = ${nf(d)} m`,
          `h² + k² + l² = ${s2},  a = d·√${s2} = ${nf(d)} · ${nf(Math.sqrt(s2))} = ${nf(a)} m`,
        ],
        interp: `Faqat kub sistemasi uchun. Natija a = ${fmt(a * 1e10, 4)} Å; standart misolda (Si, 111 cho‘qqisi) a ≈ 5,431 Å. Aniq qiymat uchun bir nechta cho‘qqidan topilgan a ni katta burchaklar tomon ekstrapolyatsiya qilish tavsiya etiladi.`,
      };
    },
  },
  {
    id: 'zichlik',
    title: 'Kristall zichligi',
    group: 'Kristallografiya',
    tex: String.raw`\rho=\frac{Z\,M}{N_A\,V_c}`,
    inputs: [
      { key: 'sys', label: 'Kristall tizimi', sym: '', units: UN.one, def: 0, choices: ['Kub (V = a³)', 'Tetragonal (V = a²c)', 'Geksagonal (V = (√3/2)a²c)'] },
      { key: 'Z', label: 'Yacheykadagi formula birliklari / atomlar soni', sym: 'Z', units: UN.one, def: 8, min: 1, int: true },
      { key: 'M', label: 'Molyar massa', sym: 'M', units: UN.molar, def: 28.0855, min: 0 },
      { key: 'a', label: 'Panjara doimiysi a', sym: 'a', units: UN.len, def: 5.431, min: 0 },
      { key: 'c', label: 'Panjara doimiysi c (kub uchun ishlatilmaydi)', sym: 'c', units: UN.len, def: 5.431, min: 0 },
    ],
    outputs: [
      { key: 'V', label: 'Yacheyka hajmi', sym: 'V_c', units: UN.vol },
      { key: 'rho', label: 'Zichlik', sym: 'ρ', units: UN.dens },
      { key: 'nat', label: 'Atomlar konsentratsiyasi (Z — atomlar soni bo‘lsa)', sym: 'n', units: UN.conc },
    ],
    compute: ({ sys, Z, M, a, c }) => {
      if (a <= 0 || M <= 0) return fail('a va M musbat bo‘lishi kerak.');
      const V = sys === 0 ? a ** 3 : sys === 1 ? a * a * c : (Math.sqrt(3) / 2) * a * a * c;
      const rho = (Z * M) / (K.NA * V);
      const vf = ['a³', 'a²c', '(√3/2)·a²c'][sys];
      return {
        out: { V, rho, nat: Z / V },
        steps: [
          `V = ${vf} = ${nf(V)} m³`,
          `ρ = Z·M / (N_A·V) = ${Z} · ${nf(M)} kg/mol / (${nf(K.NA)} mol⁻¹ · ${nf(V)} m³) = ${nf(rho)} kg/m³`,
          `n = Z / V = ${nf(Z / V)} m⁻³`,
        ],
        interp: `Rentgen (nazariy) zichlik ${fmt(rho / 1000, 4)} g/sm³. Standart misol — Si (olmos tuzilishi, Z = 8): 2,329 g/sm³. Real namunada nuqsonlar va g‘ovaklar tufayli o‘lchangan zichlik biroz kichik bo‘lishi mumkin.`,
      };
    },
  },
  {
    id: 'fermi',
    title: 'Fermi energiyasi (erkin elektron modeli)',
    group: 'Elektron statistikasi',
    tex: String.raw`k_F=(3\pi^2 n)^{1/3},\qquad E_F=\frac{\hbar^2k_F^2}{2m^*},\qquad T_F=\frac{E_F}{k_B},\qquad v_F=\frac{\hbar k_F}{m^*}`,
    inputs: [
      { key: 'n', label: 'Erkin elektronlar konsentratsiyasi', sym: 'n', units: UN.conc, def: 8.47e22, min: 0 },
      { key: 'm', label: 'Samarali massa', sym: 'm*/m₀', units: UN.one, def: 1, min: 0 },
    ],
    outputs: [
      { key: 'EF', label: 'Fermi energiyasi', sym: 'E_F', units: UN.energy },
      { key: 'TF', label: 'Fermi harorati', sym: 'T_F', units: UN.T },
      { key: 'vF', label: 'Fermi tezligi', sym: 'v_F', units: UN.vel },
      { key: 'kF', label: 'Fermi to‘lqin vektori', sym: 'k_F', units: UN.invLen },
    ],
    compute: ({ n, m }) => {
      if (n <= 0 || m <= 0) return fail('n va m* musbat bo‘lishi kerak.');
      const kF = Math.cbrt(3 * Math.PI ** 2 * n);
      const ms = m * K.me;
      const EF = (K.hbar ** 2 * kF ** 2) / (2 * ms);
      return {
        out: { EF, TF: EF / K.kB, vF: (K.hbar * kF) / ms, kF },
        steps: [
          `k_F = (3π²·${nf(n)} m⁻³)^(1/3) = ${nf(kF)} m⁻¹`,
          `E_F = ħ²k_F² / (2m*) = (${nf(K.hbar)})² · (${nf(kF)})² / (2 · ${nf(ms)} kg) = ${nf(EF)} J = ${nf(EF / K.e)} eV`,
          `T_F = E_F / k_B = ${nf(EF / K.kB)} K`,
          `v_F = ħk_F / m* = ${nf((K.hbar * kF) / ms)} m/s`,
        ],
        interp: `T_F ≈ ${fmt(EF / K.kB / 1e4, 1)}·10⁴ K xona haroratidan ancha katta — elektron gazi kuchli aynigan, issiqlik jarayonlarida faqat E_F atrofidagi ~k_BT qatlamdagi elektronlar qatnashadi. Standart misol: Cu (n = 8,47·10²² sm⁻³) → E_F ≈ 7,0 eV.`,
      };
    },
    note: 'Model: parabolik zona, izotrop samarali massa, T = 0.',
  },
  {
    id: 'fd',
    title: 'Fermi–Dirak taqsimoti',
    group: 'Elektron statistikasi',
    tex: String.raw`f(E)=\frac{1}{1+\exp\!\left(\frac{E-E_F}{k_BT}\right)}`,
    inputs: [
      { key: 'E', label: 'Holat energiyasi', sym: 'E', units: UN.energy, def: 0.1 },
      { key: 'EF', label: 'Fermi sathi', sym: 'E_F', units: UN.energy, def: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 0 },
    ],
    outputs: [
      { key: 'f', label: 'To‘lish ehtimoli', sym: 'f(E)', units: UN.one },
      { key: 'h', label: 'Bo‘sh bo‘lish (kovak) ehtimoli', sym: '1 − f', units: UN.one },
      { key: 'x', label: 'Nisbiy energiya', sym: '(E − E_F)/k_BT', units: UN.one },
    ],
    compute: ({ E, EF, T }) => {
      const dE = E - EF;
      if (T <= 0) {
        const f = dE < 0 ? 1 : dE > 0 ? 0 : 0.5;
        return { out: { f, h: 1 - f, x: dE === 0 ? 0 : Math.sign(dE) * Infinity }, steps: ['T = 0 K: f(E) pog‘ona funksiyasi — E < E_F da 1, E > E_F da 0.'], interp: 'Absolyut nolda E_F dan pastdagi barcha holatlar to‘liq band, yuqoridagilar bo‘sh.' };
      }
      const kT = K.kB * T;
      const x = dE / kT;
      const f = 1 / (1 + Math.exp(x));
      return {
        out: { f, h: 1 - f, x },
        steps: [
          `k_BT = ${nf(K.kB)} J/K · ${nf(T)} K = ${nf(kT)} J = ${nf(kT / K.e)} eV`,
          `(E − E_F)/k_BT = ${nf(dE / K.e)} eV / ${nf(kT / K.e)} eV = ${nf(x)}`,
          `f = 1 / (1 + e^${nf(x)}) = ${nf(f)}`,
        ],
        interp:
          Math.abs(x) < 1
            ? 'Holat Fermi sathiga k_BT dan yaqin — to‘lish ehtimoli 0 va 1 dan sezilarli farq qiladi; aynan shu holatlar o‘tkazuvchanlik va issiqlik sig‘imiga hissa qo‘shadi.'
            : x > 0
              ? `E − E_F ≫ k_BT: f ≈ e^(−x) (Boltsman yaqinlashuvi), ${fmt(x, 1)} k_BT masofada f ≈ ${nf(Math.exp(-x), 3)}.`
              : 'Holat Fermi sathidan ancha pastda — deyarli to‘liq band (1 − f ≈ e^x).',
      };
    },
  },
  {
    id: 'tashuvchilar',
    title: 'Legirlangan yarimo‘tkazgichda zaryad tashuvchilar konsentratsiyasi',
    group: 'Elektron statistikasi',
    tex: String.raw`n-p=N_d-N_a,\quad np=n_i^2\ \Rightarrow\ n=\frac{N_d-N_a}{2}+\sqrt{\left(\frac{N_d-N_a}{2}\right)^2+n_i^2},\qquad E_F-E_i=k_BT\ln\frac{n}{n_i}`,
    inputs: [
      { key: 'Nd', label: 'Donorlar konsentratsiyasi', sym: 'N_d', units: UN.conc, def: 1e16, min: 0 },
      { key: 'Na', label: 'Akseptorlar konsentratsiyasi', sym: 'N_a', units: UN.conc, def: 0, min: 0 },
      { key: 'ni', label: 'Xususiy konsentratsiya', sym: 'n_i', units: UN.conc, def: 9.65e9, min: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 1 },
    ],
    outputs: [
      { key: 'n', label: 'Elektronlar', sym: 'n', units: UN.conc },
      { key: 'p', label: 'Kovaklar', sym: 'p', units: UN.conc },
      { key: 'dE', label: 'Fermi sathining xususiy sathga nisbatan holati', sym: 'E_F − E_i', units: UN.energy },
    ],
    compute: ({ Nd, Na, ni, T }) => {
      if (ni <= 0) return fail('n_i musbat bo‘lishi kerak.');
      const D = Nd - Na;
      const r = Math.sqrt((D / 2) ** 2 + ni * ni);
      let n: number;
      let p: number;
      if (D >= 0) {
        n = D / 2 + r;
        p = (ni * ni) / n;
      } else {
        p = -D / 2 + r;
        n = (ni * ni) / p;
      }
      const dE = K.kB * T * Math.log(n / ni);
      const type = n > 10 * p ? 'n-tur' : p > 10 * n ? 'p-tur' : 'deyarli xususiy';
      return {
        out: { n, p, dE },
        steps: [
          `N_d − N_a = ${nf(D)} m⁻³`,
          D >= 0 ? `n = D/2 + √((D/2)² + n_i²) = ${nf(n)} m⁻³,  p = n_i²/n = ${nf(p)} m⁻³` : `p = |D|/2 + √((D/2)² + n_i²) = ${nf(p)} m⁻³,  n = n_i²/p = ${nf(n)} m⁻³`,
          `E_F − E_i = k_BT·ln(n/n_i) = ${nf(kTeV(T))} eV · ln(${nf(n / ni)}) = ${nf(dE / K.e)} eV`,
        ],
        interp: `Material ${type}. Asosiy tashuvchilar ${fmtSci(Math.max(n, p) / 1e6, 2)} sm⁻³, asosiy bo‘lmaganlar ${fmtSci(Math.min(n, p) / 1e6, 2)} sm⁻³. Aralashmalar to‘liq ionlashgan va Boltsman statistikasi o‘rinli deb olingan; juda kuchli legirlashda (aynish) natija noaniq. n_i berilgan T dagi qiymat bo‘lishi kerak (Si, 300 K: 9,65·10⁹ sm⁻³ — Altermatt va boshq., 2003).`,
      };
    },
  },
  {
    id: 'xususiy',
    title: 'Xususiy zaryad tashuvchilar konsentratsiyasi',
    group: 'Elektron statistikasi',
    tex: String.raw`n_i=\sqrt{N_cN_v}\,\exp\!\left(-\frac{E_g}{2k_BT}\right)`,
    inputs: [
      { key: 'Eg', label: 'Taqiqlangan soha kengligi (shu T da)', sym: 'E_g', units: UN.energy, def: 1.12, min: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 1 },
      { key: 'me', label: 'Elektron DOS samarali massasi', sym: 'm*_e/m₀', units: UN.one, def: 1.08, min: 0 },
      { key: 'mh', label: 'Kovak DOS samarali massasi', sym: 'm*_h/m₀', units: UN.one, def: 0.81, min: 0 },
    ],
    outputs: [
      { key: 'Nc', label: 'O‘tkazuvchanlik zonasi holatlar zichligi', sym: 'N_c', units: UN.conc },
      { key: 'Nv', label: 'Valent zona holatlar zichligi', sym: 'N_v', units: UN.conc },
      { key: 'ni', label: 'Xususiy konsentratsiya', sym: 'n_i', units: UN.conc },
    ],
    compute: ({ Eg, T, me, mh }) => {
      const Nc = 2 * Math.pow((2 * Math.PI * me * K.me * K.kB * T) / K.h ** 2, 1.5);
      const Nv = 2 * Math.pow((2 * Math.PI * mh * K.me * K.kB * T) / K.h ** 2, 1.5);
      const kT = K.kB * T;
      const ni = Math.sqrt(Nc * Nv) * Math.exp(-Eg / (2 * kT));
      return {
        out: { Nc, Nv, ni },
        steps: [
          `N_c = 2(2π m*_e k_BT / h²)^(3/2) = ${nf(Nc)} m⁻³`,
          `N_v = 2(2π m*_h k_BT / h²)^(3/2) = ${nf(Nv)} m⁻³`,
          `E_g / (2k_BT) = ${nf(Eg / K.e)} eV / (2 · ${nf(kT / K.e)} eV) = ${nf(Eg / (2 * kT))}`,
          `n_i = √(N_cN_v) · e^(−${nf(Eg / (2 * kT))}) = ${nf(Math.sqrt(Nc * Nv))} · ${nf(Math.exp(-Eg / (2 * kT)))} = ${nf(ni)} m⁻³`,
        ],
        interp: `n_i = ${fmtSci(ni / 1e6, 2)} sm⁻³. Eksponent tufayli n_i tirqish va haroratga juda sezgir. Si uchun bu sodda formula ~8–9·10⁹ sm⁻³ beradi; eng aniq tajriba qiymati 9,65·10⁹ sm⁻³ (300 K) — farq massalar va tirqish torayishi modellaridan kelib chiqadi.`,
      };
    },
  },
  {
    id: 'otkazuvchanlik',
    title: 'Elektr o‘tkazuvchanlik',
    group: 'Transport',
    tex: String.raw`\sigma=e\,(n\mu_n+p\mu_p),\qquad \rho=\frac{1}{\sigma}`,
    inputs: [
      { key: 'n', label: 'Elektronlar konsentratsiyasi', sym: 'n', units: UN.conc, def: 1e16, min: 0 },
      { key: 'p', label: 'Kovaklar konsentratsiyasi', sym: 'p', units: UN.conc, def: 1e4, min: 0 },
      { key: 'mn', label: 'Elektronlar harakatchanligi', sym: 'μ_n', units: UN.mob, def: 1400, min: 0 },
      { key: 'mp', label: 'Kovaklar harakatchanligi', sym: 'μ_p', units: UN.mob, def: 450, min: 0 },
    ],
    outputs: [
      { key: 's', label: 'Solishtirma o‘tkazuvchanlik', sym: 'σ', units: UN.cond },
      { key: 'r', label: 'Solishtirma qarshilik', sym: 'ρ', units: UN.res },
      { key: 'fn', label: 'Elektronlar ulushi', sym: 'σ_n/σ', units: UN.one },
    ],
    compute: ({ n, p, mn, mp }) => {
      const sn = K.e * n * mn;
      const sp = K.e * p * mp;
      const s = sn + sp;
      if (s <= 0) return fail('Tashuvchilar yo‘q — o‘tkazuvchanlik nolga teng.');
      return {
        out: { s, r: 1 / s, fn: sn / s },
        steps: [
          `σ_n = e·n·μ_n = ${nf(K.e)} C · ${nf(n)} m⁻³ · ${nf(mn)} m²/(V·s) = ${nf(sn)} S/m`,
          `σ_p = e·p·μ_p = ${nf(sp)} S/m`,
          `σ = σ_n + σ_p = ${nf(s)} S/m,  ρ = 1/σ = ${nf(1 / s)} Ω·m`,
        ],
        interp: `ρ = ${nf((1 / s) * 100, 3)} Ω·sm. Standart misol: n-Si, N_d = 10¹⁶ sm⁻³ → ρ ≈ 0,45 Ω·sm. Harakatchanlik legirlash darajasi va haroratga bog‘liq — kiritilgan μ qiymatlari shu sharoitga mos bo‘lishi kerak.`,
      };
    },
  },
  {
    id: 'harakatchanlik',
    title: 'Harakatchanlik (Drude munosabati)',
    group: 'Transport',
    tex: String.raw`\mu=\frac{e\,\tau}{m^*},\qquad v_{th}=\sqrt{\frac{3k_BT}{m^*}},\qquad \ell=v_{th}\,\tau`,
    inputs: [
      { key: 'tau', label: 'Impuls relaksatsiya vaqti', sym: 'τ', units: UN.time, def: 0.2, min: 0 },
      { key: 'm', label: 'O‘tkazuvchanlik samarali massasi', sym: 'm*/m₀', units: UN.one, def: 0.26, min: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 1 },
    ],
    outputs: [
      { key: 'mu', label: 'Harakatchanlik', sym: 'μ', units: UN.mob },
      { key: 'v', label: 'Issiqlik tezligi', sym: 'v_th', units: UN.vel },
      { key: 'l', label: 'O‘rtacha erkin yugurish yo‘li', sym: 'ℓ', units: UN.lenNm },
    ],
    compute: ({ tau, m, T }) => {
      if (m <= 0 || tau <= 0) return fail('τ va m* musbat bo‘lishi kerak.');
      const ms = m * K.me;
      const mu = (K.e * tau) / ms;
      const v = Math.sqrt((3 * K.kB * T) / ms);
      return {
        out: { mu, v, l: v * tau },
        steps: [
          `m* = ${nf(m)} · ${nf(K.me)} kg = ${nf(ms)} kg`,
          `μ = eτ/m* = ${nf(K.e)} · ${nf(tau)} s / ${nf(ms)} kg = ${nf(mu)} m²/(V·s)`,
          `v_th = √(3k_BT/m*) = ${nf(v)} m/s,  ℓ = v_th·τ = ${nf(v * tau)} m`,
        ],
        interp: `μ = ${fmt(mu * 1e4, 0)} sm²/(V·s). Si elektronlari uchun (m*_c = 0,26 m₀, μ ≈ 1400 sm²/(V·s)) τ ≈ 0,2 ps chiqadi. Erkin yugurish yo‘li ${fmt(v * tau * 1e9, 1)} nm — qurilma o‘lchami shu tartibga yaqinlashsa, ballistik transport boshlanadi.`,
      };
    },
  },
  {
    id: 'diffuziya',
    title: 'Diffuziya koeffitsiyenti (Eynshteyn munosabati)',
    group: 'Transport',
    tex: String.raw`D=\frac{\mu\,k_BT}{e},\qquad L=\sqrt{D\,\tau}`,
    inputs: [
      { key: 'mu', label: 'Harakatchanlik', sym: 'μ', units: UN.mob, def: 1400, min: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 1 },
      { key: 'tau', label: 'Asosiy bo‘lmagan tashuvchilar yashash vaqti', sym: 'τ', units: UN.timeUs, def: 1, min: 0 },
    ],
    outputs: [
      { key: 'D', label: 'Diffuziya koeffitsiyenti', sym: 'D', units: UN.diff },
      { key: 'L', label: 'Diffuziya uzunligi', sym: 'L', units: UN.lenUm },
      { key: 'VT', label: 'Issiqlik kuchlanishi', sym: 'k_BT/e', units: [U('mV', 1e-3), U('V', 1)] },
    ],
    compute: ({ mu, T, tau }) => {
      const VT = (K.kB * T) / K.e;
      const D = mu * VT;
      const L = Math.sqrt(D * tau);
      return {
        out: { D, L, VT },
        steps: [
          `k_BT/e = ${nf(K.kB)} · ${nf(T)} / ${nf(K.e)} = ${nf(VT)} V`,
          `D = μ·k_BT/e = ${nf(mu)} m²/(V·s) · ${nf(VT)} V = ${nf(D)} m²/s`,
          `L = √(Dτ) = √(${nf(D)} · ${nf(tau)}) = ${nf(L)} m`,
        ],
        interp: `D = ${fmt(D * 1e4, 2)} sm²/s, L = ${fmt(L * 1e6, 1)} μm. Eynshteyn munosabati aynimagan (Boltsman) yarimo‘tkazgich uchun o‘rinli. L — quyosh elementlari va fotodiodlarda yorug‘lik yaratgan tashuvchilar p–n o‘tishgacha yetib kelishi mumkin bo‘lgan masofa.`,
      };
    },
  },
  {
    id: 'dos',
    title: 'Energetik zonaning samarali holatlar zichligi',
    group: 'Elektron statistikasi',
    tex: String.raw`N_{c,v}=2\left(\frac{2\pi m^*k_BT}{h^2}\right)^{3/2}`,
    inputs: [
      { key: 'm', label: 'Holatlar zichligi samarali massasi', sym: 'm*/m₀', units: UN.one, def: 1.08, min: 0 },
      { key: 'T', label: 'Harorat', sym: 'T', units: UN.T, def: 300, min: 1 },
    ],
    outputs: [{ key: 'N', label: 'Samarali holatlar zichligi', sym: 'N', units: UN.conc }],
    compute: ({ m, T }) => {
      const base = (2 * Math.PI * m * K.me * K.kB * T) / K.h ** 2;
      const N = 2 * Math.pow(base, 1.5);
      return {
        out: { N },
        steps: [`2π m* k_BT / h² = ${nf(base)} m⁻²`, `N = 2 · (${nf(base)})^(3/2) = ${nf(N)} m⁻³`],
        interp: `N = ${fmtSci(N / 1e6, 3)} sm⁻³ — zona chetidan ~k_BT oralig‘idagi holatlarni bitta sathga «yig‘ganda» olinadigan ekvivalent zichlik. N ∝ T^(3/2). Si (m*_e = 1,08): N_c ≈ 2,8·10¹⁹ sm⁻³ (300 K).`,
      };
    },
  },
  {
    id: 'foton',
    title: 'Foton energiyasi',
    group: 'Optika',
    tex: String.raw`E=h\nu=\frac{hc}{\lambda},\qquad \tilde\nu=\frac{1}{\lambda}`,
    inputs: [{ key: 'lam', label: 'To‘lqin uzunligi', sym: 'λ', units: UN.lenNm, def: 550, min: 0 }],
    outputs: [
      { key: 'E', label: 'Foton energiyasi', sym: 'E', units: UN.energy },
      { key: 'nu', label: 'Chastota', sym: 'ν', units: UN.freq },
      { key: 'wn', label: 'To‘lqin soni', sym: 'ν̃', units: UN.wavenum },
      { key: 'p', label: 'Impuls', sym: 'p = h/λ', units: [U('kg·m/s', 1)] },
    ],
    compute: ({ lam }) => {
      if (lam <= 0) return fail('λ musbat bo‘lishi kerak.');
      const E = (K.h * K.c) / lam;
      const eV = E / K.e;
      const region = eV >= 3.26 ? 'ultrabinafsha (UB)' : eV >= 1.59 ? 'ko‘rinadigan' : 'infraqizil (IQ)';
      return {
        out: { E, nu: K.c / lam, wn: 1 / lam, p: K.h / lam },
        steps: [`E = hc/λ = ${nf(K.h)} · ${nf(K.c)} / ${nf(lam)} m = ${nf(E)} J`, `E = ${nf(E)} J / ${nf(K.e)} C = ${nf(eV)} eV`, `ν = c/λ = ${nf(K.c / lam)} Hz`],
        interp: `Soha: ${region}. Amaliy formula: E[eV] ≈ 1239,84 / λ[nm]. Bu foton Eg < ${fmt(eV, 2)} eV bo‘lgan yarimo‘tkazgichlarda tasmalararo yutiladi (masalan, ${eV > 1.12 ? 'Si da yutiladi' : 'Si uchun shaffof'}).`,
      };
    },
  },
  {
    id: 'yutilish',
    title: 'Yorug‘lik yutilish koeffitsiyenti',
    group: 'Optika',
    tex: String.raw`\alpha=\frac{4\pi k}{\lambda},\qquad \frac{I(d)}{I_0}=e^{-\alpha d}\ \ \text{(Buger–Lambert–Ber)}`,
    inputs: [
      { key: 'k', label: 'So‘nish koeffitsiyenti', sym: 'k', units: UN.one, def: 0.0064, min: 0 },
      { key: 'lam', label: 'To‘lqin uzunligi', sym: 'λ', units: UN.lenNm, def: 800, min: 0 },
      { key: 'd', label: 'Qatlam qalinligi', sym: 'd', units: UN.lenUm, def: 10, min: 0 },
    ],
    outputs: [
      { key: 'a', label: 'Yutilish koeffitsiyenti', sym: 'α', units: UN.alpha },
      { key: 'dp', label: 'Kirish chuqurligi', sym: '1/α', units: UN.lenUm },
      { key: 'T', label: 'Qatlamdan o‘tgan ulush (ichki)', sym: 'I/I₀', units: UN.one },
    ],
    compute: ({ k, lam, d }) => {
      if (lam <= 0) return fail('λ musbat bo‘lishi kerak.');
      const a = (4 * Math.PI * k) / lam;
      const T = Math.exp(-a * d);
      return {
        out: { a, dp: a > 0 ? 1 / a : Infinity, T },
        steps: [`α = 4πk/λ = 4π · ${nf(k)} / ${nf(lam)} m = ${nf(a)} m⁻¹`, `1/α = ${a > 0 ? nf(1 / a) : '∞'} m`, `I/I₀ = e^(−αd) = e^(−${nf(a * d)}) = ${nf(T)}`],
        interp: `α = ${fmtSci(a / 100, 2)} sm⁻¹. I/I₀ sirtdan qaytishni hisobga olmaydi (faqat material ichidagi so‘nish). Standart misol: Si, λ = 800 nm, k ≈ 0,0064 → α ≈ 10³ sm⁻¹ (kirish chuqurligi ~10 μm) — Taxminiy qiymat.`,
      };
    },
  },
  {
    id: 'debay',
    title: 'Debay harorati',
    group: 'Panjara dinamikasi',
    tex: String.raw`k_D=(6\pi^2 n)^{1/3},\qquad \omega_D=v_s k_D,\qquad \theta_D=\frac{\hbar\omega_D}{k_B}=\frac{\hbar v_s}{k_B}(6\pi^2 n)^{1/3}`,
    inputs: [
      { key: 'v', label: 'O‘rtacha tovush tezligi', sym: 'v_s', units: UN.vel, def: 2630, min: 0, hint: '3/v_s³ = 1/v_L³ + 2/v_T³ bo‘yicha o‘rtachalangan' },
      { key: 'n', label: 'Atomlar konsentratsiyasi', sym: 'n', units: UN.conc, def: 8.47e22, min: 0 },
    ],
    outputs: [
      { key: 'th', label: 'Debay harorati', sym: 'θ_D', units: UN.T },
      { key: 'w', label: 'Debay chastotasi', sym: 'ω_D', units: UN.angFreq },
      { key: 'E', label: 'Maksimal fonon energiyasi', sym: 'ħω_D', units: UN.energy },
    ],
    compute: ({ v, n }) => {
      if (n <= 0 || v <= 0) return fail('n va v_s musbat bo‘lishi kerak.');
      const kD = Math.cbrt(6 * Math.PI ** 2 * n);
      const w = v * kD;
      const th = (K.hbar * w) / K.kB;
      return {
        out: { th, w, E: K.hbar * w },
        steps: [`k_D = (6π²·${nf(n)})^(1/3) = ${nf(kD)} m⁻¹`, `ω_D = v_s·k_D = ${nf(v)} · ${nf(kD)} = ${nf(w)} rad/s`, `θ_D = ħω_D/k_B = ${nf(th)} K`],
        interp: `T ≪ θ_D da panjara issiqlik sig‘imi T³ qonuniga bo‘ysunadi, T ≫ θ_D da Dulong–Pti qiymatiga (3Nk_B) yaqinlashadi. Standart misol: Cu (n = 8,47·10²² sm⁻³, v_s ≈ 2,6 km/s — Taxminiy qiymat) → θ_D ≈ 343 K (Kittel, past harorat). Debay modeli barcha tarmoqlar uchun bitta chiziqli dispersiyani qabul qiladi.`,
      };
    },
  },
];

export const CALC_BY_ID = new Map(CALCS.map((c) => [c.id, c]));
