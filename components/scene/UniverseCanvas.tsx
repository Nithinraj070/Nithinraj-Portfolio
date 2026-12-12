"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { sceneState, type SceneId } from "@/lib/scene-state";
import {
  auraFragment,
  auraVertex,
  coreFragment,
  coreVertex,
  dustFragment,
  dustVertex,
} from "./shaders";

const SHARD_COUNT = 144;
const DUST_COUNT = 480;
const BLADE_COUNT = 10;

// Scene & project palette colors
const PALETTE = {
  copper: new THREE.Color("#ff6332"),
  indigo: new THREE.Color("#7c9cff"),
  mint: new THREE.Color("#5ce1b8"),
  gold: new THREE.Color("#eab85d"),
  crimson: new THREE.Color("#ff4726"),
  silver: new THREE.Color("#b8c8e8"),
};

const PROJECT_COLORS = [
  PALETTE.copper, // CTFProof
  PALETTE.indigo, // GameMetrics
  PALETTE.mint, // GameChain
  PALETTE.gold, // Cricket Analytics
];

function buildStudioEnvironment(gl: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#050608");

  const geo = new THREE.PlaneGeometry(1, 1);

  const panels: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number];
    color: string;
    intensity: number;
  }> = [
    // Overhead crisp titanium softbox
    { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], scale: [14, 5], color: "#eef4ff", intensity: 3.2 },
    // Copper rim bar on right
    { pos: [8, 2, 2], rot: [0, -Math.PI / 2, 0], scale: [9, 2.2], color: "#ff6b3d", intensity: 4.0 },
    // Cool slate-blue key strip on left
    { pos: [-8, 1.5, 3], rot: [0, Math.PI / 2, 0], scale: [10, 2.5], color: "#8cb0ff", intensity: 2.8 },
    // Subtle lower horizon bounce
    { pos: [0, -7, 2], rot: [-Math.PI / 2, 0, 0], scale: [12, 6], color: "#20242e", intensity: 1.4 },
    // Front subtle specular strip
    { pos: [0, 2, 9], rot: [0, Math.PI, 0], scale: [10, 0.9], color: "#ffffff", intensity: 1.6 },
  ];

  const mats: THREE.MeshBasicMaterial[] = [];
  for (const p of panels) {
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(p.scale[0], p.scale[1], 1);
    envScene.add(mesh);
  }

  const target = pmrem.fromScene(envScene, 0.035);
  geo.dispose();
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  return target.texture;
}

