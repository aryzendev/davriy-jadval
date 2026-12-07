import { useOnScreen } from '../../lib/useOnScreen';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ATOM_COLORS } from '../../data/crystals';
import { add, fracToCart, mul, norm, sub, toThree, type Bond, type CrystalAtom, type LatticeVectors, type V3 } from '../../lib/crystal';

export interface PlaneSpec {
  key: string;
  polys: V3[][];
  color: string;
}

export interface CrystalSceneProps {
  atoms: CrystalAtom[];
  bonds: Bond[];
  L: LatticeVectors;
  n: V3;
  radiusOf: (el: string) => number;
  showBonds: boolean;
  showLabels: boolean;
  showCell: boolean;
  showVectors: boolean;
  planes: PlaneSpec[];
  vibration: number; // Å amplituda
  selected: number | null;
  highlight: number[];
  onSelect: (i: number | null) => void;
  autoRotate: boolean;
  resetKey: number;
  dark: boolean;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function seeded(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function Atoms({
  atoms,
  bonds,
  center,
  radiusOf,
  showBonds,
  vibration,
  onSelect,
}: Pick<CrystalSceneProps, 'atoms' | 'bonds' | 'radiusOf' | 'showBonds' | 'vibration' | 'onSelect'> & { center: V3 }) {
  const groups = useMemo(() => {
    const m = new Map<string, number[]>();
    atoms.forEach((a, i) => {
      const arr = m.get(a.el);
      if (arr) arr.push(i);
      else m.set(a.el, [i]);
    });
    return [...m.entries()];
  }, [atoms]);

  const base = useMemo(() => atoms.map((a) => new THREE.Vector3(...toThree(sub(a.p, center)))), [atoms, center]);
  const dirs = useMemo(
    () =>
      atoms.map((_, i) => ({
        v: new THREE.Vector3(seeded(i) - 0.5, seeded(i + 0.37) - 0.5, seeded(i + 0.71) - 0.5).normalize(),
        ph: seeded(i + 1.3) * Math.PI * 2,
        w: 5 + seeded(i + 2.1) * 3,
      })),
    [atoms],
  );
  const cur = useMemo(() => base.map((v) => v.clone()), [base]);

  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const bondRef = useRef<THREE.InstancedMesh>(null);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 24, 16), []);
  const cyl = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), []);

  const write = () => {
    groups.forEach(([el, idx], gi) => {
      const mesh = meshRefs.current[gi];
      if (!mesh) return;
      const r = radiusOf(el);
      idx.forEach((ai, k) => {
        tmpM.compose(cur[ai], tmpQ.identity(), tmpS.set(r, r, r));
        mesh.setMatrixAt(k, tmpM);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    const bm = bondRef.current;
    if (bm && showBonds) {
      const mid = new THREE.Vector3();
      const d = new THREE.Vector3();
      const pos = new THREE.Vector3();
      bonds.forEach((b, k) => {
        const a = cur[b.i];
        const c = cur[b.j];
        mid.copy(a).add(c).multiplyScalar(0.5);
        for (let h = 0; h < 2; h++) {
          const from = h === 0 ? a : c;
          d.subVectors(mid, from);
          const len = d.length();
          tmpQ.setFromUnitVectors(UP, d.normalize());
          pos.copy(from).addScaledVector(d, len / 2);
          tmpM.compose(pos, tmpQ, tmpS.set(0.09, len, 0.09));
          bm.setMatrixAt(k * 2 + h, tmpM);
        }
      });
      bm.instanceMatrix.needsUpdate = true;
    }
  };

  useLayoutEffect(() => {
    base.forEach((v, i) => cur[i].copy(v));
    write();
    // nur kesish (raycast) va kesib tashlash eskirgan chegaraviy sferadan foydalanmasligi uchun
    meshRefs.current.forEach((m) => m?.computeBoundingSphere());
    bondRef.current?.computeBoundingSphere();
    const bm = bondRef.current;
    if (bm) {
      const col = new THREE.Color();
      bonds.forEach((b, k) => {
        bm.setColorAt(k * 2, col.set(ATOM_COLORS[atoms[b.i].el] ?? '#cccccc'));
        bm.setColorAt(k * 2 + 1, col.set(ATOM_COLORS[atoms[b.j].el] ?? '#cccccc'));
      });
      if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, bonds, base, showBonds, radiusOf, vibration]);

  useFrame(({ clock }) => {
    if (vibration <= 0) return;
    const t = clock.getElapsedTime();
    base.forEach((v, i) => {
      const d = dirs[i];
      cur[i].copy(v).addScaledVector(d.v, vibration * Math.sin(d.w * t + d.ph));
    });
    write();
  });

  const click = (gi: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    onSelect(groups[gi][1][e.instanceId]);
  };

  return (
    <group>
      {groups.map(([el, idx], gi) => (
        <instancedMesh
          key={el + idx.length}
          ref={(m) => {
            meshRefs.current[gi] = m;
          }}
          args={[sphere, undefined, idx.length]}
          onClick={click(gi)}
        >
          {el === 'Va' ? (
            <meshStandardMaterial color={ATOM_COLORS.Va} transparent opacity={0.28} wireframe roughness={0.6} />
          ) : (
            <meshStandardMaterial color={ATOM_COLORS[el] ?? '#cccccc'} roughness={0.35} metalness={0.15} />
          )}
        </instancedMesh>
      ))}
      {showBonds && bonds.length > 0 && (
        <instancedMesh key={'b' + bonds.length} ref={bondRef} args={[cyl, undefined, bonds.length * 2]} raycast={() => null}>
          <meshStandardMaterial roughness={0.5} />
        </instancedMesh>
      )}
    </group>
  );
}

function CellEdges({ L, n, center, show }: { L: LatticeVectors; n: V3; center: V3; show: boolean }) {
  if (!show) return null;
  const box = (N: V3) => {
    const P = (x: number, y: number, z: number) => toThree(sub(fracToCart(L, [x * N[0], y * N[1], z * N[2]]), center));
    const segs: Array<[V3, V3]> = [];
    const c = [0, 1];
    for (const y of c) for (const z of c) segs.push([P(0, y, z), P(1, y, z)]);
    for (const x of c) for (const z of c) segs.push([P(x, 0, z), P(x, 1, z)]);
    for (const x of c) for (const y of c) segs.push([P(x, y, 0), P(x, y, 1)]);
    return segs;
  };
  const unit = box([1, 1, 1]);
  const big = n[0] * n[1] * n[2] > 1 ? box(n) : [];
  return (
    <group>
      {unit.map((s, i) => (
        <Line key={'u' + i} points={s} color="#58d5ff" lineWidth={2} />
      ))}
      {big.map((s, i) => (
        <Line key={'s' + i} points={s} color="#8b9cc8" lineWidth={1} transparent opacity={0.5} dashed dashSize={0.3} gapSize={0.2} />
      ))}
    </group>
  );
}

function Vectors({ L, center, show }: { L: LatticeVectors; center: V3; show: boolean }) {
  const arrows = useMemo(() => {
    const o = toThree(sub([0, 0, 0], center));
    const list: Array<{ label: string; v: V3; color: string }> = [
      { label: 'a', v: L.a1, color: '#ff6b6b' },
      { label: 'b', v: L.a2, color: '#51cf66' },
      { label: 'c', v: L.a3, color: '#4dabf7' },
    ];
    return list.map((x) => {
      const dir = new THREE.Vector3(...toThree(x.v));
      const len = dir.length();
      const helper = new THREE.ArrowHelper(dir.clone().normalize(), new THREE.Vector3(...o), len, x.color, Math.min(0.6, len * 0.15), Math.min(0.35, len * 0.08));
      return { helper, tip: add(o, toThree(mul(x.v, 1.08))), label: x.label, color: x.color };
    });
  }, [L, center]);
  if (!show) return null;
  return (
    <group>
      {arrows.map((a) => (
        <group key={a.label}>
          <primitive object={a.helper} />
          <Html position={a.tip} center zIndexRange={[10, 0]}>
            <span style={{ color: a.color, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 14 }}>{a.label}</span>
          </Html>
        </group>
      ))}
    </group>
  );
}

function Planes({ planes, center }: { planes: PlaneSpec[]; center: V3 }) {
  const geoms = useMemo(
    () =>
      planes.flatMap((pl) =>
        pl.polys.map((poly, k) => {
          const pts = poly.map((p) => toThree(sub(p, center)));
          const pos: number[] = [];
          for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.computeVertexNormals();
          return { key: pl.key + '-' + k, g, color: pl.color, outline: [...pts, pts[0]] };
        }),
      ),
    [planes, center],
  );
  useEffect(() => () => geoms.forEach((x) => x.g.dispose()), [geoms]);
  return (
    <group>
      {geoms.map((x) => (
        <group key={x.key}>
          <mesh geometry={x.g} raycast={() => null}>
            <meshBasicMaterial color={x.color} transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <Line points={x.outline} color={x.color} lineWidth={1.5} />
        </group>
      ))}
    </group>
  );
}

/** Kamera: radiusi R bo‘lgan sfera oynaga to‘liq sig‘adigan masofada (tor oynada gorizontal burchak hisobga olinadi). */
function Rig({ radius, resetKey, controls }: { radius: number; resetKey: number; controls: React.RefObject<OrbitControlsImpl> }) {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const aspectBucket = Math.round(aspect * 4) / 4;
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const vHalf = THREE.MathUtils.degToRad(cam.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspectBucket);
    const dist = (radius / Math.sin(Math.min(vHalf, hHalf))) * 1.05;
    const dir = new THREE.Vector3(0.75, 0.45, 0.85).normalize();
    camera.position.copy(dir.multiplyScalar(dist));
    camera.lookAt(0, 0, 0);
    controls.current?.target.set(0, 0, 0);
    controls.current?.update();
  }, [radius, resetKey, aspectBucket, camera, controls]);
  return null;
}

export function CrystalScene(p: CrystalSceneProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const [viewRef, onScreen] = useOnScreen<HTMLCanvasElement>();
  const center = useMemo(() => fracToCart(p.L, [p.n[0] / 2, p.n[1] / 2, p.n[2] / 2]), [p.L, p.n]);
  const extent = useMemo(() => {
    let r = 0;
    for (const x of [0, p.n[0]]) for (const y of [0, p.n[1]]) for (const z of [0, p.n[2]]) r = Math.max(r, norm(sub(fracToCart(p.L, [x, y, z]), center)));
    return 2 * r;
  }, [p.L, p.n, center]);

  return (
    <Canvas
      ref={viewRef}
      frameloop={onScreen ? 'always' : 'never'}
      camera={{ fov: 40, near: 0.05, far: 1000, position: [10, 6, 12] }}
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ touchAction: 'none' }}
      onPointerMissed={() => p.onSelect(null)}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[8, 12, 10]} intensity={1.5} />
      <directionalLight position={[-10, -6, -8]} intensity={0.45} color="#9db0ff" />

      <Atoms atoms={p.atoms} bonds={p.bonds} center={center} radiusOf={p.radiusOf} showBonds={p.showBonds} vibration={p.vibration} onSelect={p.onSelect} />
      <CellEdges L={p.L} n={p.n} center={center} show={p.showCell} />
      <Vectors L={p.L} center={center} show={p.showVectors} />
      <Planes planes={p.planes} center={center} />

      {p.selected !== null && p.atoms[p.selected] && (
        <mesh position={toThree(sub(p.atoms[p.selected].p, center))} raycast={() => null}>
          <sphereGeometry args={[p.radiusOf(p.atoms[p.selected].el) * 1.45, 24, 16]} />
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.7} />
        </mesh>
      )}
      {p.highlight.map((i) => (
        <mesh key={'h' + i} position={toThree(sub(p.atoms[i].p, center))} raycast={() => null}>
          <sphereGeometry args={[p.radiusOf(p.atoms[i].el) * 1.3, 16, 12]} />
          <meshBasicMaterial color="#58d5ff" wireframe transparent opacity={0.55} />
        </mesh>
      ))}
      {p.showLabels &&
        p.atoms.length <= 160 &&
        p.atoms.map((a, i) => (
          <Html key={'l' + i} position={toThree(sub(a.p, center))} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <span style={{ color: p.dark ? '#e6eeff' : '#0c162d', fontSize: 10, fontFamily: 'JetBrains Mono, monospace', textShadow: p.dark ? '0 0 4px #000' : '0 0 4px #fff' }}>
              {a.el}
            </span>
          </Html>
        ))}

      <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} autoRotate={p.autoRotate} autoRotateSpeed={0.8} minDistance={1} maxDistance={200} />
      <Rig radius={Math.max(2.5, extent / 2 + 0.8)} resetKey={p.resetKey} controls={controls} />
    </Canvas>
  );
}
