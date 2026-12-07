import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Nisbiy yo‘llar: sayt istalgan pastki manzilda (masalan, GitHub Pages: /repo-nomi/) ishlaydi. HashRouter bilan mos.
  base: './',
  server: { port: 5173, strictPort: true },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // React va umumiy yordamchilar alohida bo‘lakda: aks holda ular og‘ir «three»/«charts» bo‘laklariga tushib,
        // har bir sahifada (hatto bosh sahifada ham) o‘sha bo‘laklarni yuklashga majbur qiladi.
        manualChunks(id) {
          // Vite’ning dinamik import yordamchisi har bir sahifada kerak — yengil bo‘lakda tursin
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'react';
          if (!id.includes('node_modules')) return;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run|@babel[\\/]runtime)[\\/]/.test(id)) return 'react';
          if (/[\\/]node_modules[\\/](three|three-stdlib|@react-three|troika-[^\\/]+|camera-controls|maath|meshline|stats-gl|detect-gpu|suspend-react|its-fine|zustand|react-reconciler|@monogrid)[\\/]/.test(id)) return 'three';
          if (/[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|recharts-scale|lodash|react-smooth|eventemitter3|decimal\.js-light|tiny-invariant|clsx|fast-equals|internmap)[\\/]/.test(id)) return 'charts';
          if (/[\\/]node_modules[\\/]katex[\\/]/.test(id)) return 'katex';
        },
      },
    },
  },
});
