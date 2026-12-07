import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { fmt } from '../../lib/format';
import type { V3 } from '../../lib/crystal';
import { CUBIC_BASIS, KB, eigSym, tb2d, type CubicType } from '../../lib/solid';
import type { SceneId } from '../../data/solidTopics';
import { BZScene, Controls, EwaldScene, Label, Range, Seg, Stage, Surface, type SurfaceSpec } from './Scenes1';

type Cx = [number, number];
const cmul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a: Cx, b: Cx): Cx => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};

/** Ikki atomli zanjirning ko‘ndalang normal modasi (Kittel tenglamalari bo‘yicha xos vektor). */
function ChainAtoms({ M1, M2, q, optical }: { M1: number; M2: number; q: number; optical: boolean }) {
  const N = 12;
  const a = 0.9;
  const C = 1;
  const s = 1 / M1 + 1 / M2;
  const qa = q * Math.PI;
  const disc = Math.sqrt(Math.max(0, s * s - (4 * Math.sin(qa / 2) ** 2) / (M1 * M2)));
  const w2 = C * (optical ? s + disc : s - disc);
  const wMax = Math.sqrt(2 * C * s);
  // v/u nisbati — maxraji kattaroq bo‘lgan tenglamadan
  const den1: Cx = [C * (1 + Math.cos(qa)), -C * Math.sin(qa)];
  const den2 = 2 * C - M2 * w2;
  const r: Cx = Math.hypot(den1[0], den1[1]) > Math.abs(den2) ? cdiv([2 * C - M1 * w2, 0], den1) : cdiv([C * (1 + Math.cos(qa)), C * Math.sin(qa)], [den2, 0]);
  const rAbs = Math.hypot(r[0], r[1]);
  const amp = 0.45 / Math.max(1, rAbs);
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const x0 = -((N - 0.5) * a) / 2;
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const wt = (Math.sqrt(w2) / wMax) * 2 * Math.PI * 0.7 * t;
    for (let n = 0; n < N; n++) {
      const ph: Cx = [Math.cos(qa * n - wt), Math.sin(qa * n - wt)];
      const u = amp * ph[0];
      const v = amp * cmul(r, ph)[0];
      const m1 = refs.current[2 * n];
      const m2 = refs.current[2 * n + 1];
      if (m1) m1.position.y = u;
      if (m2) m2.position.y = v;
    }
  });
  return (
    <group>
      <Line points={[[x0 - 0.3, 0, 0], [-x0 + 0.3, 0, 0]]} color="#8b9cc8" lineWidth={1} dashed dashSize={0.1} gapSize={0.08} />
      {Array.from({ length: N }, (_, n) => (
        <group key={n}>
          <mesh ref={(m) => (refs.current[2 * n] = m)} position={[x0 + n * a, 0, 0]}>
            <sphereGeometry args={[0.13 * Math.cbrt(M1), 20, 14]} />
            <meshStandardMaterial color="#4dabf7" />
          </mesh>
          <mesh ref={(m) => (refs.current[2 * n + 1] = m)} position={[x0 + n * a + a / 2, 0, 0]}>
            <sphereGeometry args={[0.13 * Math.cbrt(M2), 20, 14]} />
            <meshStandardMaterial color="#ff922b" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ChainScene() {
  const [M1, setM1] = useState(1);
  const [M2, setM2] = useState(2.5);
  const [q, setQ] = useState(0.2);
  const [optical, setOptical] = useState(false);
  return (
    <div>
      <Stage cam={[0, 1.2, 9]} h={300}>
        <ChainAtoms M1={M1} M2={M2} q={q} optical={optical} />
      </Stage>
      <Controls>
        <Seg<number>
          opts={[
            [0, 'Akustik tarmoq'],
            [1, 'Optik tarmoq'],
          ]}
          v={optical ? 1 : 0}
          set={(x) => setOptical(x === 1)}
        />
        <Range label="To‘lqin soni qa/π" v={q} set={setQ} min={0} max={1} step={0.01} text={fmt(q, 2)} />
        <Range label="M₁ (ko‘k)" v={M1} set={setM1} min={0.5} max={4} step={0.1} />
        <Range label="M₂ (to‘q sariq)" v={M2} set={setM2} min={0.5} max={4} step={0.1} />
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Ko‘ndalang tebranish (vizual aniqlik uchun). Amplitudalar va fazalar harakat tenglamalarining xos vektoridan olingan; chastota nisbiy masshtabda. q → 0 da
        akustik modada ikkala atom bir fazada, optik modada qarama-qarshi fazada harakatlanadi.
      </p>
    </div>
  );
}
/** Blox funksiyasi ψ_k(x) = e^{ikx}·u(x): x — o‘q bo‘ylab, Re ψ — vertikal, Im ψ — chuqurlik. */
export function BlochScene() {
  const [k, setK] = useState(0.25); // π/a birligida
  const [A, setA] = useState(0.5);
  const cells = 6;
  const L = 7; // sahnadagi uzunlik
  const a = L / cells;
  const pts = useMemo(() => {
    const out: Array<[number, number, number]> = [];
    const env: Array<[number, number, number]> = [];
    for (let i = 0; i <= 600; i++) {
      const x = (i / 600) * L;
      const u = (1 + A * Math.cos((2 * Math.PI * x) / a)) / (1 + A);
      const ph = (k * Math.PI * x) / a;
      out.push([x - L / 2, 1.1 * u * Math.cos(ph), -1.1 * u * Math.sin(ph)]);
      env.push([x - L / 2, 1.1 * u, 0]);
    }
    return { out, env };
  }, [k, A, a]);
  return (
    <div>
      <Stage cam={[1.5, 2.2, 7.5]} h={320}>
        <Line points={[[-L / 2 - 0.3, 0, 0], [L / 2 + 0.3, 0, 0]]} color="#8b9cc8" lineWidth={1} />
        {Array.from({ length: cells + 1 }, (_, i) => (
          <mesh key={i} position={[-L / 2 + i * a, 0, 0]}>
            <sphereGeometry args={[0.07, 14, 10]} />
            <meshStandardMaterial color="#ffd43b" emissive="#7a5a00" />
          </mesh>
        ))}
        <Line points={pts.out} color="#22d3ee" lineWidth={2.5} />
        <Line points={pts.env} color="#b197fc" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
        <Label p={[L / 2 + 0.55, 0, 0]}>x</Label>
        <Label p={[-L / 2, 1.5, 0]} color="#22d3ee">Re ψ</Label>
        <Label p={[-L / 2, 0, -1.5]} color="#22d3ee">Im ψ</Label>
      </Stage>
      <Controls>
        <Range label="To‘lqin vektori k, π/a" v={k} set={setK} min={-1} max={1} step={0.01} text={fmt(k, 2)} />
        <Range label="Davriy modulyatsiya u(x)" v={A} set={setA} min={0} max={0.9} step={0.05} text={fmt(A, 2)} />
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Sariq nuqtalar — panjara tugunlari. Spiral — ψ_k(x) ning kompleks tekislikdagi ko‘rinishi; binafsha uzuq chiziq — davriy qism |u(x)| (har bir yacheykada takrorlanadi). u(x) bu yerda
        sxematik tanlangan (1 + A·cos 2πx/a), real kristallda u Shredinger tenglamasini yechish orqali topiladi. k = ±1 (zona chegarasi) da qo‘shni yacheykalar fazasi π ga farq qiladi.
      </p>
    </div>
  );
}

/** Drude modeli: elektronlar issiqlik harakati + maydon bo‘ylab dreyf, tasodifiy to‘qnashuvlar (o‘rtacha vaqt τ). */
function DrudeGas({ E, tau, running }: { E: number; tau: number; running: boolean }) {
  const N = 140;
  const W = 3.4;
  const H = 1.6;
  const ref = useRef<THREE.InstancedMesh>(null);
  const st = useMemo(() => {
    const p = new Float32Array(N * 3);
    const v = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      p[3 * i] = (Math.random() * 2 - 1) * W;
      p[3 * i + 1] = (Math.random() * 2 - 1) * H;
      p[3 * i + 2] = (Math.random() * 2 - 1) * H;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      v[3 * i] = Math.sin(ph) * Math.cos(th);
      v[3 * i + 1] = Math.sin(ph) * Math.sin(th);
      v[3 * i + 2] = Math.cos(ph);
    }
    return { p, v };
  }, []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const flash = useRef(new Float32Array(N));
  const col = useMemo(() => new THREE.Color(), []);
  useFrame((_, dtRaw) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = running ? Math.min(dtRaw, 0.05) : 0;
    const { p, v } = st;
    const vth = 1.6;
    for (let i = 0; i < N; i++) {
      // elektron zaryadi manfiy: tezlanish maydonga qarshi (−x)
      v[3 * i] -= E * dt;
      if (Math.random() < dt / tau) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        v[3 * i] = Math.sin(ph) * Math.cos(th);
        v[3 * i + 1] = Math.sin(ph) * Math.sin(th);
        v[3 * i + 2] = Math.cos(ph);
        flash.current[i] = 0.25;
      }
      for (let c = 0; c < 3; c++) p[3 * i + c] += v[3 * i + c] * vth * dt;
      if (p[3 * i] < -W) p[3 * i] += 2 * W;
      if (p[3 * i] > W) p[3 * i] -= 2 * W;
      for (const c of [1, 2]) {
        if (Math.abs(p[3 * i + c]) > H) {
          p[3 * i + c] = Math.sign(p[3 * i + c]) * H;
          v[3 * i + c] *= -1;
        }
      }
      flash.current[i] = Math.max(0, flash.current[i] - dt);
      m4.makeTranslation(p[3 * i], p[3 * i + 1], p[3 * i + 2]);
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, flash.current[i] > 0 ? col.set('#ff6b6b') : col.set('#4dd4ff'));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial />
      </instancedMesh>
      <mesh>
        <boxGeometry args={[2 * W, 2 * H, 2 * H]} />
        <meshBasicMaterial color="#5b7bd5" wireframe transparent opacity={0.18} />
      </mesh>
      {E > 0 && (
        <group>
          <Line points={[[-W, H + 0.45, 0], [W, H + 0.45, 0]]} color="#ffd43b" lineWidth={2} />
          <Line points={[[W - 0.3, H + 0.6, 0], [W, H + 0.45, 0], [W - 0.3, H + 0.3, 0]]} color="#ffd43b" lineWidth={2} />
          <Label p={[0, H + 0.75, 0]} color="#ffd43b">E</Label>
        </group>
      )}
    </group>
  );
}

export function DrudeScene() {
  const [E, setE] = useState(0.6);
  const [tau, setTau] = useState(0.8);
  const [run, setRun] = useState(true);
  return (
    <div>
      <Stage cam={[0, 2, 8]} h={320}>
        <DrudeGas E={E} tau={tau} running={run} />
      </Stage>
      <Controls>
        <Range label="Elektr maydon E (nisbiy)" v={E} set={setE} min={0} max={2} step={0.05} text={fmt(E, 2)} />
        <Range label="Relaksatsiya vaqti τ (nisbiy)" v={tau} set={setTau} min={0.1} max={2} step={0.05} text={fmt(tau, 2)} />
        <div>
          <button className="btn px-3 py-1 text-xs" onClick={() => setRun((r) => !r)}>
            {run ? 'To‘xtatish' : 'Davom ettirish'}
          </button>
        </div>
        <div className="font-mono text-xs">
          Dreyf tezligi v_d = eEτ/m ∝ {fmt(E * tau, 2)} (nisbiy)
        </div>
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Sifatiy animatsiya: tezliklar nisbiy birliklarda. Qizil chaqnash — to‘qnashuv (tezlik yo‘nalishi tasodifan yangilanadi). Elektronlar manfiy zaryadli bo‘lgani uchun maydonga
        qarshi dreyf qiladi. Real metallarda v_d (~mm/s) issiqlik/Fermi tezligidan (~10⁶ m/s) ko‘p tartibga kichik — bu yerda ko‘rinarli bo‘lishi uchun kattalashtirilgan.
      </p>
    </div>
  );
}
/** Bitta spin — strelka (silindr + konus). dir — three.js koordinatalarida birlik vektor. */
function Arrow({ pos, dir, color, len = 0.55 }: { pos: [number, number, number]; dir: THREE.Vector3; color: string; len?: number }) {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), [dir]);
  return (
    <group position={pos} quaternion={q}>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, len, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, len / 2 + 0.07, 0]}>
        <coneGeometry args={[0.09, 0.16, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

type Order = 'ferro' | 'antiferro' | 'ferri' | 'para';

export function SpinOrderScene() {
  const [ord, setOrd] = useState<Order>('ferro');
  const [B, setB] = useState(0);
  const [seed, setSeed] = useState(1);
  const n = 4;
  const spins = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const out: Array<{ p: [number, number, number]; d: THREE.Vector3; c: string; l: number }> = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++) {
          const p: [number, number, number] = [(i - 1.5) * 0.9, (k - 1.5) * 0.9, (j - 1.5) * 0.9];
          const odd = (i + j + k) % 2 === 1;
          let d = new THREE.Vector3(0, 1, 0);
          let c = '#4dabf7';
          let l = 0.55;
          if (ord === 'antiferro' && odd) {
            d = new THREE.Vector3(0, -1, 0);
            c = '#ff922b';
          }
          if (ord === 'ferri' && odd) {
            d = new THREE.Vector3(0, -1, 0);
            c = '#ff922b';
            l = 0.32;
          }
          if (ord === 'para') {
            // tasodifiy yo‘nalish, tashqi maydon B bo‘yicha qisman tartiblanish (sifatiy)
            const th = rnd() * Math.PI * 2;
            const cz = Math.min(1, -1 + 2 * rnd() + B * 0.9);
            const r = Math.sqrt(Math.max(0, 1 - cz * cz));
            d = new THREE.Vector3(r * Math.cos(th), cz, r * Math.sin(th));
            c = '#b197fc';
          }
          out.push({ p, d, c, l });
        }
    return out;
  }, [ord, B, seed]);
  const M = useMemo(() => {
    const s = spins.reduce((acc, x) => acc + x.d.y * x.l, 0);
    return s / (spins.length * 0.55);
  }, [spins]);
  return (
    <div>
      <Stage cam={[4.5, 3.2, 5.5]} h={340}>
        {spins.map((s, i) => (
          <Arrow key={i} pos={s.p} dir={s.d} color={s.c} len={s.l} />
        ))}
      </Stage>
      <Controls>
        <Seg<Order>
          opts={[
            ['ferro', 'Ferromagnit'],
            ['antiferro', 'Antiferromagnit'],
            ['ferri', 'Ferrimagnit'],
            ['para', 'Paramagnit'],
          ]}
          v={ord}
          set={setOrd}
        />
        <div className="font-mono text-xs">Nisbiy magnitlanish M/Mₛ = {fmt(M, 2)}</div>
        {ord === 'para' && (
          <>
            <Range label="Tashqi maydon μB/kT (sifatiy)" v={B} set={setB} min={0} max={2} step={0.05} text={fmt(B, 2)} />
            <div>
              <button className="btn px-3 py-1 text-xs" onClick={() => setSeed((x) => x + 1)}>
                Yangi tasodifiy holat
              </button>
            </div>
          </>
        )}
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Sxematik kub panjara (4×4×4 spin). Real magnit strukturalar (masalan, Fe — OMK ferromagnit, MnO — antiferromagnit, Fe₃O₄ — ferrimagnit) murakkabroq; bu yerda faqat tartib
        turlari taqqoslanadi.
      </p>
    </div>
  );
}

