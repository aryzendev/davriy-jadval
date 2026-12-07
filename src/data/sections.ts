export interface Section {
  path: string;
  label: string;
  short: string;
  /** Ishlab chiqish bosqichi raqami */
  stage: number;
  ready: boolean;
  description: string;
  planned?: string[];
}

export const SECTIONS: Section[] = [
  {
    path: '/',
    label: 'Bosh sahifa',
    short: 'Bosh sahifa',
    stage: 2,
    ready: true,
    description: 'Platforma haqida umumiy ma’lumot va interaktiv davriy jadval.',
  },
  {
    path: '/jadval',
    label: 'Davriy jadval',
    short: 'Jadval',
    stage: 2,
    ready: true,
    description: '118 ta element, to‘qqizta ilmiy ko‘rinish va har bir elementning batafsil ilmiy profili.',
  },
  {
    path: '/atom',
    label: 'Atom tuzilishi',
    short: 'Atom',
    stage: 4,
    ready: true,
    description: 'Three.js asosidagi 3D atom modellashtirish laboratoriyasi.',
    planned: [
      'Bor atom modeli — soddalashtirilgan o‘quv modeli sifatida aniq belgilangan holda',
      'Kvant-mexanik orbital modeli: s, p, d, f orbitallarning uch o‘lchamli shakllari',
      'Elektron ehtimollik buluti (|ψ|² taqsimoti) va to‘lqin funksiyasi fazasining tasviri',
      'Yadroni alohida ko‘rish, proton va neytronlarni ajratish',
      'Elektron qavatlari va orbitallarni yoqib-o‘chirish, spin yuqoriga / pastga',
    ],
  },
  {
    path: '/kristall',
    label: 'Kristall panjaralar',
    short: 'Kristall',
    stage: 5,
    ready: true,
    description: 'Kristall tuzilmalarning 3D laboratoriyasi.',
    planned: [
      'Oddiy, hajmiy va yoqlari markazlashgan kubik, olmos, GZJ, vurtsit, osh tuzi, rux aldamasi, perovskit',
      'Grafit, grafen, Si, Ge, GaAs, GaN, SiC, ZnO',
      'Elementar yacheyka, panjara vektorlari, a, b, c, α, β, γ, fazoviy guruh',
      '(100), (110), (111) tekisliklari, superyacheykalar, atom tebranishlari animatsiyasi',
    ],
  },
  {
    path: '/yarimotkazgich',
    label: 'Yarimo‘tkazgichlar fizikasi',
    short: 'Yarimo‘tkazgichlar',
    stage: 6,
    ready: true,
    description: 'Yarimo‘tkazgich materiallari ma’lumotlar bazasi, energetik zonalar, legirlash va nuqsonlar.',
    planned: [
      'Si, Ge, GaAs, GaN, SiC, InP, GaP, ZnO, CdTe, perovskitlar, MoS₂ — manbali qiymatlar',
      'Energetik zonalar sxemasi, Fermi sathi, holatlar zichligi (sxematik model sifatida belgilangan)',
      'Legirlash va nuqsonlar 3D laboratoriyasi: Si:B, Si:P, Si:As, Si:Mn',
    ],
  },
  {
    path: '/qattiq-jism',
    label: 'Qattiq jismlar fizikasi',
    short: 'Qattiq jism',
    stage: 7,
    ready: true,
    description: 'Qattiq jismlar fizikasining nazariy bo‘limi.',
    planned: [
      'Teskari kristall panjara, Brillyuen zonalari, Miller indekslari, rentgen difraksiyasi',
      'Fononlar, zonalar nazariyasi, Fermi–Dirak va Boze–Eynshteyn taqsimotlari',
      'Drude va Zommerfeld modellari, kuchli bog‘lanish modeli, Blox teoremasi',
      'Samarali massa, o‘ta o‘tkazuvchanlik asoslari, spin-orbital o‘zaro ta’sir',
    ],
  },
  {
    path: '/spin',
    label: 'Spin va magnetizm',
    short: 'Spin',
    stage: 8,
    ready: true,
    description: 'Spin, magnit moment va magnit tartiblanish laboratoriyasi.',
    planned: [
      'Ferro-, antiferro- va paramagnit tartiblarning 3D strelkali modellari',
      'Mn, Fe, Co, Ni misolida almashinuv o‘zaro ta’siri va spin qutblanishi',
    ],
  },
  {
    path: '/optika',
    label: 'Optik xususiyatlar',
    short: 'Optika',
    stage: 8,
    ready: true,
    description: 'Yutilish, qaytarish, sindirish ko‘rsatkichi va dielektrik funksiya grafiklari.',
    planned: [
      'Infraqizil, ko‘rinadigan va ultrabinafsha sohalar',
      'Infraqizil fotodetektor materiallarini taqqoslash',
    ],
  },
  {
    path: '/kalkulyator',
    label: 'Ilmiy kalkulyator',
    short: 'Kalkulyator',
    stage: 9,
    ready: true,
    description: 'Formulalar asosidagi interaktiv kalkulyatorlar bosqichma-bosqich yechim bilan.',
    planned: [
      'Vulf–Bregg qonuni, panjara doimiysi, kristall zichligi',
      'Fermi energiyasi, zaryad tashuvchilar konsentratsiyasi, o‘tkazuvchanlik, Debay harorati',
    ],
  },
  {
    path: '/vositalar',
    label: 'Tadqiqotchi vositalari',
    short: 'Vositalar',
    stage: 9,
    ready: true,
    description: 'Taqqoslash, eksport (PNG, SVG, CSV, JSON, LaTeX), sevimlilar va tarix.',
    planned: [
      'Materiallar, kristall tuzilmalar va energetik tirqishlarni taqqoslash',
      'Quantum ESPRESSO va VASP natija fayllarini import qilish (faqat o‘qish va tasvirlash)',
    ],
  },
];
