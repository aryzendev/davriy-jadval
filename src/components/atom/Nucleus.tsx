import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export const PROTON_COLOR = '#ff5d73';
export const NEUTRON_COLOR = '#9fb3d1';

/**
 * Yadro: Z ta proton va N ta neytron. Nuklonlar shar ichida spiral bo‘yicha joylashtiriladi
 * (joylashuv vizual sxema — haqiqiy yadroda nuklonlar kvant-mexanik taqsimlangan).
 */
export function Nucleus({
  protons,
  neutrons,
  radius,
  showProtons = true,
  showNeutrons = true,
}: {
  protons: number;
  neutrons: number;
  radius: number;
  showProtons?: boolean;
  showNeutrons?: boolean;
}) {
  const A = protons + neutrons;
  const pRef = useRef<THREE.InstancedMesh>(null);
  const nRef = useRef<THREE.InstancedMesh>(null);

  const layout = useMemo(() => {
    // to‘ldirish koeffitsiyenti ≈ 0,6 bo‘lganda nuklon radiusi
    const rn = radius / Math.cbrt(A / 0.6);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < A; i++) {
      const rr = A === 1 ? 0 : (radius - rn) * Math.cbrt((i + 0.5) / A);
      const z = 1 - (2 * (i + 0.5)) / A;
      const s = Math.sqrt(Math.max(0, 1 - z * z));
      const ph = i * 2.399963229728653;
      pts.push(new THREE.Vector3(rr * s * Math.cos(ph), rr * z, rr * s * Math.sin(ph)));
    }
    // protonlarni bir tekis aralashtirish (deterministik)
    const isProton = Array.from({ length: A }, (_, i) => Math.floor(((i + 1) * protons) / A) > Math.floor((i * protons) / A));
    return { pts, isProton, rn };
  }, [A, protons, radius]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let pi = 0;
    let ni = 0;
    layout.pts.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      if (layout.isProton[i]) pRef.current?.setMatrixAt(pi++, m);
      else nRef.current?.setMatrixAt(ni++, m);
    });
    if (pRef.current) pRef.current.instanceMatrix.needsUpdate = true;
    if (nRef.current) nRef.current.instanceMatrix.needsUpdate = true;
  }, [layout]);

  const geo = useMemo(() => new THREE.SphereGeometry(layout.rn * 0.97, 18, 14), [layout.rn]);

  return (
    <group>
      {protons > 0 && (
        <instancedMesh key={'p' + A + protons} ref={pRef} args={[geo, undefined, protons]} visible={showProtons}>
          <meshStandardMaterial color={PROTON_COLOR} roughness={0.35} metalness={0.1} emissive={PROTON_COLOR} emissiveIntensity={0.15} />
        </instancedMesh>
      )}
      {neutrons > 0 && (
        <instancedMesh key={'n' + A + protons} ref={nRef} args={[geo, undefined, neutrons]} visible={showNeutrons}>
          <meshStandardMaterial color={NEUTRON_COLOR} roughness={0.45} metalness={0.05} />
        </instancedMesh>
      )}
    </group>
  );
}
