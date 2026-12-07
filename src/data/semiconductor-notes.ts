/**
 * Elementlarning yarimo‘tkazgichlar fizikasi va texnologiyasidagi ahamiyati.
 * Faqat adabiyotda keng yoritilgan, tasdiqlangan qo‘llanishlar keltirilgan.
 */
export const SEMICONDUCTOR_NOTES: Record<string, string> = {
  H: 'Kremniy va amorf kremniy (a-Si:H) sirtidagi uzilgan bog‘larni passivatsiyalashda qo‘llaniladi; GaN da Mg aralashmasini passivlaydi.',
  Li: 'Germaniy va kremniyda donor; Li bilan dreyflangan Si(Li), Ge(Li) yadro nurlanishi detektorlarida ishlatilgan.',
  Be: 'GaAs va boshqa AIIIBV birikmalarida akseptor aralashma (p-tur legirlash).',
  B: 'Kremniy uchun asosiy akseptor aralashma (p-tur legirlash, B_Si). Kub BN — keng tirqishli yarimo‘tkazgich.',
  C: 'Olmos — o‘ta keng tirqishli yarimo‘tkazgich (Eg ≈ 5,47 eV); SiC tarkibiy qismi; grafen va uglerod nanonaychalari.',
  N: 'GaN, AlN, InN nitrid yarimo‘tkazgichlarining tarkibiy qismi; SiC da donor; Si₃N₄ dielektrik qatlam.',
  O: 'SiO₂ — MDY (MOS) tranzistorlarning asosiy dielektrigi; ZnO, Ga₂O₃ oksid yarimo‘tkazgichlari; Si da kislorod kompleks nuqsonlari.',
  F: 'Plazmali yemirishda (CF₄, SF₆) va SiO₂ dielektrigini past-k ga aylantirishda qo‘llaniladi.',
  Mg: 'GaN uchun asosiy akseptor aralashma (p-GaN, ko‘k yorug‘lik diodlari).',
  Al: 'AlGaAs, AlGaN qattiq eritmalari; Si da akseptor; metall kontaktlar va Al₂O₃ dielektrigi.',
  Si: 'Zamonaviy mikroelektronikaning asosiy materiali: bilvosita tirqishli yarimo‘tkazgich, Eg = 1,12 eV (300 K). GaAs da amfoter aralashma.',
  P: 'Kremniy uchun asosiy donor aralashma (n-tur legirlash, P_Si); InP va GaP birikmalari tarkibida.',
  S: 'MoS₂, CdS, ZnS, PbS yarimo‘tkazgichlari tarkibida; GaAs sirtini passivatsiyalashda qo‘llaniladi.',
  Cl: 'Kremniyni epitaksial o‘stirishda (SiHCl₃, SiCl₄) va plazmali yemirishda ishlatiladi; CdTe da donor.',
  Ar: 'Magnetronli changlatish va plazmali jarayonlarda inert ishchi gaz sifatida qo‘llaniladi.',
  Ti: 'TiN — diffuziya to‘sig‘i va metall eshik; TiO₂ — keng tirqishli oksid yarimo‘tkazgich (fotokataliz).',
  Mn: 'Suyultirilgan magnit yarimo‘tkazgichlar (Ga,Mn)As, (Si,Mn) va spintronika tadqiqotlarida asosiy magnit aralashma.',
  Fe: 'InP ni yarimizolyatsiyalovchi holatga keltirishda chuqur akseptor; Si da zararli chuqur nuqson (rekombinatsiya markazi).',
  Co: 'CoSi₂ silitsid kontaktlari; magnit yupqa pardalar va spin klapanlar.',
  Ni: 'NiSi silitsidi — zamonaviy tranzistorlarda kontakt materiali.',
  Cu: 'Integral sxemalarda ulanish o‘tkazgichlari; Cu(In,Ga)Se₂ (CIGS) quyosh elementlari; Si da tez diffuziyalanuvchi zararli aralashma.',
  Zn: 'ZnO, ZnSe, ZnS keng tirqishli birikmalari; GaAs va InP da akseptor.',
  Ga: 'GaAs, GaN, GaP, Ga₂O₃ birikmalarining tarkibiy qismi; Si va Ge da akseptor.',
  Ge: 'Bilvosita tirqishli yarimo‘tkazgich (Eg = 0,66 eV, 300 K); SiGe geterotuzilmalari; yuqori sof Ge — gamma-spektrometriya detektorlari.',
  As: 'GaAs, InAs birikmalarining tarkibiy qismi; Si uchun donor aralashma (n-tur legirlash, sayoz ion implantatsiyasi).',
  Se: 'CIGS quyosh elementlari, ZnSe, CdSe kvant nuqtalari tarkibida; trigonal Se — fotoo‘tkazgich.',
  Sr: 'SrTiO₃ — oksid geterotuzilmalari va epitaksial o‘stirish uchun taglik.',
  Zr: 'ZrO₂ — yuqori dielektrik singdiruvchanlikli (high-k) dielektrik.',
  Mo: 'MoS₂, MoSe₂ — ikki o‘lchamli o‘tish metali dixalkogenid yarimo‘tkazgichlari; CIGS da orqa kontakt.',
  Ag: 'Quyosh elementlarining kontakt pastalari; plazmonik nanostrukturalar.',
  Cd: 'CdTe yupqa pardali quyosh elementlari, CdSe kvant nuqtalari, HgCdTe infraqizil detektorlari.',
  In: 'InP, InAs, InSb, InGaN, InGaAs birikmalari; In₂O₃:Sn (ITO) shaffof o‘tkazuvchi qoplama.',
  Sn: 'SnO₂ shaffof o‘tkazuvchi oksidlar; GeSn qotishmalari; α-Sn — nol tirqishli yarim metall.',
  Sb: 'InSb, GaSb (infraqizil optoelektronika); Si da donor aralashma.',
  Te: 'CdTe, HgCdTe, Bi₂Te₃ (termoelektrik) materiallari tarkibida.',
  I: 'Galogenid perovskitlar (masalan, CH₃NH₃PbI₃) tarkibida.',
  Cs: 'CsPbX₃ noorganik perovskit nanokristallari; fotokatodlarning sirt faollashtiruvchisi.',
  Br: 'Galogenid perovskitlarda tirqish kengligini sozlash uchun I o‘rniga qisman almashtiriladi.',
  Ba: 'BaTiO₃ — segnetoelektrik perovskit material.',
  La: 'LaAlO₃ taglik va LaAlO₃/SrTiO₃ interfeys elektron gazi tadqiqotlari.',
  Er: 'Er³⁺ ionlari ~1,54 μm da nurlanadi — optik tolali aloqa kuchaytirgichlari va Si:Er yorug‘lik manbalari.',
  Hf: 'HfO₂ — zamonaviy tranzistorlarda yuqori-k eshik dielektrigi.',
  Ta: 'TaN diffuziya to‘siqlari; Ta₂O₅ dielektriklari.',
  W: 'Volfram kontakt «tiqinlari» (W-plugs) va WSe₂ ikki o‘lchamli yarimo‘tkazgich.',
  Pt: 'Shottki kontaktlari, PtSi infraqizil detektorlari.',
  Au: 'Si da chuqur rekombinatsiya markazi (tezkor diodlar); ommik va Shottki kontaktlar, sim ulanishlari.',
  Hg: 'HgCdTe (KRT) — o‘rta va uzoq infraqizil fotodetektorlarning asosiy materiali.',
  Pb: 'PbS, PbSe, PbTe infraqizil fotodetektorlari; galogenid perovskitlar tarkibida.',
  Bi: 'Bi₂Te₃, Bi₂Se₃ — termoelektrik va topologik izolyator materiallar.',
  Gd: 'Gd aralashmali materiallar — suyultirilgan magnit yarimo‘tkazgichlar tadqiqotlari.',
};

