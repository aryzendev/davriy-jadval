/** Qattiq jismlar fizikasining nazariy mavzulari: matnlar interfeys kodidan alohida. */

export type SceneId = 'crystal' | 'miller' | 'bz' | 'fermi' | 'ewald' | 'chain' | 'bloch' | 'drude' | 'spin-order' | 'spin-soc' | 'meissner' | 'surf-fd' | 'surf-be' | 'surf-tb' | 'surf-nfe' | 'surf-mass';
export type ChartId = 'packing' | 'recip2d' | 'folding' | 'dhkl' | 'xrd' | 'phonon' | 'kp' | 'dos' | 'fd' | 'be' | 'drude' | 'sommerfeld' | 'nfe' | 'tb' | 'bloch' | 'mass' | 'sc' | 'magnet' | 'soc';

export interface Topic {
  id: string;
  title: string;
  definition: string;
  formulas: Array<{ tex: string; note: string }>;
  meaning: string[];
  example: string;
  semi: string;
  scene: SceneId;
  chart: ChartId;
  link?: { to: string; label: string };
}

export const TOPICS: Topic[] = [
  {
    id: 'panjara',
    title: 'Kristall panjaralar',
    definition:
      'Kristall — atomlar (yoki atomlar guruhi — bazis) fazoda davriy takrorlanadigan qattiq jism. Kristall panjara = Bravais panjarasi + bazis. Bravais panjarasi barcha nuqtalari bir xil muhitga ega bo‘lgan cheksiz nuqtalar to‘plamidir; uch o‘lchamda 14 ta Bravais panjarasi va 7 ta kristall tizimi mavjud.',
    formulas: [
      { tex: '\\mathbf R=n_1\\mathbf a_1+n_2\\mathbf a_2+n_3\\mathbf a_3,\\quad n_i\\in\\mathbb Z', note: 'Bravais panjarasining ixtiyoriy tuguni; aᵢ — primitiv vektorlar.' },
      { tex: 'V_c=|\\mathbf a_1\\cdot(\\mathbf a_2\\times\\mathbf a_3)|', note: 'Primitiv yacheyka hajmi.' },
      { tex: '\\eta=\\frac{N\\cdot\\frac43\\pi r^3}{V}', note: 'Joylashish koeffitsiyenti: qattiq sharlar egallagan hajm ulushi.' },
    ],
    meaning: [
      'Translatsion simmetriya tufayli kristall xossalarini bitta elementar yacheyka orqali to‘liq tasvirlash mumkin.',
      'Koordinatsion son va joylashish zichligi bog‘lanish turiga bog‘liq: metallar zich (YMK, GZJ, HMK), kovalent kristallar esa ochiq (olmos, η ≈ 0,34) tuzilmalarni hosil qiladi.',
    ],
    example: 'Cu — YMK (η = 0,74, 12 qo‘shni); α-Fe — HMK (η = 0,68, 8 qo‘shni); Si — olmos tuzilishi (η = 0,34, 4 qo‘shni, sp³ gibridlanish).',
    semi: 'Si, Ge, GaAs kabi asosiy yarimo‘tkazgichlarning olmos va sfalerit tuzilmalari zona tuzilishi, anizotropiya, epitaksial o‘sish (panjara moslashuvi) va plastinalarning kesilish yo‘nalishlarini belgilaydi.',
    scene: 'crystal',
    chart: 'packing',
    link: { to: '/kristall', label: 'Kristall panjaralar 3D laboratoriyasi' },
  },
  {
    id: 'teskari',
    title: 'Teskari kristall panjara',
    definition:
      'Teskari panjara — to‘g‘ri panjara bilan Furye almashtirishi orqali bog‘langan, to‘lqin vektorlari fazosidagi panjara. Uning vektorlari G uchun barcha panjara tugunlarida e^{iG·R} = 1 bajariladi.',
    formulas: [
      { tex: '\\mathbf b_1=2\\pi\\frac{\\mathbf a_2\\times\\mathbf a_3}{\\mathbf a_1\\cdot(\\mathbf a_2\\times\\mathbf a_3)},\\ \\ldots\\qquad \\mathbf a_i\\cdot\\mathbf b_j=2\\pi\\delta_{ij}', note: 'Teskari panjara vektorlari.' },
      { tex: '\\mathbf G=h\\mathbf b_1+k\\mathbf b_2+l\\mathbf b_3,\\qquad |\\mathbf G_{hkl}|=\\frac{2\\pi}{d_{hkl}}', note: 'Har bir G vektori (hkl) tekisliklar oilasiga perpendikulyar.' },
    ],
    meaning: [
      'Davriy funksiya (zichlik, potensial) faqat G vektorlari bo‘yicha Furye komponentalariga ega: V(r) = Σ V_G e^{iG·r}.',
      'YMK panjaraning teskarisi — HMK, HMK niki — YMK; oddiy kubikniki — yana oddiy kubik (davri 2π/a).',
    ],
    example: 'Grafit kabi qatlamli kristallarda qatlamlar orasidagi katta c davri teskari fazoda kichik 2π/c davrga aylanadi.',
    semi: 'Elektron va fonon holatlari, difraksiya, sirt rekonstruksiyasi (LEED, RHEED) va zona tuzilishi teskari fazoda tasvirlanadi — yarimo‘tkazgichlar fizikasining asosiy tili.',
    scene: 'bz',
    chart: 'recip2d',
  },
  {
    id: 'brillyuen',
    title: 'Brillyuen zonalari',
    definition:
      'Birinchi Brillyuen zonasi — teskari panjaraning Vigner–Zeyts yacheykasi: koordinata boshiga boshqa har qanday G tugunidan yaqinroq bo‘lgan k nuqtalar to‘plami. Uning chegaralari G vektorlarini teng ikkiga bo‘luvchi tekisliklardan iborat.',
    formulas: [
      { tex: '\\mathbf k\\cdot\\hat{\\mathbf G}=\\tfrac12|\\mathbf G|', note: 'Zona chegarasi — Bregg aks etish sharti bajariladigan tekislik.' },
      { tex: 'E_n(\\mathbf k+\\mathbf G)=E_n(\\mathbf k)', note: 'Barcha holatlarni birinchi zonaga «qisqartirish» mumkin (keltirilgan zona sxemasi).' },
    ],
    meaning: [
      'Zona chegarasida elektron to‘lqinlari Bregg aks etishiga uchraydi, turg‘un to‘lqinlar hosil bo‘ladi va energetik tirqishlar ochiladi.',
      'YMK panjaraning zonasi — kesik oktaedr (Γ, X, L, K, W, U nuqtalari), HMK niki — rombik dodekaedr (Γ, H, N, P).',
    ],
    example: 'Si da o‘tkazuvchanlik zonasi minimumi Γ–X yo‘nalishida X ga yaqin, Ge da — L nuqtada; GaAs da esa Γ nuqtada (to‘g‘ri tirqish).',
    semi: 'Tirqishning to‘g‘ri yoki bilvosita ekanligi (optoelektronika uchun hal qiluvchi) zona minimumi va maksimumining Brillyuen zonasidagi o‘rni bilan aniqlanadi.',
    scene: 'fermi',
    chart: 'folding',
  },
  {
    id: 'miller',
    title: 'Miller indekslari',
    definition:
      'Miller indekslari (hkl) — kristallografik tekisliklar oilasini belgilovchi butun sonlar: tekislikning o‘qlarni kesish nuqtalari (a, b, c birliklarida) teskari qiymatlarini eng kichik butun sonlarga keltirish orqali olinadi. [uvw] — yo‘nalishlar, {hkl} — ekvivalent tekisliklar oilasi.',
    formulas: [
      { tex: 'd_{hkl}=\\frac{a}{\\sqrt{h^2+k^2+l^2}}', note: 'Kubik panjarada tekisliklararo masofa.' },
      { tex: '\\frac1{d^2}=\\frac43\\frac{h^2+hk+k^2}{a^2}+\\frac{l^2}{c^2}', note: 'Geksagonal panjara uchun; to‘rt indeksli belgi (hkil), i = −(h + k).' },
    ],
    meaning: [
      'Kichik indeksli tekisliklar (100), (110), (111) eng zich joylashgan va eng katta d ga ega.',
      'Kubik kristallda [hkl] yo‘nalish (hkl) tekisligiga perpendikulyar.',
    ],
    example: 'Si da (111) tekisliklari eng zich joylashgan va eng oson yoriladi; anizotrop kimyoviy yemirilishda (KOH) (111) yuzalar eng sekin yemiriladi.',
    semi: 'Kremniy plastinalari (100) yoki (111) yo‘nalishida kesiladi: (100) da Si/SiO₂ chegarasidagi holatlar zichligi eng kichik, shuning uchun MOSFET texnologiyasi asosan (100) plastinalarda.',
    scene: 'miller',
    chart: 'dhkl',
    link: { to: '/kristall', label: 'Tekisliklarni kristall laboratoriyasida ko‘rish' },
  },
  {
    id: 'difraksiya',
    title: 'Rentgen nurlari difraksiyasi',
    definition:
      'Rentgen nurlarining (λ ~ 1 Å) kristalldagi elektronlarda kogerent sochilishi natijasida faqat ma’lum yo‘nalishlarda kuchli aks etishlar kuzatiladi. Shart Vulf–Bregg qonuni yoki unga ekvivalent Laue sharti bilan ifodalanadi.',
    formulas: [
      { tex: '2d_{hkl}\\sin\\theta=n\\lambda', note: 'Vulf–Bregg qonuni.' },
      { tex: '\\mathbf k\'-\\mathbf k=\\mathbf G\\quad(\\text{Laue sharti, Evald sferasi})', note: 'Sochilgan to‘lqin vektori teskari panjara vektoriga farq qiladi.' },
      { tex: 'I_{hkl}\\propto|F_{hkl}|^2,\\quad F_{hkl}=\\sum_j f_j\\,e^{2\\pi i(hx_j+ky_j+lz_j)}', note: 'Tuzilma omili; F = 0 bo‘lsa aks etish so‘nadi.' },
    ],
    meaning: [
      'Aks etishlar burchaklari panjara geometriyasini (a, b, c), intensivliklari esa yacheyka ichidagi atomlar joylashuvini beradi.',
      'So‘nish qoidalari: HMK da h + k + l juft, YMK da h, k, l bir xil juftlikda, olmosda qo‘shimcha ravishda h + k + l ≠ 4n + 2.',
    ],
    example: 'Cu Kα (λ = 1,5406 Å) da Si kukuni uchun birinchi chiziqlar: (111) 28,4°, (220) 47,3°, (311) 56,1°; (200) chiziq olmos tuzilmasida so‘nadi.',
    semi: 'Yuqori aniqlikdagi XRD epitaksial qatlamlar tarkibi (masalan, SiGe, AlGaAs), deformatsiya, qalinlik va kristall sifatini (tebranish egri chizig‘i kengligi) nazorat qiladi.',
    scene: 'ewald',
    chart: 'xrd',
  },
  {
    id: 'fonon',
    title: 'Fononlar',
    definition:
      'Fonon — kristall panjara tebranishlarining kvanti (kvazizarracha). N atomli primitiv yacheykada 3 ta akustik va 3N − 3 ta optik tarmoq mavjud; har bir normal moda energiyasi ħω(q) bo‘lgan garmonik ossillyatordir.',
    formulas: [
      { tex: '\\omega^2_{\\pm}=C\\Big(\\tfrac1{M_1}+\\tfrac1{M_2}\\Big)\\pm C\\sqrt{\\Big(\\tfrac1{M_1}+\\tfrac1{M_2}\\Big)^2-\\frac{4\\sin^2(qa/2)}{M_1M_2}}', note: 'Ikki atomli zanjir: akustik (−) va optik (+) tarmoqlar.' },
      { tex: 'C_V=9Nk_B\\Big(\\frac T{\\theta_D}\\Big)^3\\int_0^{\\theta_D/T}\\frac{x^4e^x}{(e^x-1)^2}dx', note: 'Debay modeli; past haroratda C ∝ T³.' },
    ],
    meaning: [
      'Akustik modada qo‘shni atomlar bir fazada, optik modada qarama-qarshi fazada tebranadi; ion kristallarda optik moda yorug‘lik bilan o‘zaro ta’sirlashadi.',
      'Fononlar issiqlik sig‘imi, issiqlik o‘tkazuvchanligi, elektronlarning sochilishi va bilvosita optik o‘tishlarni belgilaydi.',
    ],
    example: 'Debay harorati: Si 645 K, Ge 374 K, olmos 2230 K, Cu 343 K, Pb 105 K (Kittel). Olmosning juda yuqori θ_D si rekord issiqlik o‘tkazuvchanlik bilan bog‘liq.',
    semi: 'Fonon sochilishi xona haroratidagi harakatchanlikni cheklaydi; Si dagi bilvosita yutilish fonon ishtirokini talab qiladi; issiqlik chiqarish (GaN, SiC quvvat asboblari) fonon transportiga bog‘liq.',
    scene: 'chain',
    chart: 'phonon',
  },
  {
    id: 'zonalar',
    title: 'Elektron zonalar nazariyasi',
    definition:
      'Davriy potensialdagi elektron energiyasi ruxsat etilgan zonalarga va ular orasidagi taqiqlangan sohalarga (tirqishlarga) bo‘linadi. Zonalarning elektronlar bilan to‘lish darajasi moddaning metall, yarimo‘tkazgich yoki dielektrik ekanligini belgilaydi.',
    formulas: [
      { tex: '\\Big[-\\frac{\\hbar^2}{2m}\\nabla^2+V(\\mathbf r)\\Big]\\psi_{n\\mathbf k}=E_n(\\mathbf k)\\psi_{n\\mathbf k},\\quad V(\\mathbf r+\\mathbf R)=V(\\mathbf r)', note: 'Davriy potensial uchun Shryodinger tenglamasi.' },
      { tex: '\\cos ka=\\cos\\alpha a+P\\frac{\\sin\\alpha a}{\\alpha a},\\quad \\alpha=\\frac{\\sqrt{2mE}}{\\hbar}', note: 'Kronig–Penni modeli (delta-to‘siqlar zanjiri): |o‘ng tomon| > 1 bo‘lgan energiyalar taqiqlangan.' },
    ],
    meaning: [
      'Har bir zona har bir primitiv yacheykaga 2 ta (spin bilan) elektron sig‘diradi. To‘liq to‘lgan zona tok o‘tkazmaydi.',
      'Metallarda oxirgi zona qisman to‘lgan; yarimo‘tkazgich va dielektriklarda valent zona to‘la, tirqish Eg mos ravishda kichik (≲ 3–4 eV) yoki katta.',
    ],
    example: 'Kronig–Penni modelida P → 0 da erkin elektron paraboliga, P → ∞ da alohida atomlarning diskret sathlariga o‘tiladi.',
    semi: 'Butun yarimo‘tkazgich texnologiyasi — legirlash, p–n o‘tishlar, geteroo‘tishlar, lazerlar — zonalar nazariyasiga asoslanadi.',
    scene: 'surf-tb',
    chart: 'kp',
  },
  {
    id: 'dos',
    title: 'Holatlar zichligi',
    definition:
      'Holatlar zichligi g(E) — birlik hajmdagi, birlik energiya oralig‘iga to‘g‘ri keladigan kvant holatlar soni. U o‘lchamlilikka va dispersiya qonuniga bog‘liq; zonaning ekstremum va egar nuqtalarida van Xov xususiyatlari paydo bo‘ladi.',
    formulas: [
      { tex: 'g(E)=\\frac{2}{(2\\pi)^d}\\int\\delta\\big(E-E(\\mathbf k)\\big)\\,d^d k', note: 'Umumiy ta’rif (2 — spin).' },
      { tex: 'g_{3D}=\\frac{1}{2\\pi^2}\\Big(\\frac{2m}{\\hbar^2}\\Big)^{3/2}\\sqrt E,\\quad g_{2D}=\\frac{m}{\\pi\\hbar^2},\\quad g_{1D}\\propto\\frac1{\\sqrt E}', note: 'Parabolik zona uchun.' },
    ],
    meaning: [
      'k-fazoda har bir holat (2π)^d/V hajmni egallaydi; E dan E + dE gacha bo‘lgan qatlamdagi holatlar soni g(E) ni beradi.',
      'Tashuvchilar konsentratsiyasi n = ∫ g(E) f(E) dE ko‘rinishida holatlar zichligi va taqsimot funksiyasi ko‘paytmasidan hisoblanadi.',
    ],
    example: 'Kvant o‘rasida (2D) g(E) zinapoyasimon, kvant simida (1D) 1/√E cho‘qqilarga ega, kvant nuqtasida (0D) — delta-funksiyalar.',
    semi: 'Kvant o‘ralari lazerlarining past bo‘sag‘aviy toki, Nc va Nv samarali zichliklari, optik yutilish spektri shakli holatlar zichligi bilan aniqlanadi.',
    scene: 'fermi',
    chart: 'dos',
  },
  {
    id: 'fermi-dirak',
    title: 'Fermi–Dirak taqsimoti',
    definition:
      'Fermi–Dirak taqsimoti — Pauli prinsipiga bo‘ysunuvchi, yarim butun spinli zarralar (fermionlar: elektronlar, kovaklar) uchun issiqlik muvozanatida energiyasi E bo‘lgan holatning to‘lish ehtimolligi.',
    formulas: [
      { tex: 'f(E)=\\frac{1}{e^{(E-\\mu)/k_BT}+1}', note: 'μ — kimyoviy potensial (yarimo‘tkazgichlarda Fermi sathi E_F).' },
      { tex: 'f(E)\\approx e^{-(E-\\mu)/k_BT},\\quad E-\\mu\\gg k_BT', note: 'Boltsman yaqinlashuvi (aynimagan yarimo‘tkazgichlar).' },
    ],
    meaning: [
      'T = 0 da f — pog‘ona funksiya: E_F dan pastdagi barcha holatlar to‘la, yuqoridagilar bo‘sh. T > 0 da pog‘ona taxminan 4k_BT kenglikda yoyiladi.',
      'E = μ da f = ½ har qanday haroratda. Xona haroratida k_BT ≈ 25,9 meV.',
    ],
    example: 'Mis uchun E_F ≈ 7 eV ≫ k_BT, shuning uchun faqat E_F atrofidagi elektronlarning kichik ulushi issiqlik jarayonlarida qatnashadi.',
    semi: 'n va p konsentratsiyalari, p–n o‘tishdagi kvazi-Fermi sathlari, aynigan legirlangan qatlamlar (masalan, HEMT kanali) Fermi–Dirak statistikasi bilan tavsiflanadi.',
    scene: 'surf-fd',
    chart: 'fd',
    link: { to: '/yarimotkazgich?tab=zonalar', label: 'Yarimo‘tkazgichdagi Fermi sathi kalkulyatori' },
  },
  {
    id: 'boze-eynshteyn',
    title: 'Boze–Eynshteyn taqsimoti',
    definition:
      'Boze–Eynshteyn taqsimoti — butun spinli zarralar (bozonlar: fotonlar, fononlar, magnonlar) uchun energiyasi E bo‘lgan holatdagi o‘rtacha zarralar soni. Bir holatda istalgancha bozon bo‘lishi mumkin.',
    formulas: [
      { tex: 'n(E)=\\frac{1}{e^{(E-\\mu)/k_BT}-1}', note: 'Fotonlar va fononlar uchun μ = 0 (Plank taqsimoti).' },
      { tex: '\\langle E\\rangle=\\hbar\\omega\\Big(n+\\frac12\\Big)', note: 'Kvant ossillyatorining o‘rtacha energiyasi.' },
    ],
    meaning: [
      'Kichik energiyalarda (E ≪ k_BT) n ≈ k_BT/E ≫ 1 — klassik ekvipartitsiya; katta energiyalarda Boltsman ko‘rinishiga o‘tadi.',
      'Fermi–Dirak (+1) va Boze–Eynshteyn (−1) taqsimotlari yuqori energiyalarda Maksvell–Boltsman taqsimotiga yaqinlashadi.',
    ],
    example: 'Si da 300 K da optik fonon (ħω ≈ 63 meV) uchun n ≈ 0,1; 600 K da n ≈ 0,4 — shuning uchun harorat ortishi bilan fonon sochilishi kuchayadi.',
    semi: 'Fononlar soni harakatchanlikning μ ∝ T^(−3/2) ga yaqin pasayishini, bilvosita yutilishdagi fonon yutish/chiqarish komponentlari nisbatini va issiqlik nurlanishini belgilaydi.',
    scene: 'surf-be',
    chart: 'be',
  },
  {
    id: 'drude',
    title: 'Drude modeli',
    definition:
      'Drude modeli (1900) — metalldagi o‘tkazuvchanlik elektronlarini klassik gaz deb qaraydigan model: elektronlar maydonda tezlanadi va o‘rtacha τ vaqtda bir marta to‘qnashib, yo‘nalishini «unutadi».',
    formulas: [
      { tex: 'm\\frac{d\\mathbf v}{dt}=-e\\mathbf E-\\frac{m\\mathbf v}{\\tau}\\ \\Rightarrow\\ \\sigma_0=\\frac{ne^2\\tau}{m},\\quad \\mu=\\frac{e\\tau}{m}', note: 'Statik o‘tkazuvchanlik va harakatchanlik.' },
      { tex: '\\sigma(\\omega)=\\frac{\\sigma_0}{1-i\\omega\\tau},\\qquad \\omega_p^2=\\frac{ne^2}{\\varepsilon_0 m}', note: 'O‘zgaruvchan tokdagi o‘tkazuvchanlik va plazma chastotasi.' },
    ],
    meaning: [
      'Model Om qonunini, Xoll effektini (R_H = −1/ne) va metallarning optik aks ettirishini (ω < ω_p) sifat jihatdan to‘g‘ri tushuntiradi.',
      'Biroq issiqlik sig‘imi va erkin yugurish yo‘li uzunligini noto‘g‘ri baholaydi — buni kvant (Zommerfeld) modeli tuzatadi.',
    ],
    example: 'Cu: ρ ≈ 1,7 μΩ·sm (295 K), n ≈ 8,5·10²² sm⁻³ ⇒ τ ≈ 2,5·10⁻¹⁴ s.',
    semi: 'Yarimo‘tkazgichlarda m o‘rniga samarali massa m* qo‘yiladi: μ = eτ/m*. Erkin tashuvchilar yutilishi va Xoll o‘lchovlari orqali n va μ ni aniqlash Drude formulalariga asoslanadi.',
    scene: 'drude',
    chart: 'drude',
  },
  {
    id: 'zommerfeld',
    title: 'Zommerfeld modeli',
    definition:
      'Zommerfeld modeli — erkin elektron gazini kvant mexanikasi va Fermi–Dirak statistikasi asosida tavsiflaydi. T = 0 da elektronlar k-fazoda radiusi k_F bo‘lgan Fermi sferasini to‘ldiradi.',
    formulas: [
      { tex: 'k_F=(3\\pi^2n)^{1/3},\\quad E_F=\\frac{\\hbar^2k_F^2}{2m},\\quad v_F=\\frac{\\hbar k_F}{m},\\quad T_F=\\frac{E_F}{k_B}', note: 'Fermi to‘lqin vektori, energiyasi, tezligi va harorati.' },
      { tex: 'C_{el}=\\frac{\\pi^2}{2}Nk_B\\frac{T}{T_F}=\\gamma T', note: 'Elektron issiqlik sig‘imi klassik qiymatdan T/T_F marta kichik.' },
    ],
    meaning: [
      'Faqat Fermi sirti yaqinidagi (~k_BT qatlam) elektronlar qo‘zg‘alishi mumkin — shu sababli elektron issiqlik sig‘imi kichik.',
      'Fermi tezligi ~10⁶ m/s — Drude modelidagi issiqlik tezligidan ancha katta; erkin yugurish yo‘li yuzlab Å ga yetadi.',
    ],
    example: 'Na: n = 2,65·10²² sm⁻³, E_F = 3,24 eV; Cu: 8,47·10²² sm⁻³, 7,00 eV; Al: 18,1·10²² sm⁻³, 11,7 eV (Ashcroft, Mermin).',
    semi: 'Metall–yarimo‘tkazgich kontaktlari (Shottki to‘sig‘i), aynigan yarimo‘tkazgichlar va 2D elektron gazidagi tashuvchilar Fermi sirti tushunchasi bilan tavsiflanadi.',
    scene: 'fermi',
    chart: 'sommerfeld',
  },
  {
    id: 'erkin-elektron',
    title: 'Erkin elektronga yaqinlashgan model',
    definition:
      'Deyarli erkin elektron modeli — kristall potensiali kuchsiz deb qaraladi va unga g‘alayonlar nazariyasi qo‘llanadi. Zona chegarasidan uzoqda elektron erkinga o‘xshaydi, chegarada esa k va k − G holatlar aralashib, tirqish ochiladi.',
    formulas: [
      { tex: '\\Big(\\frac{\\hbar^2(\\mathbf k-\\mathbf G)^2}{2m}-E\\Big)C_{\\mathbf k-\\mathbf G}+\\sum_{\\mathbf G\'}U_{\\mathbf G\'-\\mathbf G}C_{\\mathbf k-\\mathbf G\'}=0', note: 'Markaziy tenglama (yassi to‘lqinlar bazisida).' },
      { tex: 'E_{\\pm}=\\frac{\\hbar^2}{2m}\\Big(\\frac G2\\Big)^2\\pm|U_G|,\\qquad E_g=2|U_G|', note: 'Zona chegarasida ikki to‘lqinli yaqinlashuv.' },
    ],
    meaning: [
      'Tirqish kengligi potensialning mos Furye komponentasi bilan aniqlanadi: kuchsiz potensial — kichik tirqish.',
      'Chegarada ψ± ∝ cos(Gx/2) va sin(Gx/2) turg‘un to‘lqinlar: biri elektron zichligini ionlar ustida, ikkinchisi ular orasida to‘playdi — energiyalari farqi tirqishni beradi.',
    ],
    example: 'Al, Na kabi oddiy metallarning zona tuzilishi deyarli erkin elektron parabolasiga juda yaqin, tirqishlar faqat zona chegaralari yaqinida.',
    semi: 'Psevdopotensial usuli — Si, Ge, GaAs zona tuzilishini hisoblashning klassik yondashuvi — aynan deyarli erkin elektron g‘oyasini kengaytiradi.',
    scene: 'surf-nfe',
    chart: 'nfe',
  },
  {
    id: 'kuchli-boglanish',
    title: 'Kuchli bog‘lanish modeli',
    definition:
      'Kuchli bog‘lanish (LCAO) modeli — kristall to‘lqin funksiyasini atom orbitallarining Blox yig‘indisi sifatida quradi. Atomlar orasidagi kichik «sakrash» integrallari t sathlarni kengligi ~ 2zt bo‘lgan zonalarga yoyadi (z — qo‘shnilar soni).',
    formulas: [
      { tex: '\\psi_{\\mathbf k}=\\frac1{\\sqrt N}\\sum_{\\mathbf R}e^{i\\mathbf k\\cdot\\mathbf R}\\,\\phi(\\mathbf r-\\mathbf R)', note: 'Blox yig‘indisi.' },
      { tex: 'E(\\mathbf k)=\\varepsilon_0-2t\\,(\\cos k_xa+\\cos k_ya)-4t\'\\cos k_xa\\cos k_ya', note: 'Kvadrat panjara (eng yaqin t va keyingi t′ qo‘shnilar).' },
    ],
    meaning: [
      'Zona kengligi orbitallar qoplanishiga mutanosib: kuchli qoplanish — keng zona, kichik samarali massa.',
      'd va f elektronlar zonalari tor (o‘tish metallari, nodir yer elementlari), s–p zonalari keng.',
    ],
    example: 'Grafenda π-elektronlar uchun eng yaqin qo‘shni modeli (t ≈ 2,8 eV) K nuqtalarda chiziqli Dirak konuslarini beradi.',
    semi: 'sp³ kuchli bog‘lanish modellari (Slater–Koster) Si va III–V birikmalar zona tuzilishi, nanostrukturalar va nuqson sathlarini hisoblashda keng qo‘llanadi.',
    scene: 'surf-tb',
    chart: 'tb',
  },
  {
    id: 'blox',
    title: 'Blox teoremasi',
    definition:
      'Blox teoremasi: davriy potensialdagi bir elektronli Hamiltonianning xos funksiyalari yassi to‘lqin va panjara davriga ega funksiya ko‘paytmasi ko‘rinishida tanlanishi mumkin.',
    formulas: [
      { tex: '\\psi_{n\\mathbf k}(\\mathbf r)=e^{i\\mathbf k\\cdot\\mathbf r}u_{n\\mathbf k}(\\mathbf r),\\quad u_{n\\mathbf k}(\\mathbf r+\\mathbf R)=u_{n\\mathbf k}(\\mathbf r)', note: 'Blox funksiyasi.' },
      { tex: '\\psi_{n\\mathbf k}(\\mathbf r+\\mathbf R)=e^{i\\mathbf k\\cdot\\mathbf R}\\psi_{n\\mathbf k}(\\mathbf r)', note: 'Ekvivalent shakl: translatsiyada faqat faza o‘zgaradi.' },
    ],
    meaning: [
      'ħk — kvaziimpuls: u faqat teskari panjara vektorigacha aniqlik bilan saqlanadi. |ψ|² har bir yacheykada bir xil — elektron butun kristall bo‘ylab tarqalgan.',
      'Teorema translatsion simmetriyaning bevosita natijasi bo‘lib, zonalar va Brillyuen zonasi tushunchalarini asoslaydi.',
    ],
    example: 'Ideal kristallda elektron statik ionlarda sochilmaydi; qarshilikni faqat davriylikning buzilishi — fononlar, aralashmalar, nuqsonlar — yuzaga keltiradi.',
    semi: 'Aralashmalar va fononlarda sochilish orqali harakatchanlik nazariyasi, geteroo‘tishlarda zona chetlari, o‘ta panjaralardagi minizonalar Blox teoremasiga asoslanadi.',
    scene: 'bloch',
    chart: 'bloch',
  },
  {
    id: 'samarali-massa',
    title: 'Samarali massa yaqinlashuvi',
    definition:
      'Samarali massa — zona ekstremumi yaqinida dispersiyani parabola bilan almashtirish orqali kiritiladigan kattalik. Kristall ichidagi elektron tashqi kuchga xuddi massasi m* bo‘lgan erkin zarradek javob beradi.',
    formulas: [
      { tex: '\\Big(\\frac1{m^*}\\Big)_{ij}=\\frac1{\\hbar^2}\\frac{\\partial^2E}{\\partial k_i\\partial k_j}', note: 'Teskari samarali massa tenzori.' },
      { tex: 'E(\\mathbf k)\\approx E_c+\\frac{\\hbar^2k^2}{2m^*},\\qquad m^*_{TB}=\\frac{\\hbar^2}{2ta^2}', note: 'Parabolik yaqinlashuv; kuchli bog‘lanish zonasi tubidagi massa.' },
    ],
    meaning: [
      'Zona egriligi qancha katta bo‘lsa, m* shuncha kichik. Zona tepasida m* manfiy — bu kovak tushunchasiga olib keladi.',
      'Anizotrop vodiylarda bo‘ylama va ko‘ndalang massalar farq qiladi (Si: m_l = 0,98 m₀, m_t = 0,19 m₀).',
    ],
    example: 'GaAs da m*ₑ = 0,063 m₀ — shuning uchun elektron harakatchanligi Si dagidan ~6 marta katta.',
    semi: 'Harakatchanlik (μ = eτ/m*), sayoz aralashmalar ionlanish energiyasi (vodorodsimon model), kvant o‘ralaridagi sathlar va holatlar zichligi samarali massa orqali hisoblanadi.',
    scene: 'surf-mass',
    chart: 'mass',
  },
  {
    id: 'otaotkazuvchanlik',
    title: 'O‘ta o‘tkazuvchanlik asoslari',
    definition:
      'O‘ta o‘tkazuvchanlik — kritik harorat Tc dan past haroratda elektr qarshiligining to‘liq yo‘qolishi va magnit maydonning hajmdan itarib chiqarilishi (Meysner effekti). BCS nazariyasiga ko‘ra elektronlar fononlar vositasida Kuper juftlariga birlashadi.',
    formulas: [
      { tex: '2\\Delta(0)=3{,}53\\,k_BT_c', note: 'BCS: energetik tirqish va kritik harorat bog‘lanishi (kuchsiz bog‘lanish chegarasi).' },
      { tex: 'H_c(T)\\approx H_c(0)\\Big[1-\\Big(\\frac T{T_c}\\Big)^2\\Big],\\qquad \\nabla^2\\mathbf B=\\frac{\\mathbf B}{\\lambda_L^2}', note: 'Kritik maydon (empirik) va London tenglamasi: maydon λ_L chuqurlikda so‘nadi.' },
    ],
    meaning: [
      'Kuper jufti — qarama-qarshi impuls va spinli ikki elektronning bog‘langan holati; juftlar kondensati yagona makroskopik to‘lqin funksiyasi bilan tavsiflanadi.',
      'I tur o‘ta o‘tkazgichlar maydonni to‘liq itaradi; II tur o‘ta o‘tkazgichlarda Hc1 < H < Hc2 da magnit oqimi kvantlangan uyurmalar ko‘rinishida kiradi.',
    ],
    example: 'Tc: Al 1,18 K; Sn 3,72 K; Hg 4,15 K; Pb 7,19 K; Nb 9,25 K; MgB₂ 39 K; YBa₂Cu₃O₇ ≈ 92 K (azot qaynash haroratidan yuqori).',
    semi: 'Nb va Al asosidagi Jozefson o‘tishlari kvant kompyuterlari kubitlari va SQUID magnitometrlarining asosi; ularni yarimo‘tkazgich texnologiyasi uskunalarida (litografiya, yupqa pardalar) tayyorlanadi.',
    scene: 'meissner',
    chart: 'sc',
  },
  {
    id: 'magnetizm',
    title: 'Magnit hodisalar',
    definition:
      'Moddalarning magnit xossalari atomlarning spin va orbital momentlari hamda ular orasidagi almashinuv o‘zaro ta’siri bilan aniqlanadi. Asosiy turlari: diamagnetizm, paramagnetizm, ferromagnetizm, antiferromagnetizm va ferrimagnetizm.',
    formulas: [
      { tex: 'M=Ng\\mu_BJ\\,B_J\\Big(\\frac{g\\mu_BJB}{k_BT}\\Big)', note: 'Paramagnit magnitlanish; B_J — Brillyuen funksiyasi.' },
      { tex: '\\chi=\\frac{C}{T-\\theta},\\qquad H=-\\sum_{i<j}J_{ij}\\,\\mathbf S_i\\cdot\\mathbf S_j', note: 'Kyuri–Veys qonuni (θ > 0 — ferro, θ < 0 — antiferro) va Geyzenberg almashinuv modeli.' },
    ],
    meaning: [
      'Almashinuv o‘zaro ta’siri Kulon itarilishi va Pauli prinsipining birgalikdagi kvant effekti; J > 0 da spinlar parallel, J < 0 da antiparallel tartiblanadi.',
      'Kyuri (yoki Neel) haroratidan yuqorida issiqlik harakati tartibni buzadi va modda paramagnitga aylanadi.',
    ],
    example: 'Kyuri harorati: Fe 1043 K, Co 1388 K, Ni 627 K, Gd 293 K; MnO — antiferromagnit, T_N ≈ 116 K.',
    semi: 'Spintronika (GMR va TMR o‘qish kallaklari, MRAM), suyultirilgan magnit yarimo‘tkazgichlar (Ga,Mn)As va Mn bilan legirlangan Si magnit va yarimo‘tkazgich xossalarini birlashtirishga qaratilgan.',
    scene: 'spin-order',
    chart: 'magnet',
  },
  {
    id: 'spin-orbital',
    title: 'Spin-orbital o‘zaro ta’sir',
    definition:
      'Spin-orbital o‘zaro ta’sir — elektron spini magnit momentining elektronning yadro atrofidagi orbital harakati bilan bog‘liq magnit maydon bilan o‘zaro ta’siri. Relyativistik effekt bo‘lib, og‘ir atomlarda (∝ Z⁴) kuchli.',
    formulas: [
      { tex: 'H_{SO}=\\lambda\\,\\mathbf L\\cdot\\mathbf S,\\qquad \\mathbf L\\cdot\\mathbf S=\\tfrac12\\big[j(j+1)-l(l+1)-s(s+1)\\big]\\hbar^2', note: 'Spin-orbital Hamiltonian; j = l ± ½.' },
      { tex: 'H_R=\\alpha_R\\,(\\boldsymbol\\sigma\\times\\mathbf k)\\cdot\\hat{\\mathbf z}', note: 'Rashba ta’siri: inversiya simmetriyasi buzilgan 2D tizimlarda spin bo‘yicha ajralish.' },
    ],
    meaning: [
      'p sathi j = 3/2 (to‘rt karrali) va j = 1/2 (ikki karrali) sathlarga ajraladi; ular orasidagi farq Δ_so ajralish energiyasidir.',
      'L va S alohida saqlanmaydi, faqat to‘liq moment J = L + S saqlanadi — L va S vektorlari J atrofida pretsessiyalanadi.',
    ],
    example: 'Valent zonaning spin-orbital ajralishi Δ_so: Si 0,044 eV; Ge 0,29 eV; GaAs 0,34 eV; InP 0,11 eV; CdTe ≈ 0,9 eV (Madelung).',
    semi: 'Og‘ir va yengil kovaklar hamda ajralgan zona, kovaklar harakatchanligi, optik tanlash qoidalari, spin relaksatsiyasi, Rashba spin-tranzistorlari va topologik izolyatorlar spin-orbital o‘zaro ta’sirga bog‘liq.',
    scene: 'spin-soc',
    chart: 'soc',
  },
];
