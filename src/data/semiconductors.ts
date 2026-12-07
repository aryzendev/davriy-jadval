/**
 * Yarimo‘tkazgich materiallarining asosiy parametrlari (300 K, agar boshqacha ko‘rsatilmagan bo‘lsa).
 * null — «Ma’lumot mavjud emas»; approx ro‘yxatidagi kalitlar — «Taxminiy qiymat».
 */

export type PropKey = 'eg' | 'chi' | 'eps' | 'me' | 'mh' | 'mun' | 'mup' | 'kappa' | 'nr' | 'ebr';

export interface PropDef {
  key: PropKey;
  label: string;
  unit: string;
  digits: number;
  hint: string;
}

export const PROPS: PropDef[] = [
  { key: 'eg', label: 'Taqiqlangan soha kengligi Eg', unit: 'eV', digits: 2, hint: 'Valent zona shipi va o‘tkazuvchanlik zonasi tubi orasidagi energiya farqi.' },
  { key: 'chi', label: 'Elektronga moyillik χ', unit: 'eV', digits: 2, hint: 'Vakuum sathidan o‘tkazuvchanlik zonasi tubigacha bo‘lgan energiya.' },
  { key: 'eps', label: 'Statik dielektrik singdiruvchanlik ε', unit: '', digits: 1, hint: 'Past chastotali nisbiy dielektrik singdiruvchanlik.' },
  { key: 'me', label: 'Elektron samarali massasi m*ₑ/m₀', unit: '', digits: 3, hint: 'Holatlar zichligi samarali massasi (vodiylar soni va anizotropiya hisobga olingan).' },
  { key: 'mh', label: 'Kovak samarali massasi m*ₕ/m₀', unit: '', digits: 2, hint: 'Og‘ir va yengil kovaklarning holatlar zichligi samarali massasi.' },
  { key: 'mun', label: 'Elektron harakatchanligi μₙ', unit: 'sm²/(V·s)', digits: 0, hint: 'Kam legirlangan namunada, xona haroratida.' },
  { key: 'mup', label: 'Kovak harakatchanligi μₚ', unit: 'sm²/(V·s)', digits: 0, hint: 'Kam legirlangan namunada, xona haroratida.' },
  { key: 'kappa', label: 'Issiqlik o‘tkazuvchanlik κ', unit: 'W/(m·K)', digits: 1, hint: 'Panjara issiqlik o‘tkazuvchanligi.' },
  { key: 'nr', label: 'Sindirish ko‘rsatkichi n', unit: '', digits: 2, hint: 'Yutilish chegarasidan pastroq energiyadagi (shaffoflik sohasi) qiymat.' },
  { key: 'ebr', label: 'Yorib o‘tish elektr maydoni', unit: 'MV/sm', digits: 1, hint: 'Ko‘chkisimon yorib o‘tishning kritik maydoni (legirlashga bog‘liq, taxminiy tartib).' },
];

export interface Varshni {
  eg0: number; // eV, 0 K
  alpha: number; // eV/K
  beta: number; // K
}

export interface SemiMaterial {
  id: string;
  name: string;
  formula: string;
  structure: string;
  lattice: string;
  crystalId?: string; // kristall laboratoriyasidagi tuzilma
  gap: 'to‘g‘ri' | 'bilvosita';
  cbMin: string; // o‘tkazuvchanlik zonasi minimumi joylashgan nuqta
  vbChar: string; // valent zona shipining orbital tabiati
  cbChar: string; // o‘tkazuvchanlik zonasi tubining orbital tabiati
  v: Record<PropKey, number | null>;
  approx: PropKey[];
  varshni: Varshni | null;
  varshniNote?: string;
  temp: string;
  source: string;
  notes: string[];
}

const SZE = 'S. M. Sze, K. K. Ng, Physics of Semiconductor Devices, 3-nashr, Wiley (2007)';
const IOFFE = 'Ioffe instituti NSM ma’lumotlar arxivi (Levinshtein va boshq., 1996–2001)';
const MAD = 'O. Madelung, Semiconductors: Data Handbook, 3-nashr, Springer (2004)';