/** Vektor modeli: L va S umumiy J atrofida pretsessiya qiladi (LS bog‘lanish). */
function SocVectors({ l, s, jSign }: { l: number; s: number; jSign: 1 | -1 }) {
  const j = l + jSign * s;
  const Lm = Math.sqrt(l * (l + 1));
  const Sm = Math.sqrt(s * (s + 1));
  const Jm = Math.sqrt(Math.max(0, j * (j + 1)));
  // L va J orasidagi burchak: cos = (J² + L² − S²)/(2JL)
  const cosL = Jm > 0 && Lm > 0 ? (Jm * Jm + Lm * Lm - Sm * Sm) / (2 * Jm * Lm) : 1;
  const thL = Math.acos(Math.max(-1, Math.min(1, cosL)));
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.9;
  });
  const sc = 1.1;
  const Lv = new THREE.Vector3(Lm * Math.sin(thL), Lm * Math.cos(thL), 0).multiplyScalar(sc);
  const Jv = new THREE.Vector3(0, Jm * sc, 0);
  const Sv = Jv.clone().sub(Lv);
  const tip = (v: THREE.Vector3): [number, number, number] => [v.x, v.y, v.z];
  return (
    <group position={[0, -1.4, 0]}>
      <Line points={[[0, 0, 0], tip(Jv)]} color="#ffd43b" lineWidth={3.5} />
      <Label p={[0.25, Jv.y + 0.25, 0]} color="#ffd43b">J</Label>
      <group ref={g}>
        <Line points={[[0, 0, 0], tip(Lv)]} color="#4dabf7" lineWidth={3} />
        <Line points={[tip(Lv), tip(Jv)]} color="#ff6b6b" lineWidth={3} />
        <Label p={tip(Lv.clone().multiplyScalar(0.55))} color="#4dabf7">L</Label>
        <Label p={tip(Lv.clone().add(Sv.clone().multiplyScalar(0.5)))} color="#ff6b6b">S</Label>
      </group>
      <mesh position={[0, Lv.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[Math.abs(Lv.x), 0.01, 6, 64]} />
        <meshBasicMaterial color="#4dabf7" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

export function SocScene() {
  const [l, setL] = useState(1);
  const [jSign, setJSign] = useState<1 | -1>(1);
  const s = 0.5;
  const j = l + jSign * s;
  const LS = (j * (j + 1) - l * (l + 1) - s * (s + 1)) / 2;
  return (
    <div>
      <Stage cam={[3.5, 2, 4.5]} h={320}>
        <SocVectors l={l} s={s} jSign={l === 0 ? 1 : jSign} />
      </Stage>
      <Controls>
        <Seg<number>
          opts={[
            [0, 's (l = 0)'],
            [1, 'p (l = 1)'],
            [2, 'd (l = 2)'],
          ]}
          v={l}
          set={setL}
        />
        <Seg<number>
          opts={[
            [1, 'j = l + 1/2'],
            [-1, 'j = l − 1/2'],
          ]}
          v={l === 0 ? 1 : jSign}
          set={(x) => setJSign(x as 1 | -1)}
        />
        <div className="font-mono text-xs">
          j = {fmt(l === 0 ? 0.5 : j, 1)} · ⟨L·S⟩/ħ² = {fmt(l === 0 ? 0 : LS, 2)}
        </div>
      </Controls>
      <p className="mt-2 text-xs text-muted">
        Klassik vektor modeli (sifatiy): |L| = ħ√(l(l+1)), |S| = ħ√(s(s+1)). Spin-orbital energiya ΔE ∝ ⟨L·S⟩ = [j(j+1) − l(l+1) − s(s+1)]ħ²/2; l = 0 da bo‘linish yo‘q.
      </p>
    </div>
  );
}
/**
 * Meyssner effekti: ideal diamagnit shar (χ = −1) atrofidagi B maydon chiziqlari.
 * Oqim funksiyasi ψ ∝ ρ²(1 − R³/r³) — bir jinsli maydon + dipol (aniq magnitostatik yechim).
 */
function fieldLines(R: number, sc: boolean) {
  const lines: Array<Array<[number, number, number]>> = [];
  const rho0s = [0.35, 0.7, 1.05, 1.4, 1.8];
  const nPhi = 6;
  for (const r0 of rho0s)
    for (let a = 0; a < nPhi; a++) {
      const phi = (a / nPhi) * Math.PI * 2;
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i <= 90; i++) {
        const z = -3 + (6 * i) / 90;
        let rho = r0;
        if (sc) {
          const f = (r: number) => r * r * (1 - R ** 3 / Math.pow(r * r + z * z, 1.5)) - r0 * r0;
          let lo = Math.sqrt(Math.max(0, R * R - z * z)) + 1e-6;
          let hi = r0 + 3;
          for (let it = 0; it < 50; it++) {
            const m = (lo + hi) / 2;
            if (f(m) > 0) hi = m;
            else lo = m;
          }
          rho = (lo + hi) / 2;
        }
        pts.push([rho * Math.cos(phi), z, rho * Math.sin(phi)]);
      }
      lines.push(pts);
    }
  return lines;
}

export function MeissnerScene() {
  const [T, setT] = useState(0.5); // T/Tc
  const sc = T < 1;
  const R = 1;
  const lines = useMemo(() => fieldLines(R, sc), [sc]);
  return (
    <div>
      <Stage cam={[4.2, 1.6, 4.2]} h={340}>
        <mesh>
          <sphereGeometry args={[R, 40, 28]} />
          <meshStandardMaterial color={sc ? '#22d3ee' : '#8b93c9'} emissive={sc ? '#0b4a5a' : '#000000'} transparent opacity={0.75} />
        </mesh>
        {lines.map((p, i) => (
          <Line key={i} points={p} color="#ffd43b" lineWidth={1.2} transparent opacity={0.85} />
        ))}
        <Label p={[0, 3.3, 0]} color="#ffd43b">B</Label>
      </Stage>
      <Controls>
        <Range label="Harorat T / Tc" v={T} set={setT} min={0.05} max={1.5} step={0.01} text={fmt(T, 2)} />
        <div className="font-mono text-xs">{sc ? 'O‘ta o‘tkazuvchan holat: B = 0 (ichkarida)' : 'Normal holat: B maydon namunadan o‘tadi'}</div>
      </Controls>
      <p className="mt-2 text-xs text-muted">
        I tur o‘ta o‘tkazgich, maydon Hc(T) dan kichik deb olingan; London kirish chuqurligi (~10–100 nm) shar o‘lchamiga nisbatan hisobga olinmagan. Maydon chiziqlari ideal diamagnit shar
        uchun aniq magnitostatik yechimdan chizilgan.
      </p>
    </div>
  );
}

/** Kub yacheyka (sc/oMk/yMk/olmos) — panjara mavzusi uchun. */
const CUBE_EDGES: Array<[[number, number, number], [number, number, number]]> = (() => {
  const e: Array<[[number, number, number], [number, number, number]]> = [];
  const c = [0, 1];
  for (const a of c) for (const b of c) {
    e.push([[0, a, b], [1, a, b]]);
    e.push([[a, 0, b], [a, 1, b]]);
    e.push([[a, b, 0], [a, b, 1]]);
  }
  return e;
})();
const CUBE_TYPES: Array<[CubicType, string]> = [
  ['sc', 'Oddiy kub'],
  ['bcc', 'Hajmiy markazlashgan'],
  ['fcc', 'Yoqlari markazlashgan'],
  ['diamond', 'Olmos'],
];
const S3 = 2.2; // yacheyka sahnadagi o‘lchami
const P3 = (f: [number, number, number] | V3): [number, number, number] => [(f[0] - 0.5) * S3, (f[2] - 0.5) * S3, -(f[1] - 0.5) * S3];

function cubeAtoms(type: CubicType) {
  const out: V3[] = [];
  const seen = new Set<string>();
  for (const b of CUBIC_BASIS[type])
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const f: V3 = [b[0] + i, b[1] + j, b[2] + k];
          if (f.some((x) => x < -1e-6 || x > 1 + 1e-6)) continue;
          const key = f.map((x) => x.toFixed(3)).join(',');
          if (!seen.has(key)) {
            seen.add(key);
            out.push(f);
          }
        }
  return out;
}