/** Yarimo‘tkazgich materiallarida qo‘llaniladigan elementlar (maxsus ko‘rinish uchun). */
export const SEMICONDUCTOR_ROLE: Record<string, 'asos' | 'legirlovchi' | 'birikma' | 'texnologik'> = {
  Si: 'asos', Ge: 'asos', C: 'asos', Se: 'asos', Te: 'asos',
  B: 'legirlovchi', P: 'legirlovchi', As: 'legirlovchi', Sb: 'legirlovchi', Be: 'legirlovchi', Mg: 'legirlovchi',
  Li: 'legirlovchi', Mn: 'legirlovchi', Er: 'legirlovchi', Fe: 'legirlovchi', Au: 'legirlovchi',
  Ga: 'birikma', In: 'birikma', Al: 'birikma', N: 'birikma', Zn: 'birikma', Cd: 'birikma', Hg: 'birikma',
  S: 'birikma', O: 'birikma', Mo: 'birikma', Pb: 'birikma', Bi: 'birikma', Sn: 'birikma', I: 'birikma',
  Br: 'birikma', Cs: 'birikma', Cu: 'birikma', W: 'birikma', Ti: 'birikma', Sr: 'birikma', Ba: 'birikma',
  H: 'texnologik', F: 'texnologik', Cl: 'texnologik', Ar: 'texnologik', Hf: 'texnologik', Zr: 'texnologik',
  Ta: 'texnologik', Co: 'texnologik', Ni: 'texnologik', Pt: 'texnologik', Ag: 'texnologik', La: 'texnologik',
  Gd: 'texnologik',
};

