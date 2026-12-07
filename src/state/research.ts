/** Sevimli elementlar va ko‘rilgan sahifalar tarixi (brauzerning localStorage xotirasida). */
import { useSyncExternalStore } from 'react';

const FAV_KEY = 'dj-sevimlilar-v1';
const HIST_KEY = 'dj-tarix-v1';
const HIST_MAX = 40;

export interface HistItem {
  path: string; // marshrut + so‘rov qatori
  label: string;
  t: number; // vaqt, ms
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAV_KEY || e.key === HIST_KEY) {
      cache.clear();
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
};

const cache = new Map<string, unknown>();
function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let v = fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw) v = JSON.parse(raw) as T;
  } catch {
    /* buzilgan yozuv — e’tiborsiz qoldiriladi */
  }
  cache.set(key, v);
  return v;
}
function write<T>(key: string, v: T) {
  cache.set(key, v);
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* xotira to‘lgan yoki taqiqlangan */
  }
  emit();
}

const EMPTY_FAV: number[] = [];
const EMPTY_HIST: HistItem[] = [];

export const getFavorites = () => read<number[]>(FAV_KEY, EMPTY_FAV);
export const getHistory = () => read<HistItem[]>(HIST_KEY, EMPTY_HIST);

export function toggleFavorite(z: number) {
  const f = getFavorites();
  write(FAV_KEY, f.includes(z) ? f.filter((x) => x !== z) : [...f, z].sort((a, b) => a - b));
}
export const clearFavorites = () => write<number[]>(FAV_KEY, []);

export function pushHistory(path: string, label: string) {
  const h = getHistory().filter((x) => x.path !== path);
  write(HIST_KEY, [{ path, label, t: Date.now() }, ...h].slice(0, HIST_MAX));
}
export const clearHistory = () => write<HistItem[]>(HIST_KEY, []);

export const useFavorites = () => useSyncExternalStore(subscribe, getFavorites, () => EMPTY_FAV);
export const useHistory = () => useSyncExternalStore(subscribe, getHistory, () => EMPTY_HIST);