function CubeFrame() {
  return (
    <>
      {CUBE_EDGES.map((e, i) => (
        <Line key={i} points={[P3(e[0]), P3(e[1])]} color="#8b9cc8" lineWidth={1.2} />
      ))}
      <Label p={P3([1.18, 0, 0])} color="#ff8787">x</Label>
      <Label p={P3([0, 1.18, 0])} color="#69db7c">y</Label>
      <Label p={P3([0, 0, 1.18])} color="#74c0fc">z</Label>
    </>
  );
}
const PACK: Record<CubicType, { r: number; f: string; z: number }> = {
  sc: { r: 0.5, f: 'π/6 ≈ 0,524', z: 6 },
  bcc: { r: Math.sqrt(3) / 4, f: '√3π/8 ≈ 0,680', z: 8 },
  fcc: { r: Math.sqrt(2) / 4, f: '√2π/6 ≈ 0,740', z: 12 },
  diamond: { r: Math.sqrt(3) / 8, f: '√3π/16 ≈ 0,340', z: 4 },
};

export function CrystalCellScene() {
  const [type, setType] = useState<CubicType>('fcc');
  const [hard, setHard] = useState(false);
  const atoms = useMemo(() => cubeAtoms(type), [type]);
  const bonds = useMemo(() => {
    if (type !== 'diamond') return [];
    const out: Array<[V3, V3]> = [];
    const d0 = Math.sqrt(3) / 4;
    for (let i = 0; i < atoms.length; i++)
      for (let j = i + 1; j < atoms.length; j++) {
        const a = atoms[i];
        const b = atoms[j];
        if (Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - d0) < 1e-3) out.push([a, b]);
      }
    return out;
  }, [atoms, type]);
  const pk = PACK[type];
  return (
    <div>
      <Stage cam={[3.6, 2.6, 4.2]} h={340}>
        <CubeFrame />
        {atoms.map((f, i) => (
          <mesh key={i} position={P3(f)}>
            <sphereGeometry args={[hard ? pk.r * S3 : 0.13, 28, 20]} />
            <meshStandardMaterial color={type === 'diamond' && f.some((x) => Math.abs(x % 0.5 - 0.25) < 1e-6) ? '#ffa94d' : '#4dabf7'} transparent={hard} opacity={hard ? 0.55 : 1} />
          </mesh>
        ))}
        {bonds.map(([a, b], i) => (
          <Line key={'b' + i} points={[P3(a), P3(b)]} color="#e9ecef" lineWidth={2} />
        ))}
      </Stage>
      <Controls>
        <Seg<CubicType> opts={CUBE_TYPES} v={type} set={setType} />
        <Seg<number>
          opts={[
            [0, 'Kichik sharlar'],
            [1, 'Qattiq sharlar modeli'],
          ]}
          v={hard ? 1 : 0}
          set={(x) => setHard(x === 1)}
        />
        <div className="font-mono text-xs">
          Koordinatsion son: {pk.z} · To‘ldirish koeffitsienti: {pk.f}
        </div>
        <div className="font-mono text-xs">Yacheykadagi atomlar: {CUBIC_BASIS[type].length}</div>
      </Controls>
    </div>
  );
}

