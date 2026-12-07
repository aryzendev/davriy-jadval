/** Optik ma’lumotlar: spektral sohalar, eksitonlar, IQ fotodetektor materiallari. */

/** Spektral sohalar (ISO 20473 bo‘yicha IQ bo‘linishi; ko‘rinadigan soha chegarasi ~380–780 nm). Energiya, eV. */
export const BANDS = [
  { id: 'ir', name: 'Infraqizil (IQ)', range: 'λ > 780 nm', lo: 0, hi: 1.59, fill: '#ff6b6b' },
  { id: 'vis', name: 'Ko‘rinadigan', range: '380–780 nm', lo: 1.59, hi: 3.26, fill: '#69db7c' },
  { id: 'uv', name: 'Ultrabinafsha (UB)', range: 'λ < 380 nm', lo: 3.26, hi: 100, fill: '#b197fc' },
] as const;

export const bandOf = (E: number) => BANDS.find((b) => E >= b.lo && E < b.hi)!;

/** Eksiton bog‘lanish energiyalari (tajriba, past harorat). */
export const EXCITONS: Array<{ m: string; eb: number; approx?: boolean; note?: string }> = [
  { m: 'Ge', eb: 4.15, note: 'bilvosita eksiton' },
  { m: 'GaAs', eb: 4.2 },
  { m: 'InP', eb: 5.1 },
  { m: 'CdTe', eb: 10.5 },
  { m: 'Si', eb: 14.7, note: 'bilvosita eksiton' },
  { m: 'ZnSe', eb: 20, approx: true },
  { m: 'GaN', eb: 25, approx: true },
  { m: 'CdS', eb: 28, approx: true },
  { m: 'ZnO', eb: 60 },
  { m: 'MoS₂ (monoqatlam)', eb: 300, approx: true, note: 'muhitga kuchli bog‘liq, ~0,2–0,5 eV' },
];
export const EXC_SRC = 'P. Y. Yu, M. Cardona, «Fundamentals of Semiconductors», 4-nashr, Springer (2010), 6-bob; O. Madelung, Semiconductors: Data Handbook (2004). meV.';

export interface IrDetector {
  m: string;
  kind: string;
  lo: number; // μm
  hi: number; // μm
  T: string; // ishchi harorat
  note: string;
}

/** IQ fotodetektor materiallari: tipik spektral diapazonlar (taxminiy, tuzilma va haroratga bog‘liq). */
export const IR_DETECTORS: IrDetector[] = [
  { m: 'Si', kind: 'Fotodiod (tasmalararo)', lo: 0.4, hi: 1.1, T: '300 K', note: 'Arzon, yetuk texnologiya; λ > 1,1 μm ni sezmaydi.' },
  { m: 'Ge', kind: 'Fotodiod', lo: 0.8, hi: 1.8, T: '300 K', note: 'Telekom diapazoni; qorong‘ilik toki Si dan katta.' },
  { m: 'In₀.₅₃Ga₀.₄₇As', kind: 'Fotodiod (InP ga moslashgan)', lo: 0.9, hi: 1.7, T: '300 K', note: 'SWIR va optik aloqa (1,31; 1,55 μm) uchun asosiy material.' },
  { m: 'PbS', kind: 'Fotorezistor (polikristall)', lo: 1, hi: 3, T: '300 K', note: 'Sovutishsiz ishlaydi, sekin javob.' },
  { m: 'PbSe', kind: 'Fotorezistor', lo: 1.5, hi: 4.7, T: '300 K', note: 'MWIR, sovutishsiz yoki termoelektrik sovutish.' },
  { m: 'InAs', kind: 'Fotodiod', lo: 1, hi: 3.5, T: '77–300 K', note: 'Eg ≈ 0,35 eV (300 K).' },
  { m: 'InSb', kind: 'Fotodiod', lo: 1, hi: 5.5, T: '77 K', note: 'MWIR (3–5 μm) uchun klassik material; suyuq azot sovutishi.' },
  { m: 'Hg₁₋ₓCdₓTe (MCT)', kind: 'Fotodiod / fotorezistor', lo: 1, hi: 25, T: '77–200 K', note: 'Tarkib x bilan Eg 0 dan 1,5 eV gacha sozlanadi — eng universal IQ material.' },
  { m: 'InAs/GaSb (II tur o‘ta panjara)', kind: 'Fotodiod', lo: 3, hi: 30, T: '77 K', note: 'Kvant tuzilma; MCT ga alternativ.' },
  { m: 'GaAs/AlGaAs QWIP', kind: 'Kvant o‘ra (zonaichi o‘tish)', lo: 3, hi: 20, T: '40–80 K', note: 'Tor spektral sezgirlik, bir jinsli katta matritsalar.' },
  { m: 'VOₓ mikrobolometr', kind: 'Issiqlik detektori', lo: 8, hi: 14, T: '300 K', note: 'Sovutishsiz teplovizorlar; foton detektori emas.' },
];
export const IR_SRC = 'A. Rogalski, «Infrared and Terahertz Detectors», 3-nashr, CRC Press (2019). Diapazonlar tipik, taxminiy.';

/** Varshni parametrlari (III–V): Vurgaftman, Meyer, Ram-Mohan, J. Appl. Phys. 89, 5815 (2001). */
export const VARSHNI_IR: Array<{ m: string; eg0: number; alpha: number; beta: number }> = [
  { m: 'InSb', eg0: 0.235, alpha: 3.2e-4, beta: 170 },
  { m: 'InAs', eg0: 0.417, alpha: 2.76e-4, beta: 93 },
  { m: 'GaSb', eg0: 0.812, alpha: 4.17e-4, beta: 140 },
];
