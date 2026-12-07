import { useOnScreen } from '../../lib/useOnScreen';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { V3 } from '../../lib/crystal';
import { add, mul, norm } from '../../lib/crystal';
import { primitive, reciprocalOf, voronoiCell } from '../../lib/solid';
import { fmt } from '../../lib/format';

/** Tor ekranlarda kamerani uzoqlashtiradi, sahna kesilmasligi uchun. */
function AspectFit({ cam }: { cam: [number, number, number] }) {
  const { camera, size, controls } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const f = Math.max(1, 1.35 / aspect);
    camera.position.set(cam[0] * f, cam[1] * f, cam[2] * f);
    camera.lookAt(0, 0, 0);
    (controls as unknown as { update?: () => void } | null)?.update?.();
  }, [size.width, size.height, camera, controls, cam[0], cam[1], cam[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Umumiy 3D sahna: yorug‘lik, aylantirish, kattalashtirish. */
export function Stage({ children, cam = [5, 4, 6], h = 380 }: { children: ReactNode; cam?: [number, number, number]; h?: number }) {
  const [viewRef, onScreen] = useOnScreen<HTMLCanvasElement>();
  return (
    <div style={{ height: h }} className="overflow-hidden rounded-xl border border-line/50 bg-bg2/40">
      <Canvas ref={viewRef} frameloop={onScreen ? 'always' : 'never'} camera={{ fov: 42, position: cam, near: 0.05, far: 500 }} dpr={[1, 2]} style={{ touchAction: 'none' }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 10, 8]} intensity={1.3} />
        <directionalLight position={[-6, -4, -6]} intensity={0.4} color="#8da2ff" />
        {children}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        <AspectFit cam={cam} />
      </Canvas>
    </div>
  );
}

export function Label({ p, children, color = '#cfe3ff', size = 12 }: { p: V3; children: ReactNode; color?: string; size?: number }) {
  return (
    <Html position={p} center zIndexRange={[10, 0]}>
      <span style={{ color, fontSize: size, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, whiteSpace: 'nowrap', textShadow: '0 0 4px #000' }}>{children}</span>
    </Html>
  );
}

export function Controls({ children }: { children: ReactNode }) {
  return <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">{children}</div>;
}

export function Range({ label, v, set, min, max, step, text }: { label: string; v: number; set: (x: number) => void; min: number; max: number; step: number; text?: string }) {
  return (
    <label className="block">
      {label}: <b className="font-mono">{text ?? fmt(v)}</b>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
    </label>
  );
}

export function Seg<T extends string | number>({ opts, v, set }: { opts: Array<[T, string]>; v: T; set: (x: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map(([id, l]) => (
        <button key={String(id)} onClick={() => set(id)} className={`btn px-2.5 py-1 text-xs ${v === id ? 'btn-active' : ''}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export interface SurfaceSpec {
  fn: (x: number, y: number) => number;
  xr: [number, number];
  yr: [number, number];
  zr: [number, number];
  labels: [string, string, string];
  ticks?: { x?: string[]; y?: string[] };
  N?: number;
  overlay?: (x: number, y: number) => number; // ikkinchi (taqqoslash) sirt — sim to‘r ko‘rinishida
}

const S = 2; // sahna yarim o‘lchami

/** z = f(x, y) sirti: x → X, y → −Z, z → Y; rang balandlik bo‘yicha. */
export function Surface({ spec }: { spec: SurfaceSpec }) {
  const N = spec.N ?? 70;
  const geo = (fn: (x: number, y: number) => number, colored: boolean) => {
    const g = new THREE.PlaneGeometry(2 * S, 2 * S, N, N);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + S) / (2 * S);
      const v = (pos.getY(i) + S) / (2 * S);
      const x = spec.xr[0] + u * (spec.xr[1] - spec.xr[0]);
      const y = spec.yr[0] + v * (spec.yr[1] - spec.yr[0]);
      const z = fn(x, y);
      const t = Math.min(1, Math.max(0, (z - spec.zr[0]) / (spec.zr[1] - spec.zr[0])));
      pos.setZ(i, Number.isFinite(t) ? t * 2.4 : 0);
      if (colored) {
        c.setHSL(0.66 - 0.66 * t, 0.85, 0.52);
        col.push(c.r, c.g, c.b);
      }
    }
    if (colored) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const main = useMemo(() => geo(spec.fn, true), [spec]); // eslint-disable-line react-hooks/exhaustive-deps
  const over = useMemo(() => (spec.overlay ? geo(spec.overlay, false) : null), [spec]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    main.dispose();
    over?.dispose();
  }, [main, over]);
  const [lx, ly, lz] = spec.labels;
  const edge: V3[] = [
    [-S, 0, S],
    [S, 0, S],
    [S, 0, -S],
    [-S, 0, -S],
    [-S, 0, S],
  ];
  return (
    <group position={[0, -1.1, 0]}>
      <mesh geometry={main}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.55} metalness={0.05} />
      </mesh>
      {over && (
        <mesh geometry={over}>
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.35} />
        </mesh>
      )}
      <Line points={edge} color="#8b9cc8" lineWidth={1} />
      <Line points={[[-S, 0, S], [-S, 2.6, S]]} color="#8b9cc8" lineWidth={1} />
      <Label p={[0, -0.25, S + 0.35]}>{lx}</Label>
      <Label p={[S + 0.45, -0.25, 0]}>{ly}</Label>
      <Label p={[-S, 2.85, S]}>{lz}</Label>
      {spec.ticks?.x?.map((t, i, a) => (
        <Label key={'x' + i} p={[-S + (2 * S * i) / (a.length - 1), -0.05, S + 0.12]} size={10} color="#8aa0c8">
          {t}
        </Label>
      ))}
      {spec.ticks?.y?.map((t, i, a) => (
        <Label key={'y' + i} p={[S + 0.15, -0.05, S - (2 * S * i) / (a.length - 1)]} size={10} color="#8aa0c8">
          {t}
        </Label>
      ))}
    </group>
  );
}

type Cub = 'sc' | 'bcc' | 'fcc';
/** Yuqori simmetriyali nuqtalar (2π/a birligida), to‘g‘ri panjara turi bo‘yicha. */
const HSP: Record<Cub, Array<[string, V3]>> = {
  sc: [
    ['Γ', [0, 0, 0]],
    ['X', [0, 0.5, 0]],
    ['M', [0.5, 0.5, 0]],
    ['R', [0.5, 0.5, 0.5]],
  ],
  bcc: [
    ['Γ', [0, 0, 0]],
    ['H', [0, 1, 0]],
    ['N', [0.5, 0.5, 0]],
    ['P', [0.5, 0.5, 0.5]],
  ],
  fcc: [
    ['Γ', [0, 0, 0]],
    ['X', [0, 1, 0]],
    ['L', [0.5, 0.5, 0.5]],
    ['K', [0.75, 0.75, 0]],
    ['W', [0.5, 1, 0]],
    ['U', [0.25, 1, 0.25]],
  ],
};
const ATOMS_PER_CELL: Record<Cub, number> = { sc: 1, bcc: 2, fcc: 4 };
const T3 = (p: V3, s = 1): V3 => [p[0] * s, p[2] * s, -p[1] * s];

/** Brillyuen zonasi (+ teskari panjara tugunlari, + Fermi sferasi). Birlik: 2π/a. */
export function BZScene({ fermi = false, recip = false }: { fermi?: boolean; recip?: boolean }) {
  const [type, setType] = useState<Cub>('fcc');
  const [Z, setZ] = useState(1);
  const sc = 2.2; // sahna masshtabi
  const B = useMemo(() => reciprocalOf(primitive(type)), [type]);
  const cell = useMemo(() => voronoiCell(B), [B]);
  const pts = useMemo(() => {
    const out: V3[] = [];
    for (let h = -1; h <= 1; h++) for (let k = -1; k <= 1; k++) for (let l = -1; l <= 1; l++) out.push(add(add(mul(B[0], h), mul(B[1], k)), mul(B[2], l)));
    return out;
  }, [B]);
  // erkin elektron Fermi to‘lqin vektori: k_F·a/2π = (3π²·Z·n_at)^{1/3}/(2π)
  const kF = Math.cbrt(3 * Math.PI * Math.PI * Z * ATOMS_PER_CELL[type]) / (2 * Math.PI);
  const kZB = Math.min(...cell.verts.map((v) => norm(v)));
  const faceMin = Math.min(...HSP[type].slice(1).map(([, p]) => norm(p)));
  return (
    <div>
      <Stage cam={[4.2, 3.2, 4.8]}>
        {cell.edges.map(([i, j], n) => (
          <Line key={n} points={[T3(cell.verts[i], sc), T3(cell.verts[j], sc)]} color="#58d5ff" lineWidth={1.6} />
        ))}
        {HSP[type].map(([name, p]) => (
          <group key={name}>
            <mesh position={T3(p, sc)}>
              <sphereGeometry args={[0.05, 12, 8]} />
              <meshBasicMaterial color="#ffd43b" />
            </mesh>
            <Label p={add(T3(p, sc), [0.12, 0.14, 0])} color="#ffd43b">
              {name}
            </Label>
          </group>
        ))}
        {recip &&
          pts.map((p, i) =>
            norm(p) > 1e-6 ? (
              <mesh key={i} position={T3(p, sc)}>
                <sphereGeometry args={[0.09, 14, 10]} />
                <meshStandardMaterial color="#cc5de8" />
              </mesh>
            ) : null,
          )}
        {fermi && (
          <mesh>
            <sphereGeometry args={[kF * sc, 48, 32]} />
            <meshStandardMaterial color="#ff922b" transparent opacity={0.45} roughness={0.3} />
          </mesh>
        )}
      </Stage>
      <Controls>
        <div>
          <div className="mb-1 text-xs text-muted">To‘g‘ri panjara</div>
          <Seg opts={[['sc', 'Oddiy kubik'], ['bcc', 'HMK'], ['fcc', 'YMK']] as Array<[Cub, string]>} v={type} set={setType} />
        </div>
        {fermi && <Range label="Atomdagi valent elektronlar Z" v={Z} set={setZ} min={1} max={4} step={1} text={String(Z)} />}
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Ko‘k qirralar — 1-Brillyuen zonasi ({type === 'fcc' ? 'kesik oktaedr' : type === 'bcc' ? 'rombik dodekaedr' : 'kub'}); sariq nuqtalar — yuqori simmetriyali
        nuqtalar; birlik 2π/a.{recip && ' Binafsha sharlar — teskari panjara tugunlari (eng yaqinlari).'}
        {fermi &&
          ` Erkin elektron Fermi sferasi: k_F = ${fmt(kF, 3)}·(2π/a); zona yoqlarigacha eng yaqin masofa ${fmt(faceMin, 3)}, uchlarigacha ${fmt(kZB, 3)}. ${
            kF < faceMin ? 'Sfera zona ichida.' : 'Sfera zona chegarasini kesib o‘tadi — yuqori zonalar ham qisman to‘ladi.'
          }`}
      </p>
    </div>
  );
}

/** Evald sferasi: oddiy kubik panjara (a), teskari tugunlar 1/a birligida; kristall z o‘qi atrofida buriladi. */
export function EwaldScene() {
  const [a, setA] = useState(4.0);
  const [lambda, setLambda] = useState(1.5406);
  const [phi, setPhi] = useState(20);
  const R = a / lambda; // sfera radiusi (1/a birligida)
  const sc = 0.55;
  const C: V3 = [-R, 0, 0];
  const rad = (phi * Math.PI) / 180;
  const { pts, hits } = useMemo(() => {
    const out: Array<{ p: V3; on: boolean; hkl: string }> = [];
    const hit: string[] = [];
    const N = 4;
    for (let h = -N; h <= N; h++)
      for (let k = -N; k <= N; k++)
        for (let l = -2; l <= 2; l++) {
          const p: V3 = [h * Math.cos(rad) - k * Math.sin(rad), h * Math.sin(rad) + k * Math.cos(rad), l];
          const d = Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]);
          const on = (h || k || l) !== 0 && Math.abs(d - R) < 0.06;
          if (on) hit.push(`(${h}${k}${l})`.replace(/-(\d)/g, '$1̅'));
          out.push({ p, on, hkl: `${h}${k}${l}` });
        }
    return { pts: out, hits: hit };
  }, [rad, R]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <Stage cam={[1, 6.5, 6.5]}>
        <mesh position={T3(C, sc)}>
          <sphereGeometry args={[R * sc, 48, 32]} />
          <meshBasicMaterial color="#58d5ff" wireframe transparent opacity={0.12} />
        </mesh>
        <Line points={[T3(C, sc), [0, 0, 0]]} color="#ff6b6b" lineWidth={2.5} />
        <Label p={add(T3(mul(C, 0.5), sc), [0, 0.25, 0])} color="#ff6b6b">
          k
        </Label>
        {pts.map((x, i) => (
          <mesh key={i} position={T3(x.p, sc)}>
            <sphereGeometry args={[x.on ? 0.09 : 0.045, 10, 8]} />
            <meshBasicMaterial color={x.hkl === '000' ? '#ffffff' : x.on ? '#ffd43b' : x.p[2] === 0 ? '#cc5de8' : '#5b4b8a'} />
          </mesh>
        ))}
        {pts
          .filter((x) => x.on)
          .map((x, i) => (
            <Line key={'k' + i} points={[T3(C, sc), T3(x.p, sc)]} color="#ffd43b" lineWidth={1.5} />
          ))}
      </Stage>
      <Controls>
        <Range label="Panjara doimiysi a" v={a} set={setA} min={2.5} max={6} step={0.05} text={`${fmt(a, 2)} Å`} />
        <Range label="To‘lqin uzunligi λ" v={lambda} set={setLambda} min={0.7} max={2.3} step={0.01} text={`${fmt(lambda, 3)} Å`} />
        <Range label="Kristallni burish φ" v={phi} set={setPhi} min={0} max={90} step={0.5} text={`${fmt(phi, 1)}°`} />
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Qizil — tushuvchi to‘lqin vektori (|k| = 1/λ), sfera radiusi 1/λ, markazi −k nuqtada. Teskari tugun sfera ustiga tushganda (sariq) Laue sharti bajariladi va
        aks etish kuzatiladi. Hozir: {hits.length ? hits.slice(0, 8).join(', ') : 'aks etish yo‘q — kristallni buring yoki λ ni o‘zgartiring'}.
      </p>
    </div>
  );
}