function getSceneTarget(
  scene: SceneId,
  projectIdx: number,
  isMobile: boolean,
): {
  groupPos: [number, number, number];
  camPos: [number, number, number];
  lookAt: [number, number, number];
  morph: number;
  fracture: number;
  heat: number;
  explode: number;
  accent: THREE.Color;
  ringScale: number;
} {
  switch (scene) {
    case "hero":
      return {
        groupPos: [isMobile ? 0 : 1.05, isMobile ? 0.62 : 0.22, 0],
        camPos: [0, 0.12, isMobile ? 9.2 : 7.5],
        lookAt: [0, 0, 0],
        morph: 0.24,
        fracture: 0.14,
        heat: 0.24,
        explode: 0.04,
        accent: PALETTE.copper,
        ringScale: 1.02,
      };
    case "transform":
      return {
        groupPos: [0, 0, 0],
        camPos: [isMobile ? 0.4 : 1.05, -0.18, isMobile ? 6.6 : 5.05],
        lookAt: [isMobile ? 0 : -0.25, 0, 0],
        morph: 0.95,
        fracture: 1.0,
        heat: 0.95,
        explode: 1.15,
        accent: PALETTE.copper,
        ringScale: 1.32,
      };
    case "about":
      return {
        groupPos: [isMobile ? 0 : -2.25, isMobile ? 1.35 : 0.05, -0.35],
        camPos: [0, 0.05, isMobile ? 9.4 : 7.6],
        lookAt: [0, 0, 0],
        morph: 0.55,
        fracture: 0.45,
        heat: 0.42,
        explode: 0.62,
        accent: PALETTE.copper,
        ringScale: 1.06,
      };
    case "projects":
      return {
        groupPos: [isMobile ? 0 : 2.25, isMobile ? 1.4 : 0.05, -0.45],
        camPos: [0, 0.08, isMobile ? 9.2 : 7.5],
        lookAt: [0, 0, 0],
        morph: 0.72,
        fracture: 0.68,
        heat: 0.78,
        explode: 0.88,
        accent: PROJECT_COLORS[projectIdx] ?? PALETTE.copper,
        ringScale: 1.14,
      };
    case "skills":
      return {
        groupPos: [0, 0, -1.8],
        camPos: [0, 0.1, isMobile ? 9.8 : 8.2],
        lookAt: [0, 0, 0],
        morph: 0.48,
        fracture: 0.32,
        heat: 0.45,
        explode: 1.05,
        accent: PALETTE.indigo,
        ringScale: 1.28,
      };
    case "achievements":
      return {
        groupPos: [isMobile ? 0 : 2.1, isMobile ? 1.25 : 0.05, -0.4],
        camPos: [0, 0.05, isMobile ? 9.4 : 7.6],
        lookAt: [0, 0, 0],
        morph: 0.88,
        fracture: 0.92,
        heat: 1.1,
        explode: 0.72,
        accent: PALETTE.crimson,
        ringScale: 1.18,
      };
    case "contact":
      return {
        groupPos: [0, isMobile ? 0.6 : -0.15, -1.2],
        camPos: [0, 0.05, isMobile ? 10.6 : 9.2],
        lookAt: [0, 0, 0],
        morph: 0.18,
        fracture: 0.12,
        heat: 0.38,
        explode: 0.28,
        accent: PALETTE.copper,
        ringScale: 1.22,
      };
  }
}

