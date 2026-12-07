/** Magnit materiallar: kristall tuzilishi, magnit tartib va manbali parametrlar. */

export type V3m = [number, number, number];

export interface MagAtom {
  el: string;
  p: V3m; // Dekart koordinatalar, Å
  m: V3m; // magnit moment yo‘nalishi (birlik vektor), nolga teng — magnitsiz atom
}

export interface MagMaterial {
  id: string;
  name: string;
  order: 'Ferromagnit' | 'Antiferromagnit';
  structure: string;
  lattice: string;
  moment: string; // μ_B / magnit atom
  momentApprox?: boolean;
  tOrder: number; // Kyuri yoki Neel harorati, K
  tLabel: 'T_C' | 'T_N';
  easy: string;
  config: string;
  note: string;
  source: string;
  build: () => MagAtom[];
}

const KIT = 'Kittel, «Introduction to Solid State Physics», 8-nashr, 11-bob 1 va 2-jadvallar';
const CRC = 'CRC Handbook of Chemistry and Physics (panjara doimiylari, ~295 K)';

function cubic(a: number, basis: V3m[], n: number, moment: (f: V3m) => V3m, el: (f: V3m) => string = () => ''): MagAtom[] {
  const out: MagAtom[] = [];
  const seen = new Set<string>();
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++)
      for (let k = 0; k <= n; k++)
        for (const b of basis) {
          const g: V3m = [b[0] + i, b[1] + j, b[2] + k];
          if (g.some((x) => x > n + 1e-6)) continue;
          const key = g.join(',');
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ el: el(g), p: [(g[0] - n / 2) * a, (g[1] - n / 2) * a, (g[2] - n / 2) * a], m: moment(g) });
        }
  return out;
}

const UP: V3m = [0, 0, 1];
const FCC: V3m[] = [
  [0, 0, 0],
  [0.5, 0.5, 0],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
];
const s3 = 1 / Math.sqrt(6);
/** NaCl tipidagi AF-II: (111) tekisliklarda ferromagnit, qo‘shni (111) tekisliklar qarama-qarshi. */
function rocksaltAF(a: number, metal: string): MagAtom[] {
  const basis: V3m[] = [...FCC, ...FCC.map((f) => [f[0] + 0.5, f[1], f[2]] as V3m)];
  const dir: V3m = [s3, s3, -2 * s3]; // (111) tekislikdagi yo‘nalish, [11−2]
  return cubic(
    a,
    basis,
    1,
    (f) => {
      const isMetal = Math.round(2 * (f[0] + f[1] + f[2])) % 2 === 0;
      if (!isMetal) return [0, 0, 0];
      const plane = Math.round(2 * (f[0] + f[1] + f[2]));
      const sg = (plane / 2) % 2 === 0 ? 1 : -1;
      return [dir[0] * sg, dir[1] * sg, dir[2] * sg];
    },
    (f) => (Math.round(2 * (f[0] + f[1] + f[2])) % 2 === 0 ? metal : 'O'),
  );
}

