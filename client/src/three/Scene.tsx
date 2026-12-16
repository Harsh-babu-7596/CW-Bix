import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { CanvasTexture, MathUtils, Matrix4, SRGBColorSpace, type Group, type InstancedMesh, type Mesh } from 'three';

// Everything here is built from simple shapes in code, so there are no model files to download.
const metal = { color: '#c3cede', metalness: 0.75, roughness: 0.32 };
const dark = { color: '#1c2230', metalness: 0.3, roughness: 0.5 };
const pcb = { color: '#11408f', metalness: 0.25, roughness: 0.5 };
const gold = { color: '#e2b65a', metalness: 0.9, roughness: 0.3 };
const ease = (t: number) => 1 - (1 - t) ** 3;
type V3 = [number, number, number];

function Box({ size, at = [0, 0, 0], r = 0.03, mat }: { size: V3; at?: V3; r?: number; mat: object }) {
  return <RoundedBox args={size} radius={Math.min(r, Math.min(...size) / 2.01)} smoothness={2} position={at}><meshStandardMaterial {...mat} /></RoundedBox>;
}

function useScreenTexture() {
  return useMemo(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 768, height: 480 });
    const g = c.getContext('2d')!;
    const bg = g.createLinearGradient(0, 0, 768, 480);
    bg.addColorStop(0, '#1c64f2'); bg.addColorStop(1, '#0a1f57');
    g.fillStyle = bg; g.fillRect(0, 0, 768, 480);
    g.strokeStyle = 'rgba(160,200,255,.35)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = 60 + i * 62;
      g.beginPath(); g.moveTo(768, y); g.lineTo(620 - i * 22, y); g.lineTo(570 - i * 22, y + 42); g.lineTo(500 - i * 22, y + 42); g.stroke();
      g.beginPath(); g.arc(492 - i * 22, y + 42, 7, 0, 7); g.stroke();
    }
    g.fillStyle = '#fff'; g.font = '600 62px "Anek Latin Variable", sans-serif';
    g.fillText('Computer', 56, 226); g.fillText('World', 56, 292);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return t;
  }, []);
}

function Laptop() {
  const lid = useRef<Group>(null);
  const screen = useScreenTexture();
  useFrame(({ clock }) => {
    if (lid.current) lid.current.rotation.x = MathUtils.lerp(1.5, -0.3, ease(Math.min(1, clock.elapsedTime / 1.6)));
  });
  // All 65 keys in one draw call.
  const keys = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new Matrix4();
    for (let i = 0; i < 65; i++) keys.current?.setMatrixAt(i, m.makeTranslation(-1.14 + (i % 13) * 0.19, 0.075, -0.62 + Math.floor(i / 13) * 0.19));
  }, []);
  return (
    <group>
      <Box size={[2.9, 0.12, 1.95]} r={0.05} mat={metal} />
      <Box size={[2.56, 0.02, 1.02]} at={[0, 0.06, -0.24]} r={0.01} mat={dark} />
      <instancedMesh ref={keys} args={[undefined, undefined, 65]} frustumCulled={false}><boxGeometry args={[0.15, 0.025, 0.15]} /><meshStandardMaterial color="#39435a" roughness={0.6} /></instancedMesh>
      <Box size={[0.95, 0.01, 0.5]} at={[0, 0.063, 0.63]} r={0.005} mat={{ ...metal, color: '#aab7cb' }} />
      <group ref={lid} position={[0, 0.06, -0.96]}>
        <Box size={[2.9, 1.86, 0.07]} at={[0, 0.93, 0]} r={0.03} mat={metal} />
        <mesh position={[0, 0.94, 0.037]}><planeGeometry args={[2.76, 1.72]} /><meshStandardMaterial {...dark} /></mesh>
        <mesh position={[0, 0.95, 0.04]}><planeGeometry args={[2.62, 1.58]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

function Printer() {
  const sheet = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    // Feed out over 3s, rest for 2s, then start the next page.
    const t = clock.elapsedTime % 5;
    if (sheet.current) sheet.current.position.z = MathUtils.lerp(-0.1, 1.02, ease(Math.min(1, t / 3)));
  });
  return (
    <group>
      <Box size={[2.2, 0.62, 1.5]} r={0.1} mat={{ color: '#eef2f8', roughness: 0.45 }} />
      <Box size={[2.2, 0.2, 1.5]} at={[0, 0.43, 0]} r={0.08} mat={{ color: '#2a313e', roughness: 0.4 }} />
      <Box size={[1.5, 0.2, 0.1]} at={[-0.12, -0.02, 0.72]} r={0.02} mat={{ color: '#0b0f18', roughness: 0.8 }} />
      <Box size={[1.4, 0.03, 0.9]} at={[-0.12, -0.14, 1.05]} r={0.01} mat={{ color: '#2a313e', roughness: 0.5 }} />
      <mesh ref={sheet} position={[-0.12, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.2, 1.15]} /><meshStandardMaterial color="#ffffff" roughness={0.9} side={2} />
      </mesh>
      {['#16a5dc', '#e0318c', '#f7cf24', '#151820'].map((c, i) => (
        <Box key={c} size={[0.085, 0.3, 0.04]} at={[0.72 + i * 0.105, -0.04, 0.75]} r={0.015} mat={{ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.25 }} />
      ))}
      <mesh position={[-0.7, 0.45, 0.752]}><planeGeometry args={[0.42, 0.1]} /><meshBasicMaterial color="#6ea8ff" /></mesh>
    </group>
  );
}