/** Kub yacheyka bilan hx + ky + lz = m tekislikning kesishish ko‘pburchagi (kasr koordinatalarda). */
function cubePlane(h: number, k: number, l: number, m: number): V3[] {
  const pts: V3[] = [];
  for (const [p, q] of CUBE_EDGES) {
    const fp = h * p[0] + k * p[1] + l * p[2] - m;
    const fq = h * q[0] + k * q[1] + l * q[2] - m;
    if (Math.abs(fp) < 1e-9) pts.push([p[0], p[1], p[2]]);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      pts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]);
    }
  }
  const uniq: V3[] = [];
  for (const p of pts) if (!uniq.some((u) => Math.hypot(u[0] - p[0], u[1] - p[1], u[2] - p[2]) < 1e-6)) uniq.push(p);
  if (uniq.length < 3) return [];
  const c: V3 = [0, 0, 0];
  for (const p of uniq) for (let i = 0; i < 3; i++) c[i] += p[i] / uniq.length;
  const n = new THREE.Vector3(h, k, l).normalize();
  const e1 = new THREE.Vector3(uniq[0][0] - c[0], uniq[0][1] - c[1], uniq[0][2] - c[2]).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1);
  return uniq
    .map((p) => {
      const v = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
      return { p, a: Math.atan2(v.dot(e2), v.dot(e1)) };
    })
    .sort((x, y) => x.a - y.a)
    .map((x) => x.p);
}