export const MAG_MATERIALS: MagMaterial[] = [
  {
    id: 'fe',
    name: 'α-Fe (temir)',
    order: 'Ferromagnit',
    structure: 'Hajmiy markazlashgan kub (HMK), Im3̄m',
    lattice: 'a = 2,8665 Å',
    moment: '2,22',
    tOrder: 1043,
    tLabel: 'T_C',
    easy: '⟨100⟩',
    config: 'Barcha atom momentlari parallel',
    note: 'Moment butun son emas — 3d elektronlar zonaviy (itinerant) xarakterga ega; Stoner modeli bilan tushuntiriladi.',
    source: `${KIT}; ${CRC}`,
    build: () => cubic(2.8665, [[0, 0, 0], [0.5, 0.5, 0.5]], 2, () => [1, 0, 0], () => 'Fe'),
  },
  {
    id: 'co',
    name: 'Co (kobalt)',
    order: 'Ferromagnit',
    structure: 'Geksagonal zich joylashgan (GZJ), P6₃/mmc (≈ 690 K gacha)',
    lattice: 'a = 2,507 Å, c = 4,069 Å',
    moment: '1,72',
    tOrder: 1388,
    tLabel: 'T_C',
    easy: 'c o‘qi [0001]',
    config: 'Barcha atom momentlari parallel, c o‘qi bo‘ylab',
    note: 'Eng yuqori Kyuri haroratli element. Kuchli magnitokristall anizotropiya — c o‘qi oson magnitlanish yo‘nalishi.',
    source: `${KIT}; ${CRC}`,
    build: () => {
      const a = 2.507;
      const c = 4.069;
      const out: MagAtom[] = [];
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (let k = 0; k < 2; k++)
            for (const b of [
              [0, 0, 0],
              [1 / 3, 2 / 3, 0.5],
            ]) {
              const fx = b[0] + i;
              const fy = b[1] + j;
              const x = a * (fx - 0.5 * fy);
              const y = a * ((Math.sqrt(3) / 2) * fy);
              if (Math.hypot(x, y) > 3.2) continue;
              out.push({ el: 'Co', p: [x, y, (b[2] + k - 0.75) * c], m: UP });
            }
      return out;
    },
  },
  {
    id: 'ni',
    name: 'Ni (nikel)',
    order: 'Ferromagnit',
    structure: 'Yoqlari markazlashgan kub (YMK), Fm3̄m',
    lattice: 'a = 3,524 Å',
    moment: '0,61',
    tOrder: 627,
    tLabel: 'T_C',
    easy: '⟨111⟩',
    config: 'Barcha atom momentlari parallel, [111] bo‘ylab',
    note: 'Kichik moment (≈ 0,6 μ_B) — 3d zona deyarli to‘lgan, faqat ozchilik spin zonasida bo‘sh holatlar bor.',
    source: `${KIT}; ${CRC}`,
    build: () => {
      const d = 1 / Math.sqrt(3);
      return cubic(3.524, FCC, 1, () => [d, d, d], () => 'Ni');
    },
  },
  {
    id: 'mno',
    name: 'MnO (marganes oksidi)',
    order: 'Antiferromagnit',
    structure: 'NaCl tipi (T > T_N da Fm3̄m)',
    lattice: 'a = 4,445 Å',
    moment: '≈ 4,6 (Mn²⁺, S = 5/2; faqat spin qiymati 5)',
    momentApprox: true,
    tOrder: 116,
    tLabel: 'T_N',
    easy: '(111) tekislik ichida',
    config: 'AF-II: har bir (111) tekislik ferromagnit, qo‘shni tekisliklar qarama-qarshi',
    note: 'Neytron difraksiyasi bilan magnit tartibi birinchi aniqlangan modda (Shull va Smart, 1949). Mn–O–Mn o‘ta almashinuvi (superexchange) antiferromagnit bog‘lanish beradi.',
    source: `${KIT}; C. G. Shull, J. S. Smart, Phys. Rev. 76, 1256 (1949); moment — neytron ma’lumotlari bo‘yicha taxminiy`,
    build: () => rocksaltAF(4.445, 'Mn'),
  },
  {
    id: 'nio',
    name: 'NiO (nikel oksidi)',
    order: 'Antiferromagnit',
    structure: 'NaCl tipi (kichik romboedrik buzilish bilan)',
    lattice: 'a = 4,177 Å',
    moment: '≈ 1,9 (Ni²⁺, S = 1)',
    momentApprox: true,
    tOrder: 525,
    tLabel: 'T_N',
    easy: '(111) tekislik ichida',
    config: 'AF-II, MnO bilan bir xil',
    note: 'Xona haroratida antiferromagnit — spintronikada (spin klapanlarda almashinuv siljishi) va antiferromagnit spintronika tadqiqotlarida qo‘llaniladi.',
    source: `${KIT}; moment — taxminiy`,
    build: () => rocksaltAF(4.177, 'Ni'),
  },
];

export const MAG_BY_ID = new Map(MAG_MATERIALS.map((m) => [m.id, m]));

/** Elementar Mn haqida izoh: real tuzilma murakkab, shuning uchun 3D da ko‘rsatilmaydi. */
export const MN_NOTE =
  'Sof marganes (α-Mn) yacheykasida 58 ta atom bor va uning antiferromagnit tartibi kollinear emas (T_N ≈ 95 K) — bu tuzilmani soddalashtirmasdan tasvirlash murakkab, shuning uchun Mn misoli sifatida MnO keltirilgan.';

/** Fermi sathidagi spin qutblanishi (tajriba, taxminiy diapazonlar). */
export const POLARIZATION: Array<{ m: string; p: string; note: string }> = [
  { m: 'Fe', p: '≈ 40–45 %', note: 'Andreev aks etishi (PCAR)' },
  { m: 'Co', p: '≈ 40–45 %', note: 'PCAR' },
  { m: 'Ni', p: '≈ 35–45 %', note: 'PCAR' },
  { m: 'Ni₈₀Fe₂₀ (permalloy)', p: '≈ 35–40 %', note: 'PCAR' },
  { m: 'CrO₂', p: '≈ 90 % va undan yuqori', note: 'Yarim metall (half-metal)' },
];
export const POL_SRC = 'R. J. Soulen va boshq., Science 282, 85 (1998); S. K. Upadhyay va boshq., PRL 81, 3247 (1998). Qiymatlar o‘lchash usuli va sirtga bog‘liq — taxminiy.';
