"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { assetPath } from "@/lib/assets";
import { worldState } from "@/lib/world-data";
import { ribbonFragment, ribbonVertex, waveFragment, waveVertex } from "./WorldShaders";

const FIN_COUNT = 8;
const COLONNADE_COUNT = 28;
const SWARM_COUNT = 160;

// Helper hook to safely load a texture asynchronously without blocking Suspense
function useSafeTexture(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    const loaded = loader.load(url, (t) => {
      if (!active) {
        t.dispose();
        return;
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      setTex(t);
    });
    return () => {
      active = false;
      loaded.dispose();
    };
  }, [url]);
  return tex;
}

/* ========================= STATION 01: HERO SINGULARITY (z = 0) ========================= */
export function HeroSingularity({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const chromeKnotRef = useRef<THREE.Mesh>(null);
  const obsidianKnotRef = useRef<THREE.Mesh>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const gimbalsRef = useRef<THREE.Group>(null);
  const chromeMatRef = useRef<THREE.ShaderMaterial>(null);
  const obsidianMatRef = useRef<THREE.ShaderMaterial>(null);
  const timeRef = useRef(0);
  const accentCol = useMemo(() => new THREE.Color("#ff6b3d"), []);

  const chromeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0.18 },
      uFracture: { value: 0.06 },
      uHeat: { value: 0.25 },
      uVelocity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color("#ff6b3d") },
      uMode: { value: 0.0 },
    }),
    [],
  );

  const obsidianUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0.18 },
      uFracture: { value: 0.06 },
      uHeat: { value: 0.25 },
      uVelocity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color("#ff6b3d") },
      uMode: { value: 1.0 },
    }),
    [],
  );

  const finDefs = useMemo(
    () =>
      Array.from({ length: FIN_COUNT }, (_, i) => ({
        angle: (i / FIN_COUNT) * Math.PI * 2,
        radius: 1.95 + (i % 2) * 0.28,
        arc: Math.PI * (0.28 + (i % 3) * 0.06),
        tilt: (i % 2 === 0 ? 1 : -1) * (0.38 + (i % 3) * 0.15),
      })),
    [],
  );

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z > -26;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0.4 : timeRef.current;

    const p = worldState.progress;
    const diveProgress = THREE.MathUtils.smoothstep(p, 0.02, 0.13);
    const sep = (worldState.inspected ? 0.9 : 0) + diveProgress * 1.45;

    g.position.set(1.05 * (1 - diveProgress), 0.14 + (reduced ? 0 : Math.sin(t * 0.5) * 0.05), 0);
    g.rotation.y = (reduced ? 0.3 : t * 0.14) + worldState.pointerX * 0.35 + diveProgress * 0.8;
    g.rotation.x = 0.18 + worldState.pointerY * 0.22;

    if (chromeKnotRef.current) {
      chromeKnotRef.current.position.set(sep * 0.72, sep * 0.24, 0);
      chromeKnotRef.current.rotation.z = t * 0.08 + sep * 0.4;
    }
    if (obsidianKnotRef.current) {
      obsidianKnotRef.current.position.set(-sep * 0.72, -sep * 0.24, -sep * 0.25);
      obsidianKnotRef.current.rotation.set(Math.PI * 0.35, t * -0.11, -sep * 0.5);
    }

    for (const matRef of [chromeMatRef, obsidianMatRef]) {
      const u = matRef.current?.uniforms;
      if (u) {
        u.uTime.value = t;
        u.uMorph.value = 0.18 + sep * 0.4;
        u.uFracture.value = 0.06 + sep * 0.75;
        u.uHeat.value = 0.24 + sep * 0.45;
        u.uVelocity.value = worldState.velocity;
        u.uPointer.value.set(worldState.pointerX, worldState.pointerY);
        u.uAccent.value.copy(accentCol);
      }
    }

    const blades = bladesRef.current;
    if (blades) {
      const fan = sep * 1.15;
      for (let i = 0; i < blades.children.length; i++) {
        const m = blades.children[i];
        const def = finDefs[i];
        const a = def.angle + t * 0.12 * (i % 2 === 0 ? 1 : -1) + fan * 0.35;
        m.position.set(Math.cos(a) * fan * 0.9, Math.sin(i * 1.2 + t * 0.4) * fan * 0.25, Math.sin(a) * fan * 0.9);
        m.rotation.set(def.tilt + fan * 0.4, a, def.tilt * 0.6);
        m.scale.set(1 + fan * 0.22, 0.36, 1.35 + fan * 0.22);
      }
    }

    const gimbals = gimbalsRef.current;
    if (gimbals) {
      gimbals.scale.setScalar(1.04 + sep * 0.32);
      const [g0, g1, g2] = gimbals.children;
      if (g0) g0.rotation.set(0.45 + t * 0.16, t * 0.1, 0.22);
      if (g1) g1.rotation.set(-0.68 + sep * 0.45, 0.35 + t * 0.14, t * 0.09);
      if (g2) g2.rotation.set(0.25, -0.35 - t * 0.12, 0.85);
    }
  });

  return (
    <group ref={groupRef} position={[1.05, 0.14, 0]}>
      <mesh ref={chromeKnotRef} scale={[1.05, 1.05, 0.72]}>
        <torusKnotGeometry args={[1.14, 0.22, 180, 32, 2, 3]} />
        <shaderMaterial ref={chromeMatRef} vertexShader={ribbonVertex} fragmentShader={ribbonFragment} uniforms={chromeUniforms} />
      </mesh>
      <mesh ref={obsidianKnotRef} scale={[0.84, 0.84, 0.62]}>
        <torusKnotGeometry args={[1.02, 0.14, 150, 26, 3, 2]} />
        <shaderMaterial ref={obsidianMatRef} vertexShader={ribbonVertex} fragmentShader={ribbonFragment} uniforms={obsidianUniforms} />
      </mesh>
      <group ref={bladesRef}>
        {finDefs.map((b, i) => (
          <mesh key={i}>
            <torusGeometry args={[b.radius, 0.042, 4, 44, b.arc]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#d2dced" : "#1a1e28"} metalness={0.96} roughness={i % 2 === 0 ? 0.1 : 0.22} />
          </mesh>
        ))}
      </group>
      <group ref={gimbalsRef}>
        <mesh>
          <torusGeometry args={[2.24, 0.018, 4, 96]} />
          <meshStandardMaterial color="#dce4f2" metalness={0.97} roughness={0.09} />
        </mesh>
        <mesh>
          <torusGeometry args={[2.68, 0.013, 4, 96]} />
          <meshStandardMaterial color="#ff7a4d" metalness={0.88} roughness={0.16} emissive="#ff4d1a" emissiveIntensity={0.22} />
        </mesh>
        <mesh>
          <torusGeometry args={[3.12, 0.011, 4, 108]} />
          <meshStandardMaterial color="#8ba0c4" metalness={0.94} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
}

/* ========================= STATION 02: ABOUT COLONNADE (z = -24) ========================= */
export function AboutColonnade({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const instRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef<THREE.Object3D | null>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    dummyRef.current = new THREE.Object3D();
  }, []);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    const inst = instRef.current;
    const dummy = dummyRef.current;
    if (!g || !inst || !dummy) return;

    const visible = camera.position.z < -4 && camera.position.z > -56;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    const focus = THREE.MathUtils.smoothstep(worldState.progress, 0.11, 0.18);
    for (let i = 0; i < COLONNADE_COUNT; i++) {
      const f = i / (COLONNADE_COUNT - 1);
      const archAngle = (f - 0.5) * Math.PI * 0.95;
      const x = -1.65 - Math.sin(archAngle) * 1.1;
      const z = (f - 0.5) * 9.5;
      const y = Math.cos(archAngle) * 0.35 + Math.sin(t * 0.55 + i * 0.4) * 0.18;

      dummy.position.set(x, y, z);
      dummy.rotation.set(
        (1 - focus) * 1.1 + Math.sin(t * 0.3 + i) * 0.08,
        archAngle * 0.4 + focus * 0.35,
        0.18 * Math.cos(i * 0.5),
      );
      const scaleH = 2.1 + Math.sin(f * Math.PI) * 1.9;
      dummy.scale.set(0.16, scaleH * (0.45 + focus * 0.55), 0.36);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef} position={[0, 0, -38]}>
      <instancedMesh ref={instRef} args={[undefined, undefined, COLONNADE_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#dce5f5" emissive="#2c3548" emissiveIntensity={0.5} metalness={0.92} roughness={0.14} />
      </instancedMesh>
      {/* Curved horizon rib accent */}
      <mesh position={[-1.85, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[3.6, 0.03, 4, 96, Math.PI * 1.15]} />
        <meshStandardMaterial color="#ff6b3d" metalness={0.85} roughness={0.2} emissive="#ff521c" emissiveIntensity={0.65} />
      </mesh>
    </group>
  );
}

/* ========================= STATION 03: PHILOSOPHY GATES (z = -48) ========================= */
export function PhilosophyGates({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const gatesRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    const gates = gatesRef.current;
    if (!g || !gates) return;
    const visible = camera.position.z < -42 && camera.position.z > -92;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    // Gates part horizontally based on scroll progress inside philosophy stage [0.24..0.37]
    const stageP = THREE.MathUtils.clamp((worldState.progress - 0.24) / 0.125, 0, 1);

    for (let idx = 0; idx < 3; idx++) {
      const gate = gates.children[idx];
      if (!gate) continue;
      const localOpen = THREE.MathUtils.clamp((stageP - idx * 0.22) * 2.1, 0, 1);
      const isFocused = worldState.philosophyIndex === idx;
      const spread = 0.7 + localOpen * 1.55 + (isFocused ? 0.35 : 0);

      const leftHalf = gate.children[0];
      const rightHalf = gate.children[1];
      const ring = gate.children[2];
      if (leftHalf) leftHalf.position.x = -spread;
      if (rightHalf) rightHalf.position.x = spread;
      if (ring) {
        ring.rotation.z = t * 0.25 * (idx % 2 === 0 ? 1 : -1) + localOpen * 0.8;
        ring.scale.setScalar(0.85 + localOpen * 0.45);
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.65, -74]}>
      <group ref={gatesRef}>
        {[2.4, 0, -2.4].map((zOff, i) => (
          <group key={i} position={[0, 0, zOff]}>
            <mesh position={[-1.1, 0, 0]}>
              <boxGeometry args={[0.95, 3.0 - i * 0.2, 0.22]} />
              <meshStandardMaterial color="#3c465c" emissive="#222a3a" emissiveIntensity={0.55} metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh position={[1.1, 0, 0]}>
              <boxGeometry args={[0.95, 3.0 - i * 0.2, 0.22]} />
              <meshStandardMaterial color="#3c465c" emissive="#222a3a" emissiveIntensity={0.55} metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh>
              <torusGeometry args={[1.45 - i * 0.12, 0.026, 4, 64]} />
              <meshStandardMaterial color="#ff6b3d" metalness={0.85} roughness={0.15} emissive="#ff4d1a" emissiveIntensity={0.75} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ========================= STATION 04A: CTFPROOF VAULT (z = -72) ========================= */
export function ProjectCTFProof({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const outerRef = useRef<THREE.Mesh>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -80 && camera.position.z > -130;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    if (outerRef.current) {
      outerRef.current.rotation.set(t * 0.18, t * 0.26, 0.35);
    }
    if (innerRef.current) {
      innerRef.current.rotation.set(-t * 0.32, t * 0.22, t * 0.15);
    }
    if (scanRingRef.current) {
      scanRingRef.current.position.y = Math.sin(t * 1.45) * 1.45;
      scanRingRef.current.rotation.z = t * 0.5;
    }
  });

  return (
    <group ref={groupRef} position={[-2.15, 0.1, -112]}>
      {/* Concentric Wireframe Security Containment Lattice */}
      <mesh ref={outerRef}>
        <octahedronGeometry args={[1.85, 0]} />
        <meshStandardMaterial color="#e0e8f5" metalness={0.95} roughness={0.12} wireframe />
      </mesh>
      <mesh ref={innerRef}>
        <icosahedronGeometry args={[1.0, 0]} />
        <meshStandardMaterial color="#252b38" emissive="#1a1f2b" emissiveIntensity={0.35} metalness={0.94} roughness={0.16} />
      </mesh>
      {/* Inspection Laser Scanner Ring */}
      <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.15, 0.024, 4, 48]} />
        <meshStandardMaterial color="#ff6332" emissive="#ff4d1a" emissiveIntensity={0.95} metalness={0.8} roughness={0.15} />
      </mesh>
      <mesh rotation={[0.6, 0.4, 0]}>
        <torusGeometry args={[2.55, 0.016, 4, 64]} />
        <meshStandardMaterial color="#a6b4cc" metalness={0.92} roughness={0.16} />
      </mesh>
    </group>
  );
}

/* ========================= STATION 04B: GAMEMETRICS WAVE & SCREEN (z = -94) ========================= */
export function ProjectGameMetrics({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const waveMatRef = useRef<THREE.ShaderMaterial>(null);
  const screenRef = useRef<THREE.Group>(null);
  const barsRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);
  const shotTex = useSafeTexture(assetPath("/gamemetrics.jpg"));

  const waveUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#7c9cff") },
    }),
    [],
  );

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -118 && camera.position.z > -168;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    if (waveMatRef.current) {
      waveMatRef.current.uniforms.uTime.value = t;
    }
    if (screenRef.current) {
      screenRef.current.position.y = 0.26 + Math.sin(t * 0.7) * 0.06;
      screenRef.current.rotation.y = -0.24 + worldState.pointerX * 0.12;
      screenRef.current.rotation.x = 0.05 - worldState.pointerY * 0.07;
    }
    if (barsRef.current) {
      for (let i = 0; i < barsRef.current.children.length; i++) {
        const bar = barsRef.current.children[i];
        const sy = 0.7 + Math.sin(t * 1.6 + i * 0.9) * 0.4;
        bar.scale.y = sy;
        bar.position.y = -1.15 + sy * 0.42;
      }
    }
  });

  return (
    <group ref={groupRef} position={[2.25, 0, -150]}>
      {/* Harmonic Telemetry Wave Floor */}
      <mesh position={[0, -1.65, -0.5]} rotation={[-Math.PI / 2.25, 0, 0]}>
        <planeGeometry args={[10, 7.5, 40, 28]} />
        <shaderMaterial
          ref={waveMatRef}
          vertexShader={waveVertex}
          fragmentShader={waveFragment}
          uniforms={waveUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Suspended 3D Flutter App Screen Plane */}
      <group ref={screenRef} position={[0, 0.26, 0]}>
        <mesh>
          <boxGeometry args={[2.75, 1.82, 0.05]} />
          <meshStandardMaterial color="#141824" metalness={0.92} roughness={0.18} />
        </mesh>
        {shotTex && (
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[2.6, 1.68]} />
            <meshBasicMaterial map={shotTex} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Animated Telemetry Equalizer Columns */}
      <group ref={barsRef} position={[-1.1, 0, 1.15]}>
        {[0, 0.3, 0.6, 0.9, 1.2].map((xPos, i) => (
          <mesh key={i} position={[xPos, -1, 0]}>
            <boxGeometry args={[0.12, 0.85, 0.12]} />
            <meshStandardMaterial color="#7c9cff" emissive="#5676f5" emissiveIntensity={0.45} metalness={0.85} roughness={0.18} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ========================= STATION 04C: GAMECHAIN LEDGER (z = -116) ========================= */
export function ProjectGameChain({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const helixRef = useRef<THREE.Group>(null);
  const slabRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);
  const chainTex = useSafeTexture(assetPath("/gamechain.jpg"));

  const { nodes, edgePositions } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 1.65;
      pts.push(new THREE.Vector3(Math.cos(a) * r, (i / 11 - 0.5) * 3.1, Math.sin(a) * r));
    }
    const edges: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const c = pts[(i + 4) % pts.length];
      edges.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, c.x, c.y, c.z);
    }
    return { nodes: pts, edgePositions: new Float32Array(edges) };
  }, []);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -156 && camera.position.z > -206;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    if (helixRef.current) {
      helixRef.current.rotation.y = t * 0.25;
    }
    if (slabRef.current) {
      slabRef.current.position.y = -0.2 + Math.sin(t * 0.8) * 0.06;
      slabRef.current.rotation.y = 0.24 + worldState.pointerX * 0.12;
    }
  });

  return (
    <group ref={groupRef} position={[-2.25, 0, -188]}>
      {/* Helical ERC-721 Node Network */}
      <group ref={helixRef}>
        {nodes.map((pt, i) => (
          <mesh key={i} position={[pt.x, pt.y, pt.z]}>
            <octahedronGeometry args={[0.15, 0]} />
            <meshStandardMaterial color="#5ce1b8" emissive="#2fb88f" emissiveIntensity={0.5} metalness={0.9} roughness={0.15} />
          </mesh>
        ))}
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[edgePositions, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#5ce1b8" transparent opacity={0.48} />
        </lineSegments>
      </group>

      {/* Suspended 3D GameChain Workspace Slab */}
      <group ref={slabRef} position={[0.15, -0.2, 0.8]}>
        <mesh>
          <boxGeometry args={[2.85, 1.4, 0.05]} />
          <meshStandardMaterial color="#101816" metalness={0.92} roughness={0.18} />
        </mesh>
        {chainTex && (
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[2.7, 1.26]} />
            <meshBasicMaterial map={chainTex} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* ========================= STATION 04D: CRICKET TRAJECTORY STADIUM (z = -138) ========================= */
export function ProjectCricketAnalytics({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const arcsRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  const arcGeometries = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 8; i++) {
      const az = ((i / 7) - 0.5) * Math.PI * 0.92;
      const len = 2.6 + (i % 3) * 0.7;
      const peak = 1.45 + (i % 4) * 0.42;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -1.1, 0.6),
        new THREE.Vector3(Math.sin(az) * len * 0.45, -1.1 + peak, Math.cos(az) * len * 0.45),
        new THREE.Vector3(Math.sin(az) * len, -1.1, Math.cos(az) * len),
      ]);
      geos.push(new THREE.TubeGeometry(curve, 32, 0.018, 6, false));
    }
    return geos;
  }, []);

  useEffect(() => {
    return () => arcGeometries.forEach((g) => g.dispose());
  }, [arcGeometries]);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -194 && camera.position.z > -244;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    if (arcsRef.current) {
      arcsRef.current.rotation.y = Math.sin(t * 0.3) * 0.25 + worldState.pointerX * 0.2;
    }
  });

  return (
    <group ref={groupRef} position={[2.1, -0.25, -226]}>
      {/* Stadium Analytical Boundary Rings */}
      {[1.6, 2.5, 3.4].map((r, i) => (
        <mesh key={i} position={[0, -1.1, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.02, r, 64]} />
          <meshBasicMaterial color="#eab85d" transparent opacity={0.22 + i * 0.08} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group ref={arcsRef}>
        {arcGeometries.map((geo, i) => (
          <mesh key={i} geometry={geo}>
            <meshStandardMaterial
              color={i % 2 === 0 ? "#eab85d" : "#dce2f0"}
              emissive="#c48f2d"
              emissiveIntensity={i % 2 === 0 ? 0.55 : 0.12}
              metalness={0.88}
              roughness={0.18}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ========================= STATION 05: SKILLS ASTROLABE (z = -160) ========================= */
export function SkillsAstrolabe({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const r0 = useRef<THREE.Mesh>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -232 && camera.position.z > -282;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;
    const boost = 1 + worldState.skillPulse * 1.4;

    if (r0.current) r0.current.rotation.set(0.4 + t * 0.25 * boost, t * 0.15, 0.2);
    if (r1.current) r1.current.rotation.set(-0.6, t * 0.3 * boost, 0.5);
    if (r2.current) r2.current.rotation.set(0.9, -t * 0.2 * boost, t * 0.12);
    if (coreRef.current) {
      coreRef.current.rotation.set(t * 0.4, t * 0.5, 0);
      coreRef.current.scale.setScalar(1 + worldState.skillPulse * 0.25);
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.05, -264]}>
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color="#88a4ff" emissive="#4d70f0" emissiveIntensity={0.55} metalness={0.92} roughness={0.12} />
      </mesh>
      <mesh ref={r0}>
        <torusGeometry args={[2.35, 0.02, 4, 96]} />
        <meshStandardMaterial color="#dce4f4" metalness={0.95} roughness={0.12} />
      </mesh>
      <mesh ref={r1}>
        <torusGeometry args={[3.15, 0.018, 4, 108]} />
        <meshStandardMaterial color="#88a4ff" emissive="#4e70eb" emissiveIntensity={0.35} metalness={0.88} roughness={0.16} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[3.95, 0.015, 4, 120]} />
        <meshStandardMaterial color="#8c9ab5" metalness={0.92} roughness={0.16} />
      </mesh>
    </group>
  );
}

/* ========================= STATION 06: ACHIEVEMENTS SPIRE (z = -182) ========================= */
export function AchievementsSpire({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  const shardAngles = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -270 && camera.position.z > -320;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    g.rotation.y = t * 0.14 + worldState.pointerX * 0.25;
    if (ringsRef.current) {
      ringsRef.current.children[0].rotation.z = t * 0.35;
      ringsRef.current.children[1].rotation.z = -t * 0.25;
    }
  });

  return (
    <group ref={groupRef} position={[-2.1, 0, -302]}>
      {/* Central Crimson-Copper Beacon Spire */}
      <mesh>
        <cylinderGeometry args={[0.06, 0.16, 5.2, 6]} />
        <meshStandardMaterial color="#ff4726" emissive="#ff3d1a" emissiveIntensity={0.85} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Surrounding Obsidian Obelisk Blades */}
      {shardAngles.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * 0.82, (i % 2 === 0 ? 0.3 : -0.3), Math.sin(a) * 0.82]}
          rotation={[0, -a, (i % 2 === 0 ? 0.08 : -0.08)]}
        >
          <boxGeometry args={[0.14, 3.2 + (i % 3) * 0.65, 0.28]} />
          <meshStandardMaterial color={i % 3 === 0 ? "#cbd6ea" : "#151820"} metalness={0.94} roughness={0.16} />
        </mesh>
      ))}
      <group ref={ringsRef}>
        <mesh rotation={[Math.PI / 2.2, 0.2, 0]}>
          <torusGeometry args={[2.1, 0.018, 4, 84]} />
          <meshStandardMaterial color="#ff552c" emissive="#ff3b14" emissiveIntensity={0.5} metalness={0.85} roughness={0.18} />
        </mesh>
        <mesh rotation={[Math.PI / 1.8, -0.35, 0]}>
          <torusGeometry args={[2.65, 0.014, 4, 96]} />
          <meshStandardMaterial color="#b4c0d8" metalness={0.92} roughness={0.16} />
        </mesh>
      </group>
    </group>
  );
}