function buildShardFormations() {
  const makeBuffer = () => new Float32Array(SHARD_COUNT * 3);
  const accretion = makeBuffer();
  const lattice = makeBuffer();
  const ctf = makeBuffer();
  const metrics = makeBuffer();
  const chain = makeBuffer();
  const cricket = makeBuffer();
  const gyro = makeBuffer();
  const spire = makeBuffer();

  for (let i = 0; i < SHARD_COUNT; i++) {
    const idx = i * 3;
    const t = i / SHARD_COUNT;
    const phi = i * 2.3999632; // golden angle

    // 1. Accretion Halo (Hero & Contact)
    const rAcc = 2.05 + 0.95 * Math.sin(i * 1.73);
    const tilt = Math.sin(phi * 2.0) * 0.45;
    accretion[idx] = Math.cos(phi) * rAcc;
    accretion[idx + 1] = tilt + Math.sin(i * 4.1) * 0.18;
    accretion[idx + 2] = Math.sin(phi) * rAcc * 0.72;

    // 2. Architectural Meridian Lattice (About / Transform)
    const cols = 12;
    const row = Math.floor(i / cols);
    const col = i % cols;
    const u = (col / (cols - 1) - 0.5) * 4.4;
    const v = (row / (SHARD_COUNT / cols - 1) - 0.5) * 3.8;
    lattice[idx] = u;
    lattice[idx + 1] = v;
    lattice[idx + 2] = Math.sin(u * 0.9 + v * 0.7) * 0.75;

    // 3a. CTFProof: Forensic Cubic Containment Cage
    const layer = i % 3;
    const side = 1.65 + layer * 0.52;
    const angle = (Math.floor(i / 3) / (SHARD_COUNT / 3)) * Math.PI * 2;
    const zPlane = ((i % 9) - 4) * 0.36;
    ctf[idx] = Math.sign(Math.cos(angle)) * Math.min(side, Math.abs(Math.cos(angle) * side * 1.35));
    ctf[idx + 1] = Math.sign(Math.sin(angle)) * Math.min(side, Math.abs(Math.sin(angle) * side * 1.35));
    ctf[idx + 2] = zPlane;

    // 3b. GameMetrics: Dual Harmonic Telemetry Wave
    const waveX = (t - 0.5) * 5.2;
    const strand = i % 2 === 0 ? 1 : -1;
    metrics[idx] = waveX;
    metrics[idx + 1] = Math.sin(waveX * 1.65) * 1.15 * strand + Math.cos(i * 0.6) * 0.25;
    metrics[idx + 2] = Math.cos(waveX * 1.35) * 0.95 * strand;

    // 3c. GameChain: Interlocked Trefoil Torus Chain
    const p = t * Math.PI * 2;
    const q = p * 3;
    const tubeR = 1.35 + 0.52 * Math.cos(q);
    chain[idx] = tubeR * Math.cos(p * 2);
    chain[idx + 1] = tubeR * Math.sin(p * 2);
    chain[idx + 2] = 0.78 * Math.sin(q);

    // 3d. Cricket Analytics: Parabolic Trajectory Fan
    const arcId = i % 8;
    const step = Math.floor(i / 8) / (SHARD_COUNT / 8);
    const az = (arcId / 8 - 0.44) * Math.PI * 0.85;
    const dist = step * 3.1;
    cricket[idx] = Math.sin(az) * dist * 1.2 - 0.35;
    cricket[idx + 1] = Math.sin(step * Math.PI) * (1.55 + (arcId % 3) * 0.42) - 0.9;
    cricket[idx + 2] = Math.cos(az) * dist * 0.85 - 0.6;

    // 4. Gyroscopic Orbital Shell (Skills)
    const band = i % 3;
    const bandAngle = (Math.floor(i / 3) / (SHARD_COUNT / 3)) * Math.PI * 2;
    const gr = 2.65 + band * 0.42;
    if (band === 0) {
      gyro[idx] = Math.cos(bandAngle) * gr;
      gyro[idx + 1] = Math.sin(bandAngle) * gr * 0.38;
      gyro[idx + 2] = Math.sin(bandAngle) * gr * 0.92;
    } else if (band === 1) {
      gyro[idx] = Math.cos(bandAngle) * gr * 0.45;
      gyro[idx + 1] = Math.sin(bandAngle) * gr;
      gyro[idx + 2] = Math.cos(bandAngle) * gr * 0.88;
    } else {
      gyro[idx] = Math.cos(bandAngle) * gr * 0.9;
      gyro[idx + 1] = Math.sin(bandAngle) * gr * 0.85;
      gyro[idx + 2] = Math.sin(bandAngle * 2) * 0.65;
    }

    // 5. TRIVARNA Monolith Spire & Shockwave (Achievements)
    if (i < 90) {
      const h = (i / 90 - 0.5) * 4.4;
      const sr = 0.72 + Math.abs(h) * 0.16;
      const sa = i * 1.1;
      spire[idx] = Math.cos(sa) * sr;
      spire[idx + 1] = h;
      spire[idx + 2] = Math.sin(sa) * sr;
    } else {
      const ringA = ((i - 90) / (SHARD_COUNT - 90)) * Math.PI * 2;
      const rr = 2.45 + Math.sin(ringA * 6) * 0.2;
      spire[idx] = Math.cos(ringA) * rr;
      spire[idx + 1] = -0.95 + Math.cos(ringA * 3) * 0.15;
      spire[idx + 2] = Math.sin(ringA) * rr;
    }
  }

  return {
    accretion,
    lattice,
    projects: [ctf, metrics, chain, cricket],
    gyro,
    spire,
  };
}

