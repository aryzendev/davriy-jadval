import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { TopNav } from './components/layout/TopNav';
import { Breadcrumbs } from './components/layout/Breadcrumbs';
import { SettingsProvider } from './state/settings';
import { HomePage } from './pages/HomePage';
import { TablePage } from './pages/TablePage';
import { NotFoundPage, PlannedPage } from './pages/PlannedPage';
import { SECTIONS } from './data/sections';
import { pushHistory } from './state/research';

const ElementPage = lazy(() => import('./pages/ElementPage').then((m) => ({ default: m.ElementPage })));
const AtomPage = lazy(() => import('./pages/AtomPage').then((m) => ({ default: m.AtomPage })));
const CrystalPage = lazy(() => import('./pages/CrystalPage').then((m) => ({ default: m.CrystalPage })));
const SemiconductorPage = lazy(() => import('./pages/SemiconductorPage').then((m) => ({ default: m.SemiconductorPage })));

const SpinPage = lazy(() => import('./pages/SpinPage').then((m) => ({ default: m.SpinPage })));
const OpticsPage = lazy(() => import('./pages/OpticsPage').then((m) => ({ default: m.OpticsPage })));
const SolidStatePage = lazy(() => import('./pages/SolidStatePage').then((m) => ({ default: m.SolidStatePage })));

const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })));
const ToolsPage = lazy(() => import('./pages/ToolsPage').then((m) => ({ default: m.ToolsPage })));

const Loading = () => <div className="grid min-h-[50vh] place-items-center text-sm text-muted">Yuklanmoqda…</div>;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Material/obyekt ko‘rilgan sahifalarni tarixga yozadi (nomi «Vositalar» sahifasida aniqlanadi). */
const TRACKED: Array<[RegExp, string | null]> = [
  [/^\/element\/\d+$/, null],
  [/^\/atom$/, 'z'],
  [/^\/kristall$/, 's'],
  [/^\/yarimotkazgich$/, 'm'],
  [/^\/qattiq-jism$/, 't'],
];
function HistoryTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const rule = TRACKED.find(([re]) => re.test(pathname));
    if (!rule) return;
    const key = rule[1];
    const val = key ? new URLSearchParams(search).get(key) : null;
    if (key && !val) return;
    pushHistory(key ? `${pathname}?${key}=${val}` : pathname, pathname);
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <SettingsProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <HistoryTracker />
        <TopNav />
        <Breadcrumbs />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/jadval" element={<TablePage />} />
            <Route
              path="/element/:z"
              element={
                <Suspense fallback={<Loading />}>
                  <ElementPage />
                </Suspense>
              }
            />
            <Route
              path="/atom"
              element={
                <Suspense fallback={<Loading />}>
                  <AtomPage />
                </Suspense>
              }
            />
            <Route
              path="/kristall"
              element={
                <Suspense fallback={<Loading />}>
                  <CrystalPage />
                </Suspense>
              }
            />
            <Route
              path="/yarimotkazgich"
              element={
                <Suspense fallback={<Loading />}>
                  <SemiconductorPage />
                </Suspense>
              }
            />
            <Route
              path="/qattiq-jism"
              element={
                <Suspense fallback={<Loading />}>
                  <SolidStatePage />
                </Suspense>
              }
            />
            <Route
              path="/kalkulyator"
              element={
                <Suspense fallback={<Loading />}>
                  <CalculatorPage />
                </Suspense>
              }
            />
            <Route
              path="/vositalar"
              element={
                <Suspense fallback={<Loading />}>
                  <ToolsPage />
                </Suspense>
              }
            />
            <Route
              path="/spin"
              element={
                <Suspense fallback={<Loading />}>
                  <SpinPage />
                </Suspense>
              }
            />
            <Route
              path="/optika"
              element={
                <Suspense fallback={<Loading />}>
                  <OpticsPage />
                </Suspense>
              }
            />
            {SECTIONS.filter((s) => !s.ready).map((s) => (
              <Route key={s.path} path={s.path} element={<PlannedPage section={s} />} />
            ))}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="mx-auto mt-10 max-w-[1500px] border-t border-line/40 px-4 py-6 text-xs text-muted">
          «Davriy jadval — yarimo‘tkazgichlar va qattiq jismlar fizikasi ilmiy laboratoriyasi». Ma’lumotlar ilmiy manbalar asosida; taxminiy
          va nazariy qiymatlar alohida belgilangan.
        </footer>
      </HashRouter>
    </SettingsProvider>
  );
}