function PlaneMesh({ poly, color }: { poly: V3[]; color: string }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v: number[] = [];
    for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) v.push(...P3(p));
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, [poly]);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={[...poly, poly[0]].map(P3)} color={color} lineWidth={2} />
    </group>
  );
}
const IntIn = ({ v, set, name }: { v: number; set: (x: number) => void; name: string }) => (
  <label className="flex items-center gap-1 font-mono">
    {name}
    <input type="number" min={-3} max={3} value={v} onChange={(e) => set(Math.max(-3, Math.min(3, Math.round(Number(e.target.value) || 0))))} className="w-14 rounded-md border border-line bg-bg2 px-2 py-1" />
  </label>
);
const bar = (x: number) => (x < 0 ? `${-x}̅` : String(x));

export function MillerScene() {
  const [h, setH] = useState(1);
  const [k, setK] = useState(1);
  const [l, setL] = useState(1);
  const [all, setAll] = useState(false);
  const zero = h === 0 && k === 0 && l === 0;
  const planes = useMemo(() => {
    if (zero) return [] as V3[][];
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
      const v = h * x + k * y + l * z;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const out: V3[][] = [];
    // eng yaqin, koordinata boshidan o‘tmaydigan tekislik: m = 1 (yoki −1)
    const ms: number[] = [];
    if (all) for (let m = Math.ceil(lo); m <= Math.floor(hi); m++) ms.push(m);
    else ms.push(hi >= 1 ? 1 : -1);
    for (const m of ms) {
      const p = cubePlane(h, k, l, m);
      if (p.length >= 3) out.push(p);
    }
    return out;
  }, [h, k, l, all, zero]);
  const s = h * h + k * k + l * l;
  const icpt = (x: number) => (x === 0 ? '∞' : fmt(1 / x, 2));
  return (
    <div>
      <Stage cam={[3.6, 2.6, 4.2]} h={340}>
        <CubeFrame />
        {planes.map((p, i) => (
          <PlaneMesh key={i + '-' + h + k + l} poly={p} color={['#22d3ee', '#b197fc', '#ffd43b', '#69db7c', '#ff8787', '#74c0fc', '#f783ac'][i % 7]} />
        ))}
      </Stage>
      <Controls>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <IntIn name="h" v={h} set={setH} />
          <IntIn name="k" v={k} set={setK} />
          <IntIn name="l" v={l} set={setL} />
        </div>
        <Seg<number>
          opts={[
            [0, 'Bitta tekislik'],
            [1, 'Yacheykadagi barcha tekisliklar'],
          ]}
          v={all ? 1 : 0}
          set={(x) => setAll(x === 1)}
        />
        <div className="font-mono text-xs">
          {zero ? (
            'Miller indekslari bir vaqtda nolga teng bo‘lishi mumkin emas'
          ) : (
            <>
              ({bar(h)}
              {bar(k)}
              {bar(l)}) · o‘qlarni kesish: {icpt(h)}a, {icpt(k)}a, {icpt(l)}a · d = a/√{s} = {fmt(1 / Math.sqrt(s), 3)}·a
            </>
          )}
        </div>
      </Controls>
    </div>
  );
}

