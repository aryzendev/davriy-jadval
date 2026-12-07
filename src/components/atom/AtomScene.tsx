import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Subshell } from '../../lib/electron';
import type { RealOrbital } from '../../lib/quantum/orbitals';
import { useOnScreen } from '../../lib/useOnScreen';
import { BohrModel, shellRadius } from './BohrModel';
import { Nucleus } from './Nucleus';
import { ElectronCloud, OrbitalSurface, SCENE_HALF, WaveSlice, type SlicePlane } from './QuantumViews';

export type AtomMode = 'bohr' | 'orbital' | 'cloud' | 'wave' | 'yadro';

export interface SceneState {
  mode: AtomMode;
  z: number;
  neutrons: number;
  sub: Subshell[];
  n: number;
  l: number;
  orbs: RealOrbital[];
  Zeff: number;
  half: number;
  visibleShells: boolean[];
  showSpin: boolean;
  showAxes: boolean;
  showNucleus: boolean;
  showProtons: boolean;
  showNeutrons: boolean;
  autoRotate: boolean;
  animate: boolean;
  enclose: number;
  opacity: number;
  wire: boolean;
  cloudCount: number;
  cloudPhase: boolean;
  plane: SlicePlane;
  height: boolean;
  dark: boolean;
  resetKey: number;
}

function Axes({ size, dark }: { size: number; dark: boolean }) {
  const c = dark ? '#8aa0c8' : '#475569';
  // fizik o‘qlar: x → X, y → −Z, z → Y
  const axes: Array<{ label: string; to: [number, number, number]; color: string }> = [
    { label: 'x', to: [size, 0, 0], color: '#ff7b7b' },
    { label: 'y', to: [0, 0, -size], color: '#7bff9a' },
    { label: 'z', to: [0, size, 0], color: '#7bb8ff' },
  ];
  return (
    <group>
      {axes.map((a) => (
        <group key={a.label}>
          <Line points={[[-a.to[0], -a.to[1], -a.to[2]], a.to]} color={a.color} lineWidth={1.2} transparent opacity={0.6} />
          <Html position={a.to} center zIndexRange={[10, 0]}>
            <span style={{ color: a.color, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, fontWeight: 600, textShadow: `0 0 6px ${c}` }}>
              {a.label}
            </span>
          </Html>
        </group>
      ))}
    </group>
  );
}

function CameraRig({ mode, resetKey, controls, d }: { mode: AtomMode; resetKey: number; controls: React.RefObject<OrbitControlsImpl>; d: number }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(d * 0.55, d * 0.35, d * 0.78);
    camera.lookAt(0, 0, 0);
    controls.current?.target.set(0, 0, 0);
    controls.current?.update();
  }, [mode, resetKey, camera, controls, d]);
  return null;
}

export function AtomScene({ s }: { s: SceneState }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const [viewRef, onScreen] = useOnScreen<HTMLCanvasElement>();
  const A = s.z + s.neutrons;
  const bohrMaxR = shellRadius(Math.max(0, s.visibleShells.length - 1));
  const quantum = s.mode === 'orbital' || s.mode === 'cloud' || s.mode === 'wave';
  const nucR = Math.max(1.2, 1.25 * Math.cbrt(A / 4));
  const camD = s.mode === 'yadro' ? 4.2 * nucR + 2 : s.mode === 'bohr' ? 2.3 * bohrMaxR + 3 : 14;

  return (
    <Canvas
      ref={viewRef}
      frameloop={onScreen ? 'always' : 'never'}
      camera={{ fov: 45, near: 0.05, far: 500, position: [8, 5, 11] }}
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ touchAction: 'none' }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 8]} intensity={1.4} />
      <directionalLight position={[-8, -4, -6]} intensity={0.5} color="#8da2ff" />
      <pointLight position={[0, 0, 0]} intensity={2} distance={6} color="#ffb4c0" />
      {s.dark && <Stars radius={120} depth={60} count={1800} factor={3} fade speed={0.4} />}

      <Suspense fallback={null}>
        {s.mode === 'yadro' && (
          <Nucleus protons={s.z} neutrons={s.neutrons} radius={nucR} showProtons={s.showProtons} showNeutrons={s.showNeutrons} />
        )}

        {s.mode === 'bohr' && (
          <>
            {s.showNucleus && <Nucleus protons={s.z} neutrons={s.neutrons} radius={Math.min(1.1, 0.35 + 0.12 * Math.cbrt(A))} />}
            <BohrModel sub={s.sub} visibleShells={s.visibleShells} showSpin={s.showSpin} animate={s.animate} />
          </>
        )}

        {quantum && s.showNucleus && (
          <mesh>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshBasicMaterial color="#ff5d73" />
          </mesh>
        )}

        {s.mode === 'orbital' &&
          s.orbs.map((o) => (
            <OrbitalSurface key={o.key} n={s.n} l={s.l} Z={s.Zeff} orb={o} half={s.half} enclose={s.enclose} opacity={s.opacity} wire={s.wire} N={s.orbs.length > 3 ? 48 : 60} />
          ))}
        {s.mode === 'cloud' &&
          s.orbs.map((o) => (
            <ElectronCloud
              key={o.key}
              n={s.n}
              l={s.l}
              Z={s.Zeff}
              orb={o}
              half={s.half}
              count={Math.round(s.cloudCount / s.orbs.length)}
              phase={s.cloudPhase}
              size={0.05}
            />
          ))}
        {s.mode === 'wave' && s.orbs[0] && <WaveSlice n={s.n} l={s.l} Z={s.Zeff} orb={s.orbs[0]} half={s.half} plane={s.plane} height={s.height} />}
      </Suspense>

      {s.showAxes && <Axes size={s.mode === 'bohr' ? bohrMaxR + 1 : s.mode === 'yadro' ? nucR + 1.5 : SCENE_HALF * 1.15} dark={s.dark} />}

      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={s.autoRotate}
        autoRotateSpeed={0.8}
        minDistance={2}
        maxDistance={60}
      />
      <CameraRig mode={s.mode} resetKey={s.resetKey} controls={controls} d={camD} />
    </Canvas>
  );
}
