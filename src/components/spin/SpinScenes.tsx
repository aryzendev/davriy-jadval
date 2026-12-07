import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type { MagMaterial } from '../../data/magnets';
import { mcMeasure, mcSweep, type McState } from '../../lib/magnet';
import { Label, Stage } from '../solid/Scenes1';

const UPV = new THREE.Vector3(0, 1, 0);
/** Fizik koordinata (z yuqoriga) → three.js (y yuqoriga). */
const T3 = (p: [number, number, number], s = 1): [number, number, number] => [p[0] * s, p[2] * s, -p[1] * s];

export function SpinArrow({ pos, dir, color, len = 0.8, r = 0.05 }: { pos: [number, number, number]; dir: [number, number, number]; color: string; len?: number; r?: number }) {
  const q = useMemo(() => {
    const v = new THREE.Vector3(...dir);
    if (v.lengthSq() < 1e-9) return new THREE.Quaternion();
    return new THREE.Quaternion().setFromUnitVectors(UPV, v.normalize());
  }, [dir[0], dir[1], dir[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos} quaternion={q}>
      <mesh>
        <cylinderGeometry args={[r, r, len * 0.72, 10]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, len * 0.36 + len * 0.12, 0]}>
        <coneGeometry args={[r * 2.4, len * 0.24, 14]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

/* ---------- Kristalldagi magnit momentlar ---------- */
export function MaterialScene({ mat, h = 360 }: { mat: MagMaterial; h?: number }) {
  const atoms = useMemo(() => mat.build(), [mat]);
  const ext = useMemo(() => Math.max(...atoms.flatMap((a) => a.p.map(Math.abs))), [atoms]);
  const s = 2.2 / Math.max(ext, 1e-6);
  const ref = atoms.find((a) => Math.hypot(...a.m) > 0)?.m ?? [0, 0, 1];
  return (
    <Stage cam={[5.5, 3.6, 6.2]} h={h}>
      {mat.id !== 'co' && (
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(4.4, 4.4, 4.4)]} />
          <lineBasicMaterial color="#8b9cc8" transparent opacity={0.6} />
        </lineSegments>
      )}
      {atoms.map((a, i) => {
        const mag = Math.hypot(...a.m) > 0;
        const p = T3(a.p, s);
        const sameDir = a.m[0] * ref[0] + a.m[1] * ref[1] + a.m[2] * ref[2] >= 0;
        return (
          <group key={i}>
            <mesh position={p}>
              <sphereGeometry args={[mag ? 0.16 : 0.1, 18, 12]} />
              <meshStandardMaterial color={mag ? '#c9d4ea' : '#ff5c5c'} transparent opacity={mag ? 0.55 : 0.9} />
            </mesh>
            {mag && <SpinArrow pos={p} dir={T3(a.m)} color={sameDir ? '#22d3ee' : '#ff922b'} len={0.85} />}
          </group>
        );
      })}
    </Stage>
  );
}

/* ---------- Blox sferasi: spin-1/2 holati ---------- */
function BlochVec({ theta, phi, precess, omega }: { theta: number; phi: number; precess: boolean; omega: number }) {
  const g = useRef<THREE.Group>(null);
  const ph = useRef(0);
  useEffect(() => {
    ph.current = 0;
  }, [phi, theta]);
  useFrame((_, dt) => {
    if (precess) ph.current += dt * omega;
    if (g.current) g.current.rotation.y = phi + ph.current;
  });
  const R = 1.6;
  const tip: [number, number, number] = [R * Math.sin(theta), R * Math.cos(theta), 0];
  return (
    <group ref={g}>
      <Line points={[[0, 0, 0], tip]} color="#ffd43b" lineWidth={3.5} />
      <mesh position={tip}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshStandardMaterial color="#ffd43b" emissive="#7a5a00" />
      </mesh>
      <Line points={[[0, R * Math.cos(theta), 0], tip]} color="#ffd43b" lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
    </group>
  );
}

export function BlochSphereScene({ theta, phi, precess, omega }: { theta: number; phi: number; precess: boolean; omega: number }) {
  const R = 1.6;
  const ring = (f: (t: number) => [number, number, number]) => Array.from({ length: 97 }, (_, i) => f((i / 96) * 2 * Math.PI));
  return (
    <Stage cam={[3.6, 2.4, 4.2]} h={340}>
      <mesh>
        <sphereGeometry args={[R, 40, 28]} />
        <meshStandardMaterial color="#4dabf7" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <Line points={ring((t) => [R * Math.cos(t), 0, R * Math.sin(t)])} color="#5b7bd5" lineWidth={1} />
      <Line points={ring((t) => [R * Math.cos(t), R * Math.sin(t), 0])} color="#5b7bd5" lineWidth={1} transparent opacity={0.5} />
      <Line points={[[0, -R - 0.3, 0], [0, R + 0.3, 0]]} color="#8b9cc8" lineWidth={1} />
      <Line points={[[-R - 0.3, 0, 0], [R + 0.3, 0, 0]]} color="#8b9cc8" lineWidth={1} />
      <Line points={[[0, 0, R + 0.3], [0, 0, -R - 0.3]]} color="#8b9cc8" lineWidth={1} />
      <Label p={[0, R + 0.5, 0]} color="#22d3ee">|↑⟩ (z, B)</Label>
      <Label p={[0, -R - 0.5, 0]} color="#ff922b">|↓⟩</Label>
      <Label p={[R + 0.5, 0, 0]}>x</Label>
      <Label p={[0, 0, -R - 0.5]}>y</Label>
      <BlochVec theta={theta} phi={phi} precess={precess} omega={omega} />
    </Stage>
  );
}

/* ---------- Monte Karlo: 6×6×6 klassik spinlar ---------- */
export function McLattice({ st, J, h, T, running, onMeasure }: { st: McState; J: number; h: number; T: number; running: boolean; onMeasure: (m: ReturnType<typeof mcMeasure>) => void }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = st.L ** 3;
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const col = useMemo(() => new THREE.Color(), []);
  const frame = useRef(0);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.13, 0.62, 10);
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    if (running) for (let k = 0; k < 2; k++) mcSweep(st, J, h, T);
    const L = st.L;
    const sp = 0.62;
    for (let i = 0; i < N; i++) {
      const x = i % L;
      const y = Math.floor(i / L) % L;
      const z = Math.floor(i / (L * L));
      const sx = st.s[3 * i];
      const sy = st.s[3 * i + 1];
      const sz = st.s[3 * i + 2];
      v.set(sx, sz, -sy);
      q.setFromUnitVectors(UPV, v);
      pos.set((x - (L - 1) / 2) * sp, (z - (L - 1) / 2) * sp, -(y - (L - 1) / 2) * sp);
      m4.compose(pos, q, one);
      mesh.setMatrixAt(i, m4);
      col.setHSL(0.55 - 0.5 * (0.5 - sz / 2), 0.85, 0.55);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (++frame.current % 10 === 0) onMeasure(mcMeasure(st, J));
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, N]}>
      <meshStandardMaterial />
    </instancedMesh>
  );
}

export function McScene(props: Parameters<typeof McLattice>[0]) {
  return (
    <Stage cam={[4.6, 3.4, 5.4]} h={380}>
      <McLattice {...props} />
    </Stage>
  );
}
