import { RAW_ELEMENTS } from './elements.raw';

export type CategoryKey = 'am' | 'aem' | 'tm' | 'pm' | 'ml' | 'nm' | 'hal' | 'ng' | 'ln' | 'an';
export type Phase = 's' | 'l' | 'g';
export type Magnet = 'd' | 'p' | 'f' | 'a';
export type Crystal = 'sc' | 'bcc' | 'fcc' | 'hcp' | 'dhcp' | 'dia' | 'hex' | 'rho' | 'orth' | 'tet' | 'mono' | 'cub';

export interface ChemElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  /** Barqaror izotopi yo‘q — massa eng barqaror izotop massa soni. */
  massIsMassNumber: boolean;
  category: CategoryKey;
  config: string;
  en: number | null;
  ie1: number | null;
  ea: number | null;
  radius: number | null;
  covalent: number | null;
  density: number | null;
  melt: number | null;
  boil: number | null;
  oxidation: string[];
  phase: Phase;
  crystal: Crystal | null;
  magnet: Magnet | null;
  isotopeA: number;
  period: number;
  group: number | null;
  block: 's' | 'p' | 'd' | 'f';
  /** Grid joylashuvi (1-asosli): ustun, qator. f-elementlar 9–10-qatorlarda. */
  col: number;
  row: number;
  /** Z ≥ 104: xossalar nazariy bashorat. */
  predicted: boolean;
}

export const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  am: { label: 'Ishqoriy metallar', color: '#ff6b81' },
  aem: { label: 'Ishqoriy yer metallari', color: '#ffa94d' },
  tm: { label: 'O‘tish metallari', color: '#ffd43b' },
  pm: { label: 'Boshqa metallar', color: '#69db7c' },
  ml: { label: 'Yarim metallar', color: '#38d9a9' },
  nm: { label: 'Metallmaslar', color: '#4dabf7' },
  hal: { label: 'Galogenlar', color: '#74c0fc' },
  ng: { label: 'Inert gazlar', color: '#b197fc' },
  ln: { label: 'Lantanoidlar', color: '#f783ac' },
  an: { label: 'Aktinoidlar', color: '#e599f7' },
};

export const PHASE_LABEL: Record<Phase, string> = { s: 'qattiq', l: 'suyuq', g: 'gaz' };

export const CRYSTAL_LABEL: Record<Crystal, string> = {
  sc: 'Oddiy kubik',
  bcc: 'Hajmiy markazlashgan kubik',
  fcc: 'Yoqlari markazlashgan kubik',
  hcp: 'Geksagonal zich joylashgan',
  dhcp: 'Qo‘sh geksagonal zich joylashgan',
  dia: 'Olmos tipidagi kubik',
  hex: 'Geksagonal',
  rho: 'Romboedrik',
  orth: 'Ortorombik',
  tet: 'Tetragonal',
  mono: 'Monoklin',
  cub: 'Murakkab kubik',
};

export const MAGNET_LABEL: Record<Magnet, string> = {
  d: 'Diamagnit',
  p: 'Paramagnit',
  f: 'Ferromagnit',
  a: 'Antiferromagnit',
};

const num = (s: string): number | null => (s.trim() === '' ? null : Number(s));

function position(z: number): { period: number; group: number | null; col: number; row: number; fRow: boolean } {
  const ends = [2, 10, 18, 36, 54, 86, 118];
  let period = 1;
  while (z > ends[period - 1]) period++;
  const start = period === 1 ? 1 : ends[period - 2] + 1;
  const i = z - start + 1; // davr ichidagi tartib
  if (period === 1) {
    const g = z === 1 ? 1 : 18;
    return { period, group: g, col: g, row: 1, fRow: false };
  }
  if (period <= 3) {
    const g = i <= 2 ? i : i + 10;
    return { period, group: g, col: g, row: period, fRow: false };
  }
  if (period <= 5) return { period, group: i, col: i, row: period, fRow: false };
  // 6–7-davrlar
  if (i <= 2) return { period, group: i, col: i, row: period, fRow: false };
  if (i <= 17) {
    // La–Lu, Ac–Lr: alohida f-qatorlar
    return { period, group: i === 3 ? 3 : null, col: i, row: period + 3, fRow: true };
  }
  const g = i - 14;
  return { period, group: g, col: g, row: period, fRow: false };
}

function parse(): ChemElement[] {
  return RAW_ELEMENTS.trim()
    .split('\n')
    .map((line) => {
      const f = line.split('|');
      const z = Number(f[0]);
      const pos = position(z);
      const massStr = f[3];
      const massIsMassNumber = massStr.startsWith('[');
      const group = pos.group;
      let block: ChemElement['block'];
      if (pos.fRow) block = 'f';
      else if (group === 1 || group === 2 || z === 2) block = 's';
      else if (group !== null && group >= 13) block = 'p';
      else block = 'd';
      return {
        z,
        symbol: f[1],
        name: f[2],
        mass: Number(massStr.replace(/[[\]]/g, '')),
        massIsMassNumber,
        category: f[4] as CategoryKey,
        config: f[5],
        en: num(f[6]),
        ie1: num(f[7]),
        ea: num(f[8]),
        radius: num(f[9]),
        covalent: num(f[10]),
        density: num(f[11]),
        melt: num(f[12]),
        boil: num(f[13]),
        oxidation: f[14] ? f[14].split(',') : [],
        phase: (f[15] || 's') as Phase,
        crystal: (f[16] || null) as Crystal | null,
        magnet: (f[17] || null) as Magnet | null,
        isotopeA: Number(f[18]),
        period: pos.period,
        group,
        block,
        col: pos.col,
        row: pos.row,
        predicted: z >= 104,
      };
    });
}

export const ELEMENTS: ChemElement[] = parse();
export const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.symbol, e]));
export const byZ = (z: number): ChemElement | undefined => ELEMENTS[z - 1];

export const DATA_SOURCES = [
  'IUPAC CIAAW — standart atom massalari (2021)',
  'CRC Handbook of Chemistry and Physics, 97-nashr (2016)',
  'NIST Atomic Spectra Database — ionlanish energiyalari',
  'B. Cordero va boshq., Dalton Trans. (2008) 2832 — kovalent radiuslar',
  'J. C. Slater, J. Chem. Phys. 41 (1964) 3199 — empirik atom radiuslari',
  'S. M. Sze, K. K. Ng, Physics of Semiconductor Devices, 3-nashr (2007)',
  'O. Madelung, Semiconductors: Data Handbook, 3-nashr (2004)',
];