/* ========================= STATION 07: CONTACT ECLIPSE HORIZON (z = -206) ========================= */
export function ContactEclipse({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const coronaRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const g = groupRef.current;
    if (!g) return;
    const visible = camera.position.z < -306;
    g.visible = visible;
    if (!visible) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    if (coronaRef.current) {
      coronaRef.current.rotation.z = t * 0.12;
      coronaRef.current.scale.setScalar(1 + Math.sin(t * 0.7) * 0.025);
    }
    if (haloRef.current) {
      haloRef.current.rotation.set(0.25 + Math.sin(t * 0.3) * 0.08, t * 0.08, 0);
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.05, -340]}>
      {/* Dark Obsidian Eclipse Disc */}
      <mesh>
        <circleGeometry args={[1.95, 64]} />
        <meshBasicMaterial color="#050608" />
      </mesh>
      {/* Glowing Copper Horizon Ring */}
      <mesh ref={coronaRef}>
        <torusGeometry args={[2.02, 0.032, 6, 120]} />
        <meshStandardMaterial color="#ff6b3d" emissive="#ff521c" emissiveIntensity={0.85} metalness={0.88} roughness={0.15} />
      </mesh>
      {/* Outer Titanium Ring */}
      <mesh ref={haloRef}>
        <torusGeometry args={[3.1, 0.015, 4, 128]} />
        <meshStandardMaterial color="#cbd6eb" metalness={0.96} roughness={0.12} />
      </mesh>
    </group>
  );
}

