import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Subshell } from '../../lib/electron';

export const SPIN_UP = '#38d9f5';
export const SPIN_DOWN = '#b197fc';

interface ShellElectron {
  spin: 1 | -1;
}

/** Har bir qavat uchun elektronlar va ularning spinlari (Hund qoidasi bo‘yicha). */
export function shellElectrons(sub: Subshell[]): ShellElectron[][] {
  const out: ShellElectron[][] = [];
  for (const s of sub) {
    const o = 2 * s.l + 1;
    const up = Math.min(s.count, o);
    const down = s.count - up;
    const list = (out[s.n - 1] ??= []);
    for (let i = 0; i < up; i++) list.push({ spin: 1 });
    for (let i = 0; i < down; i++) list.push({ spin: -1 });
  }
  return Array.from(out, (v) => v ?? []);
}

export const shellRadius = (k: number) => 1.9 + k * 1.15;

function Shell({ k, electrons, showSpin, animate }: { k: number; electrons: ShellElectron[]; showSpin: boolean; animate: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const r = shellRadius(k);
  const tilt = useMemo(() => new THREE.Euler(0.35 * Math.sin(k * 1.7), 0, 0.3 * Math.cos(k * 2.3)), [k]);
  useFrame((_, dt) => {
    if (ref.current && animate) ref.current.rotation.y += (dt * 0.9) / (k + 1.2);
  });
  // spin juftlarini aralashtirib joylashtirish: ↑ va ↓ navbatma-navbat
  const ordered = useMemo(() => {
    const up = electrons.filter((e) => e.spin === 1);
    const dn = electrons.filter((e) => e.spin === -1);
    const res: ShellElectron[] = [];
    for (let i = 0; i < Math.max(up.length, dn.length); i++) {
      if (up[i]) res.push(up[i]);
      if (dn[i]) res.push(dn[i]);
    }
    return res;
  }, [electrons]);

  return (
    <group rotation={tilt}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.012, 8, 160]} />
        <meshBasicMaterial color="#5c7cc4" transparent opacity={0.55} />
      </mesh>
      <group ref={ref}>
        {ordered.map((e, i) => {
          const a = (i / ordered.length) * Math.PI * 2;
          const c = e.spin === 1 ? SPIN_UP : SPIN_DOWN;
          return (
            <group key={i} position={[r * Math.cos(a), 0, r * Math.sin(a)]}>
              <mesh>
                <sphereGeometry args={[0.13, 16, 12]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} />
              </mesh>
              {showSpin && (
                <mesh position={[0, e.spin * 0.3, 0]} rotation={[e.spin === 1 ? 0 : Math.PI, 0, 0]}>
                  <coneGeometry args={[0.07, 0.22, 10]} />
                  <meshBasicMaterial color={c} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}

export function BohrModel({
  sub,
  visibleShells,
  showSpin,
  animate,
}: {
  sub: Subshell[];
  visibleShells: boolean[];
  showSpin: boolean;
  animate: boolean;
}) {
  const shells = useMemo(() => shellElectrons(sub), [sub]);
  return (
    <group>
      {shells.map((els, k) =>
        visibleShells[k] === false ? null : <Shell key={k} k={k} electrons={els} showSpin={showSpin} animate={animate} />,
      )}
    </group>
  );
}
