export const NO_DATA = 'Ma’lumot mavjud emas';

/** O‘zbek tilidagi o‘nlik kasr (vergul bilan). */
export function fmt(v: number | null | undefined, digits?: number): string {
  if (v === null || v === undefined || Number.isNaN(v)) return NO_DATA;
  const s = digits === undefined ? String(v) : v.toFixed(digits);
  return s.replace('.', ',').replace('-', '−');
}

export function fmtUnit(v: number | null | undefined, unit: string, digits?: number): string {
  if (v === null || v === undefined) return NO_DATA;
  return `${fmt(v, digits)} ${unit}`;
}

export const kToC = (k: number) => k - 273.15;

export function fmtDensity(d: number | null): string {
  if (d === null) return NO_DATA;
  if (d < 0.01) return `${fmt(Number((d * 1000).toPrecision(4)))} g/l`;
  return `${fmt(d)} g/sm³`;
}