/* ========================= TRAVELING SWARM (Follows Camera Across All 10 Stations) ========================= */
export function TravelingSwarm({ reduced }: { reduced: boolean }) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef<THREE.Object3D | null>(null);
  const currentPosRef = useRef<Float32Array | null>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    dummyRef.current = new THREE.Object3D();
    const buf = new Float32Array(SWARM_COUNT * 3);
    for (let i = 0; i < SWARM_COUNT; i++) {
      const a = (i / SWARM_COUNT) * Math.PI * 2;
      buf[i * 3] = Math.cos(a) * 2.7;
      buf[i * 3 + 1] = Math.sin(a * 2) * 0.2;
      buf[i * 3 + 2] = Math.sin(a) * 2.7;
    }
    currentPosRef.current = buf;
  }, []);

  useFrame(({ camera }, rawDt) => {
    const inst = instRef.current;
    const dummy = dummyRef.current;
    const currentPos = currentPosRef.current;
    if (!inst || !dummy || !currentPos) return;

    const dt = Math.min(0.05, rawDt);
    if (!reduced) timeRef.current += dt;
    const t = reduced ? 0 : timeRef.current;

    const p = worldState.progress;
    const anchorZ = camera.position.z - 6.8;
    const anchorX = camera.position.x * 0.45;
    const anchorY = camera.position.y * 0.45;

    // Burst outward during hero->about camera dive [0.05..0.16]
    const diveBurst = Math.sin(THREE.MathUtils.clamp((p - 0.04) / 0.11, 0, 1) * Math.PI) * 3.8;
    const alpha = reduced ? 1 : Math.min(1, dt * 5.2);

    for (let i = 0; i < SWARM_COUNT; i++) {
      const idx = i * 3;
      const frac = i / SWARM_COUNT;
      const angle = frac * Math.PI * 2 + t * 0.18;

      let tx = Math.cos(angle) * (2.6 + diveBurst);
      let ty = Math.sin(angle * 2) * 0.45 + Math.cos(i * 1.3) * diveBurst * 0.4;
      let tz = Math.sin(angle) * (2.2 + diveBurst * 0.5);

      // Reconfigure formation dynamically across stages
      if (p > 0.14 && p < 0.36) {
        // Flowing horizontal tunnel streams
        tx = ((i % 2 === 0 ? 1 : -1) * (2.6 + (i % 5) * 0.35));
        ty = Math.sin(frac * 12 + t) * 1.4;
        tz = (frac - 0.5) * 9.0;
      } else if (p >= 0.36 && p < 0.74) {
        // Project orbit ribbons
        const r = 3.2 + Math.sin(frac * 6) * 0.8;
        tx = Math.cos(angle) * r;
        ty = Math.sin(angle * 3 + t * 0.4) * 1.25;
        tz = Math.sin(angle) * 1.6;
      } else if (p >= 0.74) {
        // Astrolabe / Eclipse calm ring
        const r = 3.4 + (i % 3) * 0.45;
        tx = Math.cos(angle) * r;
        ty = Math.sin(angle) * 0.4;
        tz = Math.sin(angle) * r * 0.7;
      }

      currentPos[idx] += (anchorX + tx - currentPos[idx]) * alpha;
      currentPos[idx + 1] += (anchorY + ty - currentPos[idx + 1]) * alpha;
      currentPos[idx + 2] += (anchorZ + tz - currentPos[idx + 2]) * alpha;

      dummy.position.set(currentPos[idx], currentPos[idx + 1], currentPos[idx + 2]);
      dummy.rotation.set(t * 0.4 + i * 0.15, angle, Math.PI * 0.5);
      dummy.scale.set(1, 0.8 + (i % 4) * 0.35, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[undefined, undefined, SWARM_COUNT]} frustumCulled={false}>
      <boxGeometry args={[0.024, 0.24, 0.009]} />
      <meshStandardMaterial color="#d8e2f4" metalness={0.95} roughness={0.14} />
    </instancedMesh>
  );
}