const Ram = () => (
  <group>
    <Box size={[1.5, 0.42, 0.05]} r={0.015} mat={pcb} />
    {[-0.56, -0.28, 0, 0.28, 0.56].map((x) => <Box key={x} size={[0.21, 0.21, 0.05]} at={[x, 0.05, 0.04]} r={0.01} mat={dark} />)}
    <Box size={[1.42, 0.06, 0.056]} at={[0, -0.18, 0]} r={0.004} mat={gold} />
  </group>
);
const Cpu = () => (
  <group>
    <Box size={[0.95, 0.06, 0.95]} r={0.015} mat={pcb} />
    <Box size={[0.68, 0.1, 0.68]} at={[0, 0.06, 0]} r={0.04} mat={metal} />
    <Box size={[0.86, 0.03, 0.86]} at={[0, -0.04, 0]} r={0.004} mat={gold} />
  </group>
);
const Ssd = () => (
  <group>
    <Box size={[1.25, 0.04, 0.36]} r={0.01} mat={pcb} />
    <Box size={[0.34, 0.05, 0.27]} at={[-0.34, 0.035, 0]} r={0.01} mat={dark} />
    <Box size={[0.34, 0.05, 0.27]} at={[0.06, 0.035, 0]} r={0.01} mat={dark} />
    <Box size={[0.07, 0.045, 0.32]} at={[0.6, 0, 0]} r={0.004} mat={gold} />
  </group>
);
function Gpu() {
  const a = useRef<Group>(null), b = useRef<Group>(null);
  useFrame((_, d) => { if (a.current && b.current) { a.current.rotation.z -= d * 3; b.current.rotation.z += d * 3; } });
  const fan = (ref: typeof a, x: number) => (
    <group position={[x, 0, 0.13]}>
      <mesh><torusGeometry args={[0.29, 0.02, 6, 28]} /><meshStandardMaterial {...metal} /></mesh>
      <group ref={ref}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} rotation={[0.35, 0, (i / 7) * Math.PI * 2]}><boxGeometry args={[0.5, 0.075, 0.012]} /><meshStandardMaterial color="#4a5671" roughness={0.5} /></mesh>
        ))}
      </group>
    </group>
  );
  return (
    <group>
      <Box size={[1.6, 0.72, 0.22]} r={0.05} mat={dark} />
      <Box size={[1.6, 0.04, 0.23]} at={[0, 0.33, 0]} r={0.01} mat={{ color: '#1c64f2', emissive: '#1c64f2', emissiveIntensity: 1.2 }} />
      {fan(a, -0.39)}{fan(b, 0.39)}
      <Box size={[0.9, 0.08, 0.03]} at={[-0.1, -0.39, -0.06]} r={0.004} mat={gold} />
    </group>
  );
}

/** Floats a part around its home and pushes it outwards as the page scrolls. */
function Part({ home, out, tilt, seed, children }: { home: V3; out: V3; tilt: V3; seed: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current; if (!g) return;
    const t = clock.elapsedTime, s = Math.min(1, window.scrollY / 700), enter = ease(MathUtils.clamp((t - 0.5 - seed * 0.12) / 1.4, 0, 1));
    g.position.set(home[0] * enter + out[0] * s, home[1] * enter + out[1] * s + Math.sin(t * 0.8 + seed * 2) * 0.07, home[2] + out[2] * s);
    g.rotation.set(tilt[0] + Math.sin(t * 0.5 + seed) * 0.08 + s * 0.6, tilt[1] + Math.cos(t * 0.4 + seed) * 0.12 + s * 0.9, tilt[2]);
    g.scale.setScalar(Math.max(0.001, enter));
  });
  return <group ref={ref}>{children}</group>;
}

function Desk() {
  const rig = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const { viewport } = useThree();
  useEffect(() => {
    const move = (e: PointerEvent) => { pointer.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);
  useFrame((_, d) => {
    const g = rig.current; if (!g) return;
    const s = Math.min(1, scrollY / 700), k = 1 - Math.exp(-d * 4);
    g.rotation.y = MathUtils.lerp(g.rotation.y, -0.38 + pointer.current.x * 0.35 + s * 0.35, k);
    g.rotation.x = MathUtils.lerp(g.rotation.x, 0.2 + pointer.current.y * 0.16, k);
  });
  const scale = Math.min(1, viewport.width / 6.1, viewport.height / 5.1);
  return (
    <group ref={rig} scale={scale} rotation={[0.2, -0.38, 0]}>
      <group position={[-0.55, -1.3, 0.75]} rotation={[0, 0.3, 0]}><Laptop /></group>
      <group position={[1.75, -0.95, -1.05]} rotation={[0, -0.12, 0]}><Printer /></group>
      <Part seed={0} home={[-1.75, 1.55, -0.4]} out={[-1, 0.9, 0.6]} tilt={[0.15, 0.45, 0.22]}><Gpu /></Part>
      <Part seed={1} home={[0.35, 1.75, -0.5]} out={[0.2, 1.3, 0.8]} tilt={[0.75, 0.5, 0.1]}><Cpu /></Part>
      <Part seed={2} home={[1.95, 1.25, 0.1]} out={[1.1, 0.8, 0.8]} tilt={[0.1, -0.35, -0.25]}><Ram /></Part>
      <Part seed={3} home={[-2.35, 0.35, 0.5]} out={[-1, 0, 0.9]} tilt={[0.85, 0.35, 0.3]}><Ssd /></Part>
    </group>
  );
}

export default function Scene({ active, onReady }: { active: boolean; onReady: () => void }) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, 0.6, 8.4], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }} onCreated={onReady} aria-hidden>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <directionalLight position={[-5, 2, 2]} intensity={1.4} color="#6ea8ff" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer intensity={2} color="#6ea8ff" position={[-5, 1, 2]} scale={[2, 5, 1]} />
        <Lightformer intensity={1.2} position={[5, 1, 1]} scale={[2, 4, 1]} />
      </Environment>
      <Desk />
    </Canvas>
  );
}