/* ---------- Sirt (z = f(x, y)) sahnalari ---------- */

const fdSpec: SurfaceSpec = {
  fn: (x, y) => 1 / (1 + Math.exp(x / (KB * Math.max(y, 1)))),
  xr: [-0.4, 0.4],
  yr: [0, 1200],
  zr: [0, 1],
  labels: ['E − μ, eV', 'T, K', 'f(E)'],
  ticks: { x: ['−0,4', '0', '0,4'], y: ['0', '600', '1200'] },
};
const beSpec: SurfaceSpec = {
  fn: (x, y) => Math.min(5, 1 / Math.expm1(x / (KB * Math.max(y, 1)))),
  xr: [0.005, 0.2],
  yr: [20, 1200],
  zr: [0, 5],
  labels: ['E − μ, eV', 'T, K', 'n(E) (≤ 5 kesilgan)'],
  ticks: { x: ['0,005', '0,1', '0,2'], y: ['20', '600', '1200'] },
};
const P = Math.PI;
const kTicks = ['−π/a', '0', 'π/a'];

function tbSpec(tp: number): SurfaceSpec {
  return {
    fn: (x, y) => tb2d(x, y, 1, tp),
    xr: [-P, P],
    yr: [-P, P],
    zr: [-4 - 4 * Math.abs(tp), 4 + 4 * Math.abs(tp)],
    labels: ['kₓ', 'k_y', 'E / t'],
    ticks: { x: kTicks, y: kTicks },
  };
}
/**
 * Kvadrat panjara, erkin elektronga yaqin model: 9 ta tekis to‘lqin (G ∈ {−1,0,1}², 2π/a birligida),
 * V(G) = U eng yaqin G lar uchun. k — π/a birligida, E — E₀ = ħ²π²/(2ma²) birligida.
 */