function UniverseScene({ reduced }: { reduced: boolean }) {
  const { gl, camera, size } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const gimbalsRef = useRef<THREE.Group>(null);
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const coreMatRef = useRef<THREE.ShaderMaterial>(null);
  const auraMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);
  const ptrLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const fogRef = useRef<THREE.FogExp2>(null);
  const [envTex, setEnvTex] = useState<THREE.Texture | null>(null);

  // Build procedural studio reflection environment once
  useEffect(() => {
    const tex = buildStudioEnvironment(gl);
    const frame = requestAnimationFrame(() => setEnvTex(tex));
    return () => {
      cancelAnimationFrame(frame);
      tex.dispose();
    };
  }, [gl]);

  // Pre-allocated animation state & scratch objects (zero GC pressure in useFrame)
  const smooth = useRef({
    morph: 0.25,
    fracture: 0.18,
    heat: 0.35,
    explode: 0.05,
    ringScale: 1.0,
    gx: 0,
    gy: 0,
    gz: 0,
    cx: 0,
    cy: 0.12,
    cz: 7.4,
    px: 0,
    py: 0,
    vel: 0,
    accent: new THREE.Color("#ff6332"),
    targetAccent: new THREE.Color("#ff6332"),
    look: new THREE.Vector3(0, 0, 0),
    targetLook: new THREE.Vector3(0, 0, 0),
  });

  const dummyRef = useRef<THREE.Object3D | null>(null);
  const currentShardPosRef = useRef<Float32Array | null>(null);
  const formations = useMemo(() => buildShardFormations(), []);

  // Initialize shard positions & dummy once
  useEffect(() => {
    dummyRef.current = new THREE.Object3D();
    const buf = new Float32Array(SHARD_COUNT * 3);
    buf.set(formations.accretion);
    currentShardPosRef.current = buf;
  }, [formations]);

  const coreUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0.25 },
      uFracture: { value: 0.18 },
      uHeat: { value: 0.35 },
      uVelocity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color("#ff6332") },
    }),
    [],
  );

  const auraUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color("#ff6332") },
      uIntensity: { value: 0.9 },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    [],
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uAccent: { value: new THREE.Color("#ff6332") },
    }),
    [],
  );

  const dustAttrs = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3);
    const scale = new Float32Array(DUST_COUNT);
    const phase = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = i * 2.39996;
      const r = 3.2 + ((i * 13) % 100) * 0.11;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (((i * 29) % 100) / 100 - 0.5) * 11;
      pos[i * 3 + 2] = -2 - ((i * 17) % 100) * 0.16;
      scale[i] = 0.45 + ((i * 7) % 10) * 0.12;
      phase[i] = i * 0.41;
    }
    return { pos, scale, phase };
  }, []);

  const bladeDefs = useMemo(
    () =>
      Array.from({ length: BLADE_COUNT }, (_, i) => {
        const angle = (i / BLADE_COUNT) * Math.PI * 2;
        const radius = 1.72 + (i % 2) * 0.24;
        const arc = Math.PI * (0.36 + (i % 3) * 0.08);
        return { angle, radius, arc, tilt: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 3) * 0.18) };
      }),
    [],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const t = reduced ? 0.5 : state.clock.elapsedTime;
    const s = smooth.current;
    const isMobile = size.width < 768;

    const target = getSceneTarget(sceneState.scene, sceneState.projectIndex, isMobile);
    const inspectBoost = sceneState.inspected ? 0.95 : 0;

    // Smoothly damp all continuous visual channels
    const dampRate = reduced ? 30 : 4.6;
    s.morph = THREE.MathUtils.damp(s.morph, target.morph + inspectBoost * 0.4, dampRate, dt);
    s.fracture = THREE.MathUtils.damp(s.fracture, target.fracture + inspectBoost * 0.8, dampRate, dt);
    s.heat = THREE.MathUtils.damp(s.heat, target.heat + inspectBoost * 0.45 + sceneState.skillPulse * 0.4, dampRate, dt);
    s.explode = THREE.MathUtils.damp(s.explode, target.explode + inspectBoost * 0.9, dampRate, dt);
    s.ringScale = THREE.MathUtils.damp(s.ringScale, target.ringScale + inspectBoost * 0.24, dampRate, dt);

    s.gx = THREE.MathUtils.damp(s.gx, target.groupPos[0], dampRate, dt);
    s.gy = THREE.MathUtils.damp(s.gy, target.groupPos[1], dampRate, dt);
    s.gz = THREE.MathUtils.damp(s.gz, target.groupPos[2], dampRate, dt);

    s.px = THREE.MathUtils.damp(s.px, reduced ? 0 : sceneState.pointerX, 6.5, dt);
    s.py = THREE.MathUtils.damp(s.py, reduced ? 0 : sceneState.pointerY, 6.5, dt);
    s.vel = THREE.MathUtils.damp(s.vel, reduced ? 0 : sceneState.velocity, 7.0, dt);

    s.cx = THREE.MathUtils.damp(s.cx, target.camPos[0] + s.px * 0.55, 3.8, dt);
    s.cy = THREE.MathUtils.damp(s.cy, target.camPos[1] - s.py * 0.38, 3.8, dt);
    s.cz = THREE.MathUtils.damp(s.cz, target.camPos[2] - Math.abs(s.vel) * 0.22, 3.8, dt);

    s.targetLook.set(target.lookAt[0] + s.px * 0.16, target.lookAt[1] - s.py * 0.12, target.lookAt[2]);
    s.look.lerp(s.targetLook, Math.min(1, dt * 4.5));

    s.targetAccent.copy(target.accent);
    s.accent.lerp(s.targetAccent, Math.min(1, dt * 4.2));

    // Apply camera choreography
    camera.position.set(s.cx, s.cy, s.cz);
    camera.lookAt(s.look);

    // Update shader uniforms via material refs
    const cUniforms = coreMatRef.current?.uniforms;
    if (cUniforms) {
      cUniforms.uTime.value = t;
      cUniforms.uMorph.value = s.morph;
      cUniforms.uFracture.value = s.fracture;
      cUniforms.uHeat.value = s.heat;
      cUniforms.uVelocity.value = s.vel;
      cUniforms.uPointer.value.set(s.px, s.py);
      cUniforms.uAccent.value.copy(s.accent);
    }

    const aUniforms = auraMatRef.current?.uniforms;
    if (aUniforms) {
      aUniforms.uTime.value = t;
      aUniforms.uAccent.value.copy(s.accent);
      aUniforms.uIntensity.value = 0.78 + s.heat * 0.32;
      aUniforms.uCenter.value.set(
        THREE.MathUtils.clamp(0.5 + s.gx * 0.08, 0.2, 0.8),
        THREE.MathUtils.clamp(0.5 + s.gy * 0.08, 0.25, 0.75),
      );
    }

    const dUniforms = dustMatRef.current?.uniforms;
    if (dUniforms) {
      dUniforms.uTime.value = t;
      dUniforms.uVelocity.value = s.vel;
      dUniforms.uAccent.value.copy(s.accent);
    }

    // Update dynamic lighting
    if (ptrLightRef.current) {
      ptrLightRef.current.position.set(s.gx + s.px * 3.8, s.gy - s.py * 2.8, 3.6);
      ptrLightRef.current.color.copy(s.accent);
      ptrLightRef.current.intensity = 18 + s.heat * 10;
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(s.accent);
    }

    // Update sculpture root transform
    const root = rootRef.current;
    if (root) {
      root.position.set(s.gx, s.gy + (reduced ? 0 : Math.sin(t * 0.55) * 0.07), s.gz);
      root.rotation.y = (reduced ? 0.3 : t * 0.14) + sceneState.scroll * Math.PI * 2.2 + s.px * 0.42;
      root.rotation.x = Math.sin(sceneState.scroll * Math.PI * 3) * 0.22 + s.py * 0.28;
    }

    // Articulated curved sculptural blades separate and unfurl on scroll/inspect
    const blades = bladesRef.current;
    if (blades) {
      for (let i = 0; i < blades.children.length; i++) {
        const mesh = blades.children[i];
        const def = bladeDefs[i];
        const radialOffset = s.explode * (0.55 + (i % 3) * 0.22);
        const helixSpin = s.explode * 0.85 + t * 0.18 * (i % 2 === 0 ? 1 : -1);
        const angle = def.angle + helixSpin * 0.35;
        mesh.position.set(
          Math.cos(angle) * radialOffset * 0.85,
          Math.sin(i * 1.4 + t * 0.6) * s.explode * 0.32,
          Math.sin(angle) * radialOffset * 0.85,
        );
        mesh.rotation.set(
          def.tilt + s.explode * 0.65 * Math.sin(i + t * 0.3),
          angle,
          def.tilt * 0.7 + s.fracture * 0.4,
        );
        mesh.scale.setScalar(s.ringScale);
      }
    }

    // Gimbal orbital rings
    const gimbals = gimbalsRef.current;
    if (gimbals) {
      gimbals.scale.setScalar(s.ringScale);
      const [g0, g1, g2] = gimbals.children;
      if (g0) {
        g0.rotation.set(0.5 + t * 0.21 + s.explode * 0.5, t * 0.14, 0.2);
      }
      if (g1) {
        g1.rotation.set(-0.7 + s.fracture * 0.8, 0.3 + t * 0.18, t * 0.12);
      }
      if (g2) {
        g2.rotation.set(0.2, -0.4 - t * 0.15, 0.9 + s.explode * 0.6);
      }
    }

    // Choose target formation for InstancedMesh shards
    let targetBuffer = formations.accretion;
    if (sceneState.scene === "transform" || sceneState.scene === "about") {
      targetBuffer = formations.lattice;
    } else if (sceneState.scene === "projects") {
      targetBuffer = formations.projects[sceneState.projectIndex] ?? formations.projects[0];
    } else if (sceneState.scene === "skills") {
      targetBuffer = formations.gyro;
    } else if (sceneState.scene === "achievements") {
      targetBuffer = formations.spire;
    }

    const shards = shardsRef.current;
    const dummy = dummyRef.current;
    const currentShardPos = currentShardPosRef.current;
    if (shards && dummy && currentShardPos) {
      const lerpAlpha = reduced ? 1 : Math.min(1, dt * 4.4);
      const ptrWorldX = s.px * 2.8;
      const ptrWorldY = -s.py * 2.2;

      for (let i = 0; i < SHARD_COUNT; i++) {
        const idx = i * 3;
        const tx = targetBuffer[idx];
        const ty = targetBuffer[idx + 1];
        const tz = targetBuffer[idx + 2];

        currentShardPos[idx] += (tx - currentShardPos[idx]) * lerpAlpha;
        currentShardPos[idx + 1] += (ty - currentShardPos[idx + 1]) * lerpAlpha;
        currentShardPos[idx + 2] += (tz - currentShardPos[idx + 2]) * lerpAlpha;

        let px = currentShardPos[idx];
        let py = currentShardPos[idx + 1];
        const pz = currentShardPos[idx + 2];

        // Local pointer ripple repulsion in sculpture space
        const dx = px - ptrWorldX;
        const dy = py - ptrWorldY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 2.2 && distSq > 0.0001) {
          const push = (1 - distSq / 2.2) * 0.32;
          px += (dx / Math.sqrt(distSq)) * push;
          py += (dy / Math.sqrt(distSq)) * push;
        }

        dummy.position.set(
          px,
          py + (reduced ? 0 : Math.sin(t * 1.1 + i * 0.37) * 0.04),
          pz,
        );
        dummy.rotation.set(t * 0.5 + i * 0.2, t * 0.4 + i * 0.3, i * 0.15);
        const baseScale = 0.035 + (i % 5) * 0.011;
        dummy.scale.set(baseScale, baseScale * 1.65, baseScale);
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    }

    // Subtle atmospheric fog tint
    if (fogRef.current) {
      fogRef.current.color.set("#060709").lerp(s.accent, 0.045);
    }
  });

  return (
    <>
      {envTex && <primitive object={envTex} attach="environment" />}
      <color attach="background" args={["#060709"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#060709", 0.048]} />

      {/* Studio & Reactive Lighting */}
      <ambientLight intensity={0.22} color="#9db4d8" />
      <directionalLight position={[5, 6, 4]} intensity={1.8} color="#f5f4ee" />
      <directionalLight
        ref={rimLightRef}
        position={[-6, -3, -4]}
        intensity={2.4}
        color="#ff6332"
      />
      <pointLight
        ref={ptrLightRef}
        position={[0, 0, 3.6]}
        intensity={20}
        distance={12}
        decay={1.8}
        color="#ff6332"
      />

      {/* Volumetric Atmospheric Backdrop */}
      <mesh position={[0, 0, -9]} scale={[26, 16, 1]}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={auraMatRef}
          vertexShader={auraVertex}
          fragmentShader={auraFragment}
          uniforms={auraUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Deep Spatial Dust / Warp Starfield */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustAttrs.pos, 3]} />
          <bufferAttribute attach="attributes-aScale" args={[dustAttrs.scale, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[dustAttrs.phase, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={dustMatRef}
          vertexShader={dustVertex}
          fragmentShader={dustFragment}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Main Kinetic Sculpture Assembly */}
      <group ref={rootRef}>
        {/* Morphing Obsidian-Chrome Singularity Core */}
        <mesh>
          <sphereGeometry args={[1.28, 72, 48]} />
          <shaderMaterial
            ref={coreMatRef}
            vertexShader={coreVertex}
            fragmentShader={coreFragment}
            uniforms={coreUniforms}
          />
        </mesh>

        {/* Sculpted Curved Chrome Ribbons & Arcs */}
        <group ref={bladesRef}>
          {bladeDefs.map((b, i) => (
            <mesh key={i}>
              <torusGeometry args={[b.radius, 0.036, 10, 38, b.arc]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? "#181a20" : "#b8c4d8"}
                metalness={0.94}
                roughness={i % 3 === 0 ? 0.24 : 0.11}
                envMapIntensity={1.6}
              />
            </mesh>
          ))}
        </group>

        {/* Precision Gimbal Orbital Rings */}
        <group ref={gimbalsRef}>
          <mesh>
            <torusGeometry args={[2.18, 0.015, 10, 84]} />
            <meshStandardMaterial
              color="#d8e0ee"
              metalness={0.96}
              roughness={0.1}
              envMapIntensity={1.7}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[2.62, 0.011, 10, 84]} />
            <meshStandardMaterial
              color="#ff7446"
              metalness={0.85}
              roughness={0.18}
              emissive="#ff4719"
              emissiveIntensity={0.28}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[3.04, 0.009, 8, 96]} />
            <meshStandardMaterial
              color="#8da0bf"
              metalness={0.92}
              roughness={0.16}
              envMapIntensity={1.4}
            />
          </mesh>
        </group>

        {/* 144 Instanced Metallic Prism Shards (1 Draw Call) */}
        <instancedMesh ref={shardsRef} args={[undefined, undefined, SHARD_COUNT]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#d8e2f2"
            metalness={0.95}
            roughness={0.12}
            envMapIntensity={1.6}
          />
        </instancedMesh>
      </group>
    </>
  );
}

export default function UniverseCanvas({
  reduced,
  onReady,
}: {
  reduced: boolean;
  onReady: (ready: boolean) => void;
}) {
  useEffect(() => {
    onReady(true);
  }, [onReady]);

  return (
    <Canvas
      aria-hidden="true"
      frameloop={reduced ? "demand" : "always"}
      dpr={[1, typeof window !== "undefined" && window.innerWidth < 800 ? 1 : 1.5]}
      camera={{ position: [0, 0.12, 7.4], fov: 44, near: 0.1, far: 45 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onReady(false);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          onReady(true);
        });
      }}
    >
      <UniverseScene reduced={reduced} />
    </Canvas>
  );
}
