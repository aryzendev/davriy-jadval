import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { orbitalGrid, psi, sampleCloud, type RealOrbital } from '../../lib/quantum/orbitals';

/** Sahnada orbital egallaydigan yarim o‘lcham (Three birliklarida). */
export const SCENE_HALF = 5;

export const PHASE_POS = '#ff8a5c';
export const PHASE_NEG = '#4da3ff';

interface OrbitalProps {
  n: number;
  l: number;
  Z: number;
  orb: RealOrbital;
  half: number; // a₀
}

/**
 * Isosirt: |ψ|² ≥ chegaraviy qiymat bo‘lgan soha chegarasi, u elektronni topish ehtimolining
 * berilgan ulushini (masalan 90 %) o‘z ichiga oladi. Rang — to‘lqin funksiyasi ishorasi (fazasi).
 */
export function OrbitalSurface({
  n,
  l,
  Z,
  orb,
  half,
  enclose,
  opacity,
  wire,
  N = 60,
}: OrbitalProps & { enclose: number; opacity: number; wire: boolean; N?: number }) {
  const meshes = useMemo(() => {
    const { vals, sq, thr } = orbitalGrid(n, l, Z, orb, N, half, enclose);
    const make = (sign: 1 | -1, color: string) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        roughness: 0.25,
        metalness: 0.05,
        clearcoat: 0.6,
        side: THREE.DoubleSide,
        wireframe: wire,
        depthWrite: opacity >= 1,
      });
      const mc = new MarchingCubes(N, mat, false, false, 160000);
      mc.isolation = thr;
      for (let i = 0; i < vals.length; i++) mc.field[i] = Math.sign(vals[i]) === sign ? sq[i] : 0;
      mc.update();
      mc.scale.setScalar(SCENE_HALF);
      return mc;
    };
    return [make(1, PHASE_POS), make(-1, PHASE_NEG)];
  }, [n, l, Z, orb, half, enclose, opacity, wire, N]);

  useEffect(
    () => () =>
      meshes.forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }),
    [meshes],
  );

  return (
    <group>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}

/** Elektron ehtimollik buluti: |ψ|² taqsimotidan tasodifiy tanlangan nuqtalar. */
export function ElectronCloud({ n, l, Z, orb, half, count, phase, size }: OrbitalProps & { count: number; phase: boolean; size: number }) {
  const geom = useMemo(() => {
    const { pos, sign } = sampleCloud(n, l, Z, orb, count, 12345 + n * 97 + l * 13);
    const k = SCENE_HALF / half;
    const p = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i++) p[i] = pos[i] * k;
    const col = new Float32Array(pos.length);
    const cp = new THREE.Color(PHASE_POS);
    const cn = new THREE.Color(PHASE_NEG);
    const cu = new THREE.Color('#7fe3ff');
    for (let i = 0; i < sign.length; i++) {
      const c = phase ? (sign[i] >= 0 ? cp : cn) : cu;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [n, l, Z, orb, half, count, phase]);

  useEffect(() => () => geom.dispose(), [geom]);

  return (
    <points geometry={geom}>
      <pointsMaterial size={size} vertexColors transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

export type SlicePlane = 'xz' | 'xy' | 'yz';

/**
 * To‘lqin funksiyasining tekislikdagi kesimi: ψ ning ishorasi va moduli rang bilan.
 * Fizik tekisliklar: xz — vertikal (z o‘qi yuqoriga), xy — gorizontal, yz — vertikal.
 */
export function WaveSlice({ n, l, Z, orb, half, plane, height }: OrbitalProps & { plane: SlicePlane; height: boolean }) {
  const RES = 220;
  const data = useMemo(() => {
    const vals = new Float32Array(RES * RES);
    let max = 0;
    for (let j = 0; j < RES; j++) {
      for (let i = 0; i < RES; i++) {
        const u = ((i + 0.5) / RES - 0.5) * 2 * half;
        const v = ((j + 0.5) / RES - 0.5) * 2 * half;
        let x = 0, y = 0, z = 0;
        if (plane === 'xz') { x = u; z = v; }
        else if (plane === 'xy') { x = u; y = v; }
        else { y = u; z = v; }
        const p = psi(n, l, Z, orb, x, y, z);
        vals[i + j * RES] = p;
        max = Math.max(max, Math.abs(p));
      }
    }
    return { vals, max: max || 1 };
  }, [n, l, Z, orb, half, plane]);

  const { texture, geometry } = useMemo(() => {
    const px = new Uint8Array(RES * RES * 4);
    const pos = new THREE.Color(PHASE_POS);
    const neg = new THREE.Color(PHASE_NEG);
    const bg = new THREE.Color('#0b1430');
    for (let i = 0; i < RES * RES; i++) {
      const t = data.vals[i] / data.max;
      const a = Math.sqrt(Math.abs(t)); // past qiymatlar ham ko‘rinishi uchun √
      const c = bg.clone().lerp(t >= 0 ? pos : neg, Math.min(1, a));
      px[i * 4] = c.r * 255;
      px[i * 4 + 1] = c.g * 255;
      px[i * 4 + 2] = c.b * 255;
      px[i * 4 + 3] = 235;
    }
    const tex = new THREE.DataTexture(px, RES, RES, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const g = new THREE.PlaneGeometry(SCENE_HALF * 2, SCENE_HALF * 2, height ? RES - 1 : 1, height ? RES - 1 : 1);
    if (height) {
      // balandlik — ψ qiymati (vizual masshtabda)
      const attr = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < attr.count; k++) {
        const i = k % RES;
        const j = RES - 1 - Math.floor(k / RES);
        attr.setZ(k, (data.vals[i + j * RES] / data.max) * 2.2);
      }
      g.computeVertexNormals();
    }
    return { texture: tex, geometry: g };
  }, [data, height]);

  useEffect(
    () => () => {
      texture.dispose();
      geometry.dispose();
    },
    [texture, geometry],
  );

  // PlaneGeometry XY tekislikda; fizik tekislikka moslab buriladi (z fizik = Y three, y fizik = −Z three)
  const rotation: [number, number, number] = plane === 'xz' ? [0, 0, 0] : plane === 'xy' ? [-Math.PI / 2, 0, 0] : [0, Math.PI / 2, 0];

  return (
    <mesh geometry={geometry} rotation={rotation}>
      <meshStandardMaterial map={texture} side={THREE.DoubleSide} transparent roughness={0.6} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.35} />
    </mesh>
  );
}
