# Davriy jadval — yarimo‘tkazgichlar va qattiq jismlar fizikasi ilmiy laboratoriyasi

## Ishga tushirish

```
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ papkasiga ishlab chiqarish versiyasi
```

## GitHub Pages ga joylash

1. Repo yarating va kodni `main` tarmog‘iga yuklang.
2. Repo sozlamalari: **Settings → Pages → Source = «GitHub Actions»**.
3. Har bir `main` ga push qilinganda `.github/workflows/deploy.yml` loyihani build qiladi va `https://<foydalanuvchi>.github.io/<repo>/` manzilida nashr etadi.

Yo‘llar nisbiy (`base: './'`) va marshrutlash `HashRouter` orqali, shuning uchun sayt istalgan pastki manzilda qo‘shimcha sozlashsiz ishlaydi.

## Arxitektura

| Papka | Vazifasi |
|---|---|
| `src/data/` | Ilmiy ma’lumotlar (interfeys kodidan alohida): elementlar, yarimo‘tkazgichlar, kristallar, magnit va optik materiallar, nazariy mavzular, bo‘limlar. Har bir qiymat birlik, harorat va manba bilan |
| `src/lib/` | Hisob-kitob: elektron konfiguratsiyasi, kvant orbitallari, kristallografiya, yarimo‘tkazgich statistikasi, qattiq jism modellari, magnetizm, optika, kalkulyatorlar (`calc.ts`), eksport, QE/VASP fayllarini o‘qish (`dftImport.ts`), qidiruv indeksi |
| `src/components/` | Menyu, umumiy qidiruv, sozlamalar, davriy jadval, 3D sahnalar (atom, kristall, qattiq jism, spin), grafiklar, eksport paneli |
| `src/pages/` | 13 ta sahifa; og‘ir sahifalar «lazy» yuklanadi |
| `src/state/` | Sozlamalar, sevimli elementlar va ko‘rilganlar tarixi (localStorage) |

## Ishlash tezligi

- Bosh sahifa uchun JS: `index` + `react` ≈ 343 kB (gzip ≈ 116 kB). Three.js, Recharts va KaTeX alohida bo‘laklarda — faqat kerakli sahifada yuklanadi (`vite.config.ts` dagi `manualChunks`).
- Umumiy qidiruv indeksi (materiallar, kristallar, mavzular, kalkulyatorlar) qidiruv maydoni faollashganda yuklanadi.
- 3D sahnalar ekrandan tashqarida bo‘lganda kadr chizish to‘xtatiladi (IntersectionObserver), qaytganda davom etadi.

## Bosqichlar holati

- [x] 1. Texnik arxitektura
- [x] 2. Bosh sahifa va davriy jadval (9 ta ko‘rinish)
- [x] 3. Elementlarning batafsil ilmiy profillari
- [x] 4. 3D atom laboratoriyasi (Bor modeli, orbital isosirtlari, ehtimollik buluti, ψ kesimi, yadro)
- [x] 5. Kristall panjaralar 3D laboratoriyasi (17 tuzilma, superyacheyka, Miller tekisliklari, koordinatsion muhit, Bregg jadvali)
- [x] 6. Yarimo‘tkazgichlar fizikasi (11 material bazasi, zona diagrammasi va tashuvchilar statistikasi, Si dagi nuqsonlar 3D laboratoriyasi, kvant nuqtasi)
- [x] 7. Qattiq jismlar nazariyasi (19 mavzu: ta’rif, formulalar, 3D sahna, interaktiv grafik, misol, yarimo‘tkazgich ahamiyati)
- [x] 8. Spin va magnetizm (Blox sferasi, Zeeman, Fe/Co/Ni/MnO/NiO 3D momentlari, Heisenberg Monte Karlo, Stoner qutblanishi) va Optika (dielektrik funksiya, n/k/R/T/α/σ, Tauc, Elliott eksitonlari, PL, IQ detektorlar)
- [x] 9. Kalkulyator va tadqiqotchi vositalari (14 ta kalkulyator, taqqoslash, PNG/SVG/CSV/JSON/LaTeX eksport, sevimlilar, tarix, manbalar, QE/VASP import)
- [x] 10. Yakuniy sinov va optimallashtirish (barcha sahifa, tab va tugmalarni avtomatik sinash, umumiy qidiruvni butun platformaga kengaytirish, o‘nlik vergul izchilligi, bosh sahifa yuklamasini gzip ≈ 460 → 116 kB ga kamaytirish, ko‘rinmas 3D sahnalarni to‘xtatish, ishlab chiqarish versiyasini sinash)