function nfe2d(kx: number, ky: number, U: number, band: number) {
  const G: Array<[number, number]> = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) G.push([i, j]);
  const H = G.map((g, a) =>
    G.map((g2, b) => {
      if (a === b) return (kx + 2 * g[0]) ** 2 + (ky + 2 * g[1]) ** 2;
      const d = Math.abs(g[0] - g2[0]) + Math.abs(g[1] - g2[1]);
      return d === 1 && (g[0] === g2[0] || g[1] === g2[1]) ? U : 0;
    }),
  );
  return eigSym(H)[band];
}

function SurfaceScene({ spec, children, note }: { spec: SurfaceSpec; children?: ReactNode; note: string }) {
  return (
    <div>
      <Stage cam={[4.6, 3.6, 5.2]} h={360}>
        <Surface spec={spec} />
      </Stage>
      {children && <Controls>{children}</Controls>}
      <p className="mt-2 text-xs text-muted">{note}</p>
    </div>
  );
}

export function SurfFD() {
  return <SurfaceScene spec={fdSpec} note="f(E, T) = 1/(e^{(E−μ)/kT} + 1). T → 0 da pog‘ona funksiyasi; harorat oshishi bilan μ atrofidagi ~4kT kenglikdagi soha yumshaydi. μ ning haroratga bog‘liqligi hisobga olinmagan." />;
}
export function SurfBE() {
  return <SurfaceScene spec={beSpec} note="n(E, T) = 1/(e^{(E−μ)/kT} − 1), μ = 0 (fotonlar, fononlar). E − μ → 0 da n cheksiz o‘sadi — grafikda 5 dan yuqori qiymatlar kesilgan." />;
}

