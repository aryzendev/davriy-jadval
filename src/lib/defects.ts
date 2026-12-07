import { fracToCart, norm, sub, type CrystalAtom, type LatticeVectors, type V3 } from './crystal';

const FCC: V3[] = [
  [0, 0, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0.5, 0],
];

/**
 * Olmos panjarasidagi tetraedrik oraliq tugunlar (T): fcc + (½,½,½) va fcc + (¾,¾,¾).
 * Har bir T tugunda 4 ta eng yaqin qo‘shni √3·a/4 masofada joylashadi.
 */
export function tetraSites(L: LatticeVectors, n: number): Array<{ f: V3; p: V3 }> {
  const out: Array<{ f: V3; p: V3 }> = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++)
        for (const q of FCC)
          for (const off of [0.5, 0.75]) {
            const f: V3 = [(i + q[0] + off) % n, (j + q[1] + off) % n, (k + q[2] + off) % n];
            out.push({ f, p: fracToCart(L, f) });
          }
  return out;
}

/** Kubik superyacheykada eng yaqin tasvir (minimum image) bo‘yicha masofa vektori. */
export function minImage(a: V3, b: V3, box: number): V3 {
  const d = sub(b, a);
  return d.map((x) => x - box * Math.round(x / box)) as V3;
}

export interface Shell {
  d: number;
  items: Map<string, number>;
  idx: number[];
}

/** Berilgan nuqta atrofidagi koordinatsion sferalar (davriy chegaraviy shartlar bilan). */
export function shellsAround(p: V3, atoms: CrystalAtom[], box: number, rMax: number, skip?: number): Shell[] {
  const shells: Shell[] = [];
  atoms.forEach((a, i) => {
    if (i === skip || a.el === 'Va') return;
    const d = norm(minImage(p, a.p, box));
    if (d < 1e-3 || d > rMax) return;
    let s = shells.find((x) => Math.abs(x.d - d) < 0.02);
    if (!s) {
      s = { d, items: new Map(), idx: [] };
      shells.push(s);
    }
    s.items.set(a.el, (s.items.get(a.el) ?? 0) + 1);
    s.idx.push(i);
  });
  return shells.sort((x, y) => x.d - y.d);
}