export const SEMICONDUCTORS: SemiMaterial[] = [
  {
    id: 'si',
    name: 'Kremniy',
    formula: 'Si',
    structure: 'Olmos tipidagi kubik (Fd3̄m)',
    lattice: 'a = 5,431 Å',
    crystalId: 'si',
    gap: 'bilvosita',
    cbMin: 'Δ vodiysi, Γ–X yo‘nalishida ≈ 0,85·X (6 ta ekvivalent vodiy)',
    vbChar: 'Si 3p (bog‘lovchi sp³ holatlar), Γ nuqtada',
    cbChar: 'Si 3s–3p (antibog‘lovchi sp³ holatlar)',
    v: { eg: 1.12, chi: 4.05, eps: 11.7, me: 1.08, mh: 0.81, mun: 1400, mup: 450, kappa: 130, nr: 3.42, ebr: 0.3 },
    approx: [],
    varshni: { eg0: 1.17, alpha: 4.73e-4, beta: 636 },
    temp: '300 K',
    source: `${SZE}; ${IOFFE}`,
    notes: ['Mikroelektronikaning asosiy materiali; tabiiy oksidi SiO₂ sifatli dielektrik.', 'Bilvosita tirqish tufayli yorug‘lik chiqarish samaradorligi juda past.'],
  },
  {
    id: 'ge',
    name: 'Germaniy',
    formula: 'Ge',
    structure: 'Olmos tipidagi kubik (Fd3̄m)',
    lattice: 'a = 5,658 Å',
    crystalId: 'ge',
    gap: 'bilvosita',
    cbMin: 'L nuqta (4 ta ekvivalent yarim vodiy)',
    vbChar: 'Ge 4p, Γ nuqtada',
    cbChar: 'Ge 4s–4p (antibog‘lovchi)',
    v: { eg: 0.66, chi: 4.0, eps: 16.0, me: 0.56, mh: 0.29, mun: 3900, mup: 1900, kappa: 58, nr: 4.0, ebr: 0.1 },
    approx: [],
    varshni: { eg0: 0.7437, alpha: 4.774e-4, beta: 235 },
    temp: '300 K',
    source: `${SZE}; ${IOFFE}`,
    notes: ['Birinchi tranzistor (1947) germaniyda yasalgan.', 'Γ nuqtadagi to‘g‘ri tirqish (≈ 0,8 eV) bilvosita tirqishdan atigi ~0,14 eV yuqori.'],
  },
  {
    id: 'gaas',
    name: 'Galliy arsenid',
    formula: 'GaAs',
    structure: 'Rux aldamasi (sfalerit, F4̄3m)',
    lattice: 'a = 5,6533 Å',
    crystalId: 'gaas',
    gap: 'to‘g‘ri',
    cbMin: 'Γ nuqta',
    vbChar: 'As 4p, Γ nuqtada',
    cbChar: 'Ga 4s',
    v: { eg: 1.424, chi: 4.07, eps: 12.9, me: 0.063, mh: 0.53, mun: 8500, mup: 400, kappa: 46, nr: 3.3, ebr: 0.4 },
    approx: [],
    varshni: { eg0: 1.519, alpha: 5.405e-4, beta: 204 },
    temp: '300 K',
    source: `${SZE}; ${IOFFE}`,
    notes: ['To‘g‘ri tirqishli: lazer diodlari, yuqori chastotali tranzistorlar (HEMT), quyosh elementlari.'],
  },
  {
    id: 'gan',
    name: 'Galliy nitrid',
    formula: 'GaN',
    structure: 'Vurtsit (P6₃mc)',
    lattice: 'a = 3,189 Å; c = 5,185 Å',
    crystalId: 'gan',
    gap: 'to‘g‘ri',
    cbMin: 'Γ nuqta',
    vbChar: 'N 2p',
    cbChar: 'Ga 4s',
    v: { eg: 3.39, chi: 4.1, eps: 8.9, me: 0.2, mh: 0.8, mun: 1000, mup: 200, kappa: 130, nr: 2.3, ebr: 3.3 },
    approx: ['mh', 'mup', 'nr', 'chi'],
    varshni: { eg0: 3.47, alpha: 7.7e-4, beta: 600 },
    temp: '300 K',
    source: `${IOFFE}; ${MAD}`,
    notes: ['Ko‘k va oq yorug‘lik diodlari (2014-yil Nobel mukofoti), yuqori quvvatli HEMT tranzistorlar.', 'Kovak harakatchanligi — yuqori chegara; Mg bilan legirlangan amaliy namunalarda ancha kichik.'],
  },
  {
    id: 'sic',
    name: 'Kremniy karbid (4H)',
    formula: '4H-SiC',
    structure: 'Geksagonal politip 4H (P6₃mc)',
    lattice: 'a = 3,073 Å; c = 10,053 Å',
    crystalId: 'sic4h',
    gap: 'bilvosita',
    cbMin: 'M nuqta',
    vbChar: 'C 2p',
    cbChar: 'Si 3s–3p',
    v: { eg: 3.26, chi: 3.7, eps: 9.7, me: 0.77, mh: 1.0, mun: 900, mup: 120, kappa: 370, nr: 2.6, ebr: 3.0 },
    approx: ['chi', 'me', 'mh', 'kappa', 'nr', 'ebr'],
    varshni: { eg0: 3.297, alpha: 6.5e-4, beta: 1300 },
    varshniNote: 'α va β — Ioffe arxividan; Eg(0) jadvaldagi 300 K qiymatiga moslab olingan.',
    temp: '300 K',
    source: `${IOFFE}; ${MAD}`,
    notes: ['Yuqori kuchlanishli va yuqori haroratli quvvat elektronikasi (MOSFET, Shottki diodlari).', 'Adabiyotda Eg uchun 3,23–3,26 eV oralig‘idagi qiymatlar keltiriladi.'],
  },
  {
    id: 'inp',
    name: 'Indiy fosfid',
    formula: 'InP',
    structure: 'Rux aldamasi (sfalerit, F4̄3m)',
    lattice: 'a = 5,8687 Å',
    gap: 'to‘g‘ri',
    cbMin: 'Γ nuqta',
    vbChar: 'P 3p',
    cbChar: 'In 5s',
    v: { eg: 1.344, chi: 4.38, eps: 12.5, me: 0.08, mh: 0.6, mun: 5400, mup: 200, kappa: 68, nr: 3.1, ebr: 0.5 },
    approx: ['mh', 'nr'],
    varshni: { eg0: 1.421, alpha: 4.9e-4, beta: 327 },
    temp: '300 K',
    source: `${IOFFE}; ${SZE}`,
    notes: ['Optik tolali aloqa (1,3–1,55 µm) uchun InGaAsP lazerlar va fotodetektorlar tagligi.'],
  },
  {
    id: 'gap',
    name: 'Galliy fosfid',
    formula: 'GaP',
    structure: 'Rux aldamasi (sfalerit, F4̄3m)',
    lattice: 'a = 5,4505 Å',
    gap: 'bilvosita',
    cbMin: 'X nuqta',
    vbChar: 'P 3p',
    cbChar: 'Ga 4s–4p (X vodiysi)',
    v: { eg: 2.26, chi: 3.8, eps: 11.1, me: 0.79, mh: 0.6, mun: 250, mup: 150, kappa: 110, nr: 3.2, ebr: 1.0 },
    approx: ['mh', 'nr', 'ebr'],
    varshni: { eg0: 2.34, alpha: 6.2e-4, beta: 460 },
    temp: '300 K',
    source: `${IOFFE}; ${SZE}`,
    notes: ['Bilvosita bo‘lsa ham, azot izoelektron aralashmasi bilan yashil yorug‘lik diodlarida ishlatilgan.'],
  },
  {
    id: 'zno',
    name: 'Rux oksidi',
    formula: 'ZnO',
    structure: 'Vurtsit (P6₃mc)',
    lattice: 'a = 3,2496 Å; c = 5,2042 Å',
    crystalId: 'zno',
    gap: 'to‘g‘ri',
    cbMin: 'Γ nuqta',
    vbChar: 'O 2p',
    cbChar: 'Zn 4s',
    v: { eg: 3.37, chi: 4.3, eps: 8.5, me: 0.24, mh: 0.59, mun: 200, mup: 50, kappa: 60, nr: 2.0, ebr: null },
    approx: ['chi', 'eps', 'mh', 'mup', 'kappa', 'nr'],
    varshni: null,
    temp: '300 K',
    source: 'Ü. Özgür va boshq., J. Appl. Phys. 98, 041301 (2005); ' + MAD,
    notes: ['Eksiton bog‘lanish energiyasi ≈ 60 meV — xona haroratida eksiton nurlanishi mumkin.', 'Barqaror p-turdagi legirlash hali ham muammo.'],
  },
  {
    id: 'cdte',
    name: 'Kadmiy tellurid',
    formula: 'CdTe',
    structure: 'Rux aldamasi (sfalerit, F4̄3m)',
    lattice: 'a = 6,481 Å',
    gap: 'to‘g‘ri',
    cbMin: 'Γ nuqta',
    vbChar: 'Te 5p',
    cbChar: 'Cd 5s',
    v: { eg: 1.5, chi: 4.28, eps: 10.2, me: 0.11, mh: 0.4, mun: 1050, mup: 100, kappa: 6.2, nr: 2.7, ebr: null },
    approx: ['eps', 'mh', 'mup', 'nr'],
    varshni: null,
    temp: '300 K',
    source: MAD,
    notes: ['Yupqa pardali quyosh elementlari (Eg quyosh spektri uchun deyarli optimal).', 'Adabiyotda Eg uchun 1,44–1,50 eV keltiriladi.'],
  },
  {
    id: 'mapi',
    name: 'Perovskit: metilammoniy qo‘rg‘oshin yodid',
    formula: 'CH₃NH₃PbI₃',
    structure: 'Perovskit; 300 K da tetragonal (I4/mcm), ≈ 330 K dan yuqorida kubik',
    lattice: 'a ≈ 8,87 Å; c ≈ 12,66 Å (tetragonal)',
    gap: 'to‘g‘ri',
    cbMin: 'R nuqta (kubik faza; tetragonal fazada Γ ga o‘tadi)',
    vbChar: 'I 5p + Pb 6s (antibog‘lovchi)',
    cbChar: 'Pb 6p (kuchli spin-orbital ta’sir)',
    v: { eg: 1.6, chi: 3.9, eps: null, me: 0.2, mh: 0.2, mun: null, mup: null, kappa: 0.5, nr: 2.5, ebr: null },
    approx: ['eg', 'chi', 'me', 'mh', 'kappa', 'nr'],
    varshni: null,
    varshniNote: 'Bu materialda Eg harorat ortishi bilan kamaymaydi, balki ortadi — Varshni modeli qo‘llanmaydi.',
    temp: '300 K',
    source: 'L. M. Herz, ACS Energy Lett. 2, 1539 (2017); C. C. Stoumpos va boshq., Inorg. Chem. 52, 9019 (2013); A. Miyata va boshq., Nat. Phys. 11, 582 (2015)',
    notes: [
      'Yuqori samarali quyosh elementlari uchun gibrid organik-noorganik material.',
      'Statik ε chastotaga va ion harakatiga kuchli bog‘liq (ε∞ ≈ 6,5, past chastotada o‘nlab), shuning uchun bitta qiymat berilmagan.',
      'Harakatchanlik yupqa pardalarda taxminan 1–100 sm²/(V·s) oralig‘ida, namunaga bog‘liq.',
      'Samarali massalar: keltirilgan massa μ ≈ 0,104 m₀ (Miyata 2015) asosidagi baho.',
    ],
  },
  {
    id: 'mos2',
    name: 'Molibden disulfid',
    formula: 'MoS₂',
    structure: 'Qatlamli 2H politip (P6₃/mmc); bir qatlam — 2D material',
    lattice: 'a = 3,16 Å; c = 12,29 Å (hajmiy)',
    gap: 'bilvosita',
    cbMin: 'Hajmiy kristall: Γ–K oralig‘ida (Λ); bir qatlam: K nuqta (to‘g‘ri tirqish)',
    vbChar: 'Mo 4d (d_z²) + S 3p (Γ), Mo 4d (K)',
    cbChar: 'Mo 4d',
    v: { eg: 1.23, chi: null, eps: null, me: 0.5, mh: 0.6, mun: null, mup: null, kappa: null, nr: null, ebr: null },
    approx: ['me', 'mh'],
    varshni: null,
    temp: '300 K',
    source: 'K. F. Mak va boshq., Phys. Rev. Lett. 105, 136805 (2010); Q. H. Wang va boshq., Nat. Nanotechnol. 7, 699 (2012)',
    notes: [
      'Jadvaldagi Eg — hajmiy (bilvosita) qiymat. Bir qatlamda tirqish to‘g‘ri bo‘lib, optik qiymati ≈ 1,8–1,9 eV.',
      'Samarali massalar — nazariy (DFT) baholar; xossalar qatlamlar soniga kuchli bog‘liq.',
    ],
  },
];