/**
 * Oddiy moddalar (elementar qattiq jismlar) uchun taqiqlangan soha kengligi, eV.
 * Faqat yarimo‘tkazgich yoki dielektrik bo‘lgan allotroplar. Metallar uchun alohida belgilanadi.
 */
export const ELEMENT_BANDGAPS: Record<
  string,
  { eg: number; t: string; type: 'bilvosita' | 'to‘g‘ri' | 'nol'; approx?: boolean; allotrop: string; src: string }
> = {
  Si: { eg: 1.12, t: '300 K', type: 'bilvosita', allotrop: 'olmos tipidagi kubik', src: 'Sze & Ng, Physics of Semiconductor Devices, 3-nashr (2007)' },
  Ge: { eg: 0.66, t: '300 K', type: 'bilvosita', allotrop: 'olmos tipidagi kubik', src: 'Sze & Ng (2007)' },
  C: { eg: 5.47, t: '300 K', type: 'bilvosita', allotrop: 'olmos', src: 'Madelung, Semiconductors: Data Handbook (2004)' },
  Sn: { eg: 0, t: '300 K dan past', type: 'nol', allotrop: 'α-Sn (kulrang qalay)', src: 'Madelung (2004)' },
  Te: { eg: 0.33, t: '300 K', type: 'to‘g‘ri', allotrop: 'trigonal', src: 'Madelung (2004)' },
  Se: { eg: 1.8, t: '300 K', type: 'to‘g‘ri', approx: true, allotrop: 'trigonal', src: 'Madelung (2004); adabiyotda 1,7–2,0 eV oralig‘ida' },
  B: { eg: 1.5, t: '300 K', type: 'bilvosita', approx: true, allotrop: 'β-romboedrik', src: 'Madelung (2004); adabiyotda 1,5–1,6 eV' },
  P: { eg: 0.33, t: '300 K', type: 'to‘g‘ri', approx: true, allotrop: 'qora fosfor (hajmiy)', src: 'Li va boshq., Nature Nanotech. 9 (2014) 372' },
  S: { eg: 2.6, t: '300 K', type: 'bilvosita', approx: true, allotrop: 'α-S (ortorombik)', src: 'Madelung (2004); taxminiy' },
  I: { eg: 1.3, t: '300 K', type: 'bilvosita', approx: true, allotrop: 'ortorombik kristall', src: 'Madelung (2004); taxminiy' },
};

/** Yarim metallar (semimetallar) — kichik zonalar ustma-ustligi. */
export const SEMIMETALS = ['As', 'Sb', 'Bi'];