export function SurfTB() {
  const [tp, setTp] = useState(0);
  const spec = useMemo(() => tbSpec(tp), [tp]);
  return (
    <SurfaceScene spec={spec} note="Kvadrat panjara, kuchli bog‘lanish: E(k) = −2t(cos kₓa + cos k_ya) − 4t′cos kₓa·cos k_ya. Zona kengligi 8t (t′ = 0). Model — ilmiy sxema, aniq material emas.">
      <Range label="Ikkinchi qo‘shni sakrash t′/t" v={tp} set={setTp} min={-0.4} max={0.4} step={0.02} text={fmt(tp, 2)} />
    </SurfaceScene>
  );
}

export function SurfNFE() {
  const [U, setU] = useState(0.3);
  const [band, setBand] = useState(0);
  const spec = useMemo<SurfaceSpec>(
    () => ({
      fn: (x, y) => nfe2d(x, y, U, band),
      xr: [-1, 1],
      yr: [-1, 1],
      zr: band === 0 ? [-1.2, 2.2] : [0.5, 4.5],
      labels: ['kₓ', 'k_y', 'E / E₀'],
      ticks: { x: kTicks, y: kTicks },
      N: 48,
    }),
    [U, band],
  );
  return (
    <SurfaceScene spec={spec} note="9 ta tekis to‘lqin bazisidagi markaziy tenglama (son yechim). U = 0 da erkin elektron paraboloidi; U ≠ 0 da Brillyuen zonasi chegarasida tirqish ochiladi. Model potensiali sxematik.">
      <Range label="Potensial U / E₀" v={U} set={setU} min={0} max={1} step={0.05} text={fmt(U, 2)} />
      <Seg<number>
        opts={[
          [0, '1-zona'],
          [1, '2-zona'],
        ]}
        v={band}
        set={setBand}
      />
    </SurfaceScene>
  );
}

export function SurfMass() {
  const spec = useMemo<SurfaceSpec>(
    () => ({
      fn: (x, y) => tb2d(x, y, 1, 0),
      overlay: (x, y) => -4 + x * x + y * y,
      xr: [-P, P],
      yr: [-P, P],
      zr: [-4, 4],
      labels: ['kₓ', 'k_y', 'E / t'],
      ticks: { x: kTicks, y: kTicks },
    }),
    [],
  );
  return (
    <SurfaceScene
      spec={spec}
      note="Rangli sirt — kuchli bog‘lanish zonasi; oq to‘r — Γ nuqtadagi parabolik yaqinlashuv E ≈ −4t + t(ka)², ya’ni m* = ħ²/(2ta²). Zona tubida ikkalasi mos keladi, chetga yaqinlashganda farq qiladi; zona tepasida m* manfiy."
    />
  );
}
/* ---------- Sahna tanlovchi ---------- */

export default function SceneView({ id }: { id: SceneId }) {
  switch (id) {
    case 'crystal':
      return <CrystalCellScene />;
    case 'miller':
      return <MillerScene />;
    case 'bz':
      return <BZScene recip />;
    case 'fermi':
      return <BZScene fermi />;
    case 'ewald':
      return <EwaldScene />;
    case 'chain':
      return <ChainScene />;
    case 'bloch':
      return <BlochScene />;
    case 'drude':
      return <DrudeScene />;
    case 'spin-order':
      return <SpinOrderScene />;
    case 'spin-soc':
      return <SocScene />;
    case 'meissner':
      return <MeissnerScene />;
    case 'surf-fd':
      return <SurfFD />;
    case 'surf-be':
      return <SurfBE />;
    case 'surf-tb':
      return <SurfTB />;
    case 'surf-nfe':
      return <SurfNFE />;
    case 'surf-mass':
      return <SurfMass />;
  }
}