export const SEMI_BY_ID = new Map(SEMICONDUCTORS.map((m) => [m.id, m]));

/** Kremniydagi nuqsonlar: turi, energetik sathi va xossalarga ta’siri. */
export type DefectKind = 'sub' | 'int' | 'vac' | 'complex';

export interface DefectInfo {
  id: string;
  label: string;
  kind: DefectKind;
  el: string; // sahnada ko‘rsatiladigan atom ('Va' — vakansiya)
  role: string;
  level: string;
  levelApprox?: boolean;
  electronic: string;
  optical: string;
  magnetic: string;
  source: string;
}

export const DEFECTS: DefectInfo[] = [
  {
    id: 'B',
    label: 'Bor (B_Si) — almashtiruvchi',
    kind: 'sub',
    el: 'B',
    role: 'Sayoz akseptor (III guruh)',
    level: 'Ev + 0,045 eV',
    electronic: 'Bitta valent elektron yetishmaydi: xona haroratida deyarli to‘liq ionlashib, kovak beradi — p-turdagi o‘tkazuvchanlik.',
    optical: 'Past haroratda uzoq infraqizil sohada vodorodsimon akseptor o‘tish chiziqlari; yuqori konsentratsiyada erkin tashuvchilar yutilishi.',
    magnetic: 'Ionlashgan holatda magnit momenti yo‘q; neytral akseptor past haroratda paramagnit.',
    source: SZE,
  },
  {
    id: 'P',
    label: 'Fosfor (P_Si) — almashtiruvchi',
    kind: 'sub',
    el: 'P',
    role: 'Sayoz donor (V guruh)',
    level: 'Ec − 0,045 eV',
    electronic: 'Ortiqcha beshinchi elektron kuchsiz bog‘langan: xona haroratida o‘tkazuvchanlik zonasiga o‘tadi — n-turdagi o‘tkazuvchanlik.',
    optical: 'Past haroratda vodorodsimon donor sathlari orasidagi infraqizil yutilish chiziqlari (1s → 2p, 3p …).',
    magnetic: 'Neytral donor (S = 1/2) past haroratda EPR spektrida ³¹P yadrosi bilan o‘ta nozik ajralish dubletini beradi (Feher, 1959).',
    source: SZE + '; G. Feher, Phys. Rev. 114, 1219 (1959)',
  },
  {
    id: 'As',
    label: 'Mishyak (As_Si) — almashtiruvchi',
    kind: 'sub',
    el: 'As',
    role: 'Sayoz donor (V guruh)',
    level: 'Ec − 0,054 eV',
    electronic: 'Fosforga o‘xshash n-turdagi donor; diffuziya koeffitsiyenti kichik bo‘lgani uchun keskin p–n o‘tishlar va sayoz qatlamlarda qo‘llaniladi.',
    optical: 'Vodorodsimon donor o‘tishlari fosfornikidan biroz yuqori energiyada.',
    magnetic: 'Neytral donor paramagnit; ⁷⁵As (I = 3/2) bilan EPR da to‘rtta o‘ta nozik chiziq.',
    source: SZE,
  },
  {
    id: 'Mn',
    label: 'Marganets (Mn_Si) — almashtiruvchi',
    kind: 'sub',
    el: 'Mn',
    role: 'O‘tish metali; kremniyda kam uchraydigan holat',
    level: 'Ma’lumot mavjud emas (eksperimental ma’lumotlar bahsli)',
    electronic: 'Kremniyda marganets asosan oraliq tugunlarda joylashadi; tugun holatidagi Mn ning sathlari aniq aniqlanmagan.',
    optical: 'Chuqur sathlar orqali taqiqlangan soha ichida qo‘shimcha yutilish va rekombinatsiya kanallari paydo bo‘lishi mumkin.',
    magnetic: 'Mn ning qisman to‘lgan 3d qobig‘i lokal magnit moment beradi. Mn bilan legirlangan Si da ferromagnetizm DFT asosida bashorat qilingan (nazariy natija); eksperimentlarda ko‘pincha MnSi₁.₇ nanoklasterlari hissasi kuzatiladi.',
    source: 'K. Graff, Metal Impurities in Silicon-Device Fabrication, Springer (2000)',
  },
  {
    id: 'Mni',
    label: 'Marganets (Mn_i) — oraliq tugunda',
    kind: 'int',
    el: 'Mn',
    role: 'Chuqur sathli markaz, tetraedrik oraliq tugunda',
    level: 'Ec − 0,11 eV; Ec − 0,42 eV; Ev + 0,32 eV (turli zaryad holatlari)',
    levelApprox: true,
    electronic: 'Taqiqlangan soha o‘rtasiga yaqin chuqur sathlar tashuvchilarni tutib oladi va rekombinatsiya markazi bo‘ladi — yashash vaqti kamayadi, kompensatsiya kuchayadi.',
    optical: 'Soha ichidagi sathlar orqali Eg dan kichik energiyali fotonlarning yutilishi (fotoo‘tkazuvchanlikning infraqizil chegarasi siljiydi).',
    magnetic: 'Lokal magnit momentli paramagnit markaz; EPR da bir necha zaryad holati kuzatilgan (Ludwig va Woodbury, 1962).',
    source: 'K. Graff (2000); H. Czaputa va boshq. (1985); G. W. Ludwig, H. H. Woodbury, Solid State Phys. 13, 223 (1962)',
  },
  {
    id: 'Sii',
    label: 'O‘z-o‘zidan oraliq atom (Si_i)',
    kind: 'int',
    el: 'Si',
    role: 'Ichki nuqtaviy nuqson (Frenkel juftining bir qismi)',
    level: 'Ma’lumot mavjud emas (juda harakatchan, past haroratda ham ko‘chadi)',
    electronic: 'Aralashmalar diffuziyasini kuchaytiradi (masalan, B ning o‘ta tez diffuziyasi), ion implantatsiyasidan keyin ko‘p hosil bo‘ladi.',
    optical: 'To‘plangan oraliq atomlar {311} nuqsonlarini hosil qiladi; ular yorug‘lik nurlanishi spektrida alohida chiziqlar beradi.',
    magnetic: 'Ma’lumot mavjud emas.',
    source: 'G. D. Watkins, Mater. Sci. Semicond. Process. 3, 227 (2000)',
  },
  {
    id: 'V',
    label: 'Vakansiya (V)',
    kind: 'vac',
    el: 'Va',
    role: 'Ichki nuqtaviy nuqson — bo‘sh tugun',
    level: 'Bir nechta zaryad holati (V⁺⁺ … V⁻⁻), manfiy-U xossasiga ega',
    electronic: 'To‘rtta uzilgan bog‘ taqiqlangan sohada sathlar hosil qiladi; atrofdagi atomlar Yan–Teller siljishiga uchraydi.',
    optical: 'Nurlanishdan keyingi namunalarda soha ichidagi yutilish chiziqlari.',
    magnetic: 'V⁺ va V⁻ holatlari paramagnit (EPR da kuzatilgan).',
    source: 'G. D. Watkins, Mater. Sci. Semicond. Process. 3, 227 (2000)',
  },
  {
    id: 'VP',
    label: 'Vakansiya–fosfor kompleksi (E-markaz)',
    kind: 'complex',
    el: 'P',
    role: 'Vakansiya–aralashma kompleksi: P atomi va qo‘shni vakansiya',
    level: 'Ec − 0,44 eV (akseptor)',
    electronic: 'Donorni passivlaydi va elektron tuzog‘i bo‘ladi; nurlangan n-Si da tashuvchilar konsentratsiyasi kamayadi.',
    optical: 'Chuqur sath orqali infraqizil yutilish va rekombinatsiya.',
    magnetic: 'Neytral holati paramagnit (EPR: Si-G8 spektri).',
    source: 'G. D. Watkins, J. W. Corbett, Phys. Rev. 134, A1359 (1964)',
  },
];

/** Kremniyda atomlar konsentratsiyasi, sm⁻³ (8 atom / a³). */
export const SI_ATOM_DENSITY = 4.995e22;

