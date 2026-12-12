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

const VANE_COUNT = 96;
const DUST_COUNT = 420;
const FIN_COUNT = 8;

const PALETTE = {
  copper: new THREE.Color("#ff6b3d"),
  indigo: new THREE.Color("#7c9cff"),
  mint: new THREE.Color("#5ce1b8"),
  gold: new THREE.Color("#eab85d"),
  crimson: new THREE.Color("#ff4726"),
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
    { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], scale: [16, 4.5], color: "#f4f7ff", intensity: 3.6 },
    { pos: [8.5, 1.5, 2], rot: [0, -Math.PI / 2, 0], scale: [10, 1.8], color: "#ff7242", intensity: 3.4 },
    { pos: [-8.5, 2.0, 3], rot: [0, Math.PI / 2, 0], scale: [11, 2.8], color: "#90b4ff", intensity: 3.0 },
    { pos: [0, -7.5, 2], rot: [-Math.PI / 2, 0, 0], scale: [14, 6], color: "#252b38", intensity: 1.5 },
    { pos: [0, 2.5, 9], rot: [0, Math.PI, 0], scale: [12, 0.7], color: "#ffffff", intensity: 1.8 },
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

  const target = pmrem.fromScene(envScene, 0.03);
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
        groupPos: [isMobile ? 0 : 1.05, isMobile ? 0.58 : 0.16, 0],
        camPos: [0, 0.1, isMobile ? 9.5 : 7.6],
        lookAt: [0, 0, 0],
        morph: 0.18,
        fracture: 0.06,
        heat: 0.22,
        explode: 0.08,
        accent: PALETTE.copper,
        ringScale: 1.04,
      };
    case "transform":
      return {
        groupPos: [0, 0, 0],
        camPos: [isMobile ? 0.35 : 0.9, -0.15, isMobile ? 6.5 : 4.75],
        lookAt: [isMobile ? 0 : -0.2, 0, 0],
        morph: 0.85,
        fracture: 0.95,
        heat: 0.82,
        explode: 1.2,
        accent: PALETTE.copper,
        ringScale: 1.32,
      };
    case "about":
      return {
        groupPos: [isMobile ? 0 : -2.2, isMobile ? 1.35 : 0.05, -0.35],
        camPos: [0, 0.05, isMobile ? 9.4 : 7.6],
        lookAt: [0, 0, 0],
        morph: 0.42,
        fracture: 0.38,
        heat: 0.38,
        explode: 0.65,
        accent: PALETTE.copper,
        ringScale: 1.06,
      };
    case "projects":
      return {
        groupPos: [isMobile ? 0 : 2.25, isMobile ? 1.4 : 0.05, -0.45],
        camPos: [0, 0.08, isMobile ? 9.2 : 7.5],
        lookAt: [0, 0, 0],
        morph: 0.65,
        fracture: 0.62,
        heat: 0.72,
        explode: 0.9,
        accent: PROJECT_COLORS[projectIdx] ?? PALETTE.copper,
        ringScale: 1.12,
      };
    case "skills":
      return {
        groupPos: [0, 0, -1.8],
        camPos: [0, 0.1, isMobile ? 9.8 : 8.2],
        lookAt: [0, 0, 0],
        morph: 0.45,
        fracture: 0.28,
        heat: 0.44,
        explode: 1.05,
        accent: PALETTE.indigo,
        ringScale: 1.28,
      };
    case "achievements":
      return {
        groupPos: [isMobile ? 0 : 2.1, isMobile ? 1.25 : 0.05, -0.4],
        camPos: [0, 0.05, isMobile ? 9.4 : 7.6],
        lookAt: [0, 0, 0],
        morph: 0.78,
        fracture: 0.85,
        heat: 0.98,
        explode: 0.75,
        accent: PALETTE.crimson,
        ringScale: 1.16,
      };
    case "contact":
      return {
        groupPos: [0, isMobile ? 0.55 : -0.15, -1.2],
        camPos: [0, 0.05, isMobile ? 10.6 : 9.2],
        lookAt: [0, 0, 0],
        morph: 0.14,
        fracture: 0.1,
        heat: 0.32,
        explode: 0.3,
        accent: PALETTE.copper,
        ringScale: 1.2,
      };
  }
}

function buildVaneFormations() {
  const makeBuffer = () => new Float32Array(VANE_COUNT * 3);
  const orbitalRing = makeBuffer();
  const meridianWall = makeBuffer();
  const ctf = makeBuffer();
  const metrics = makeBuffer();
  const chain = makeBuffer();
  const cricket = makeBuffer();
  const gyro = makeBuffer();
  const spire = makeBuffer();

  for (let i = 0; i < VANE_COUNT; i++) {
    const idx = i * 3;
    const t = i / VANE_COUNT;
    const angle = t * Math.PI * 2;

    // 1. Hero: Sleek tilted turbine/horizon ring (no noisy spikes!)
    const ringTrack = i % 2 === 0 ? 2.45 : 2.88;
    const rx = Math.cos(angle) * ringTrack;
    const rz = Math.sin(angle) * ringTrack;
    const ry = rx * 0.28 + Math.sin(angle * 2) * 0.14;
    orbitalRing[idx] = rx;
    orbitalRing[idx + 1] = ry;
    orbitalRing[idx + 2] = rz;

    // 2. Architectural Meridian Columns (About / Transform)
    const cols = 12;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const u = (col / (cols - 1) - 0.5) * 4.5;
    const v = (row / (VANE_COUNT / cols - 1) - 0.5) * 3.6;
    meridianWall[idx] = u;
    meridianWall[idx + 1] = v;
    meridianWall[idx + 2] = Math.cos(u * 0.75) * 0.65;

    // 3a. CTFProof: Orthogonal Containment Lock Grid
    const layer = i % 2;
    const side = 1.85 + layer * 0.55;
    const a = (Math.floor(i / 2) / (VANE_COUNT / 2)) * Math.PI * 2;
    ctf[idx] = Math.sign(Math.cos(a)) * Math.min(side, Math.abs(Math.cos(a) * side * 1.35));
    ctf[idx + 1] = Math.sign(Math.sin(a)) * Math.min(side, Math.abs(Math.sin(a) * side * 1.35));
    ctf[idx + 2] = ((i % 8) - 3.5) * 0.34;

    // 3b. GameMetrics: Harmonic Equalizer Wave
    const wx = (t - 0.5) * 5.2;
    const strand = i % 2 === 0 ? 1 : -1;
    metrics[idx] = wx;
    metrics[idx + 1] = Math.sin(wx * 1.55) * 1.05 * strand;
    metrics[idx + 2] = Math.cos(wx * 1.3) * 0.85 * strand;

    // 3c. GameChain: Interlocked Torus Chain
    const p = t * Math.PI * 2;
    const q = p * 3;
    const tubeR = 1.45 + 0.5 * Math.cos(q);
    chain[idx] = tubeR * Math.cos(p * 2);
    chain[idx + 1] = tubeR * Math.sin(p * 2);
    chain[idx + 2] = 0.75 * Math.sin(q);

    // 3d. Cricket Analytics: Parabolic Trajectory Arcs
    const arcId = i % 6;
    const step = Math.floor(i / 6) / (VANE_COUNT / 6);
    const az = (arcId / 6 - 0.42) * Math.PI * 0.85;
    const dist = step * 3.1;
    cricket[idx] = Math.sin(az) * dist * 1.25 - 0.3;
    cricket[idx + 1] = Math.sin(step * Math.PI) * (1.55 + (arcId % 3) * 0.4) - 0.85;
    cricket[idx + 2] = Math.cos(az) * dist * 0.85 - 0.5;

    // 4. Gyroscopic Dome (Skills)
    const band = i % 3;
    const bandA = (Math.floor(i / 3) / (VANE_COUNT / 3)) * Math.PI * 2;
    const gr = 2.75 + band * 0.38;
    if (band === 0) {
      gyro[idx] = Math.cos(bandA) * gr;
      gyro[idx + 1] = Math.sin(bandA) * gr * 0.35;
      gyro[idx + 2] = Math.sin(bandA) * gr * 0.92;
    } else if (band === 1) {
      gyro[idx] = Math.cos(bandA) * gr * 0.42;
      gyro[idx + 1] = Math.sin(bandA) * gr;
      gyro[idx + 2] = Math.cos(bandA) * gr * 0.88;
    } else {
      gyro[idx] = Math.cos(bandA) * gr * 0.88;
      gyro[idx + 1] = Math.sin(bandA) * gr * 0.88;
      gyro[idx + 2] = Math.sin(bandA * 2) * 0.6;
    }

    // 5. TRIVARNA Obelisk & Shockwave Ring (Achievements)
    if (i < 60) {
      const h = (i / 60 - 0.5) * 4.2;
      const sr = 0.88 + Math.abs(h) * 0.14;
      const sa = i * 0.95;
      spire[idx] = Math.cos(sa) * sr;
      spire[idx + 1] = h;
      spire[idx + 2] = Math.sin(sa) * sr;
    } else {
      const ringA = ((i - 60) / (VANE_COUNT - 60)) * Math.PI * 2;
      const rr = 2.45;
      spire[idx] = Math.cos(ringA) * rr;
      spire[idx + 1] = -0.95;
      spire[idx + 2] = Math.sin(ringA) * rr;
    }
  }

  return {
    orbitalRing,
    meridianWall,
    projects: [ctf, metrics, chain, cricket],
    gyro,
    spire,
  };
}

function UniverseScene({ reduced }: { reduced: boolean }) {
  const { gl, camera, size } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const chromeKnotRef = useRef<THREE.Mesh>(null);
  const obsidianKnotRef = useRef<THREE.Mesh>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const gimbalsRef = useRef<THREE.Group>(null);
  const vanesRef = useRef<THREE.InstancedMesh>(null);

  const chromeMatRef = useRef<THREE.ShaderMaterial>(null);
  const obsidianMatRef = useRef<THREE.ShaderMaterial>(null);
  const auraMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);

  const ptrLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const fogRef = useRef<THREE.FogExp2>(null);
  const [envTex, setEnvTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const tex = buildStudioEnvironment(gl);
    const frame = requestAnimationFrame(() => setEnvTex(tex));
    return () => {
      cancelAnimationFrame(frame);
      tex.dispose();
    };
  }, [gl]);

  const smooth = useRef({
    morph: 0.18,
    fracture: 0.06,
    heat: 0.22,
    explode: 0.08,
    ringScale: 1.04,
    gx: 1.05,
    gy: 0.16,
    gz: 0,
    cx: 0,
    cy: 0.1,
    cz: 7.6,
    px: 0,
    py: 0,
    vel: 0,
    time: 0,
    accent: new THREE.Color("#ff6b3d"),
    targetAccent: new THREE.Color("#ff6b3d"),
    look: new THREE.Vector3(0, 0, 0),
    targetLook: new THREE.Vector3(0, 0, 0),
  });

  const dummyRef = useRef<THREE.Object3D | null>(null);
  const currentVanePosRef = useRef<Float32Array | null>(null);
  const formations = useMemo(() => buildVaneFormations(), []);

  useEffect(() => {
    dummyRef.current = new THREE.Object3D();
    const buf = new Float32Array(VANE_COUNT * 3);
    buf.set(formations.orbitalRing);
    currentVanePosRef.current = buf;
  }, [formations]);

  const chromeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0.18 },
      uFracture: { value: 0.06 },
      uHeat: { value: 0.22 },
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
      uHeat: { value: 0.22 },
      uVelocity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAccent: { value: new THREE.Color("#ff6b3d") },
      uMode: { value: 1.0 },
    }),
    [],
  );

  const auraUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color("#ff6b3d") },
      uIntensity: { value: 0.75 },
      uCenter: { value: new THREE.Vector2(0.55, 0.5) },
    }),
    [],
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uAccent: { value: new THREE.Color("#ff6b3d") },
    }),
    [],
  );

  const dustAttrs = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3);
    const scale = new Float32Array(DUST_COUNT);
    const phase = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = i * 2.39996;
      const r = 3.5 + ((i * 13) % 100) * 0.11;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (((i * 29) % 100) / 100 - 0.5) * 11;
      pos[i * 3 + 2] = -2.5 - ((i * 17) % 100) * 0.16;
      scale[i] = 0.4 + ((i * 7) % 10) * 0.1;
      phase[i] = i * 0.41;
    }
    return { pos, scale, phase };
  }, []);

  // Architectural crescent fin descriptors
  const finDefs = useMemo(
    () =>
      Array.from({ length: FIN_COUNT }, (_, i) => {
        const angle = (i / FIN_COUNT) * Math.PI * 2;
        const radius = 1.92 + (i % 2) * 0.28;
        const arc = Math.PI * (0.28 + (i % 3) * 0.06);
        return { angle, radius, arc, tilt: (i % 2 === 0 ? 1 : -1) * (0.38 + (i % 3) * 0.15) };
      }),
    [],
  );

  useFrame((_state, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const s = smooth.current;
    if (!reduced) s.time += dt;
    const t = reduced ? 0.4 : s.time;
    const isMobile = size.width < 768;

    const target = getSceneTarget(sceneState.scene, sceneState.projectIndex, isMobile);
    const inspectBoost = sceneState.inspected ? 0.95 : 0;

    const dampRate = reduced ? 30 : 4.6;
    s.morph = THREE.MathUtils.damp(s.morph, target.morph + inspectBoost * 0.35, dampRate, dt);
    s.fracture = THREE.MathUtils.damp(s.fracture, target.fracture + inspectBoost * 0.85, dampRate, dt);
    s.heat = THREE.MathUtils.damp(s.heat, target.heat + inspectBoost * 0.45 + sceneState.skillPulse * 0.35, dampRate, dt);
    s.explode = THREE.MathUtils.damp(s.explode, target.explode + inspectBoost * 0.9, dampRate, dt);
    s.ringScale = THREE.MathUtils.damp(s.ringScale, target.ringScale + inspectBoost * 0.22, dampRate, dt);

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

    camera.position.set(s.cx, s.cy, s.cz);
    camera.lookAt(s.look);

    for (const matRef of [chromeMatRef, obsidianMatRef]) {
      const u = matRef.current?.uniforms;
      if (u) {
        u.uTime.value = t;
        u.uMorph.value = s.morph;
        u.uFracture.value = s.fracture;
        u.uHeat.value = s.heat;
        u.uVelocity.value = s.vel;
        u.uPointer.value.set(s.px, s.py);
        u.uAccent.value.copy(s.accent);
      }
    }

    const aU = auraMatRef.current?.uniforms;
    if (aU) {
      aU.uTime.value = t;
      aU.uAccent.value.copy(s.accent);
      aU.uIntensity.value = 0.65 + s.heat * 0.28;
      aU.uCenter.value.set(
        THREE.MathUtils.clamp(0.5 + s.gx * 0.08, 0.2, 0.8),
        THREE.MathUtils.clamp(0.5 + s.gy * 0.08, 0.25, 0.75),
      );
    }

    const dU = dustMatRef.current?.uniforms;
    if (dU) {
      dU.uTime.value = t;
      dU.uVelocity.value = s.vel;
      dU.uAccent.value.copy(s.accent);
    }

    if (ptrLightRef.current) {
      ptrLightRef.current.position.set(s.gx + s.px * 3.8, s.gy - s.py * 2.8, 3.8);
      ptrLightRef.current.color.copy(s.accent);
      ptrLightRef.current.intensity = 16 + s.heat * 8;
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(s.accent);
    }

    // Sculpture root orientation
    const root = rootRef.current;
    if (root) {
      root.position.set(s.gx, s.gy + (reduced ? 0 : Math.sin(t * 0.5) * 0.06), s.gz);
      root.rotation.y = (reduced ? 0.35 : t * 0.14) + sceneState.scroll * Math.PI * 2.2 + s.px * 0.45;
      root.rotation.x = 0.18 + Math.sin(sceneState.scroll * Math.PI * 3) * 0.2 + s.py * 0.26;
    }

    // Interlocking Chrome & Obsidian ribbons part cleanly when fractured/scrolling
    const sep = s.fracture * 0.48;
    if (chromeKnotRef.current) {
      chromeKnotRef.current.position.set(sep * 0.65, sep * 0.22, 0);
      chromeKnotRef.current.rotation.z = t * 0.08 + s.fracture * 0.45;
    }
    if (obsidianKnotRef.current) {
      obsidianKnotRef.current.position.set(-sep * 0.65, -sep * 0.22, -sep * 0.3);
      obsidianKnotRef.current.rotation.set(Math.PI * 0.35, t * -0.11, s.fracture * -0.55);
      obsidianKnotRef.current.scale.setScalar(0.84 + s.fracture * 0.12);
    }

    // Architectural crescent fins fan open cleanly
    const blades = bladesRef.current;
    if (blades) {
      for (let i = 0; i < blades.children.length; i++) {
        const mesh = blades.children[i];
        const def = finDefs[i];
        const radialOffset = s.explode * (0.5 + (i % 2) * 0.25);
        const angle = def.angle + t * 0.12 * (i % 2 === 0 ? 1 : -1) + s.explode * 0.35;
        mesh.position.set(
          Math.cos(angle) * radialOffset * 0.85,
          Math.sin(i * 1.2 + t * 0.45) * s.explode * 0.25,
          Math.sin(angle) * radialOffset * 0.85,
        );
        mesh.rotation.set(
          def.tilt + s.explode * 0.55 * Math.sin(i + t * 0.25),
          angle,
          def.tilt * 0.6,
        );
        mesh.scale.set(s.ringScale, s.ringScale * 0.35, s.ringScale * 1.35);
      }
    }

    // Chamfered architectural gimbal rings
    const gimbals = gimbalsRef.current;
    if (gimbals) {
      gimbals.scale.setScalar(s.ringScale);
      const [g0, g1, g2] = gimbals.children;
      if (g0) g0.rotation.set(0.45 + t * 0.16 + s.explode * 0.45, t * 0.1, 0.22);
      if (g1) g1.rotation.set(-0.68 + s.fracture * 0.6, 0.35 + t * 0.14, t * 0.09);
      if (g2) g2.rotation.set(0.25, -0.35 - t * 0.12, 0.85 + s.explode * 0.5);
    }

    // Sleek tangential architectural light-vanes
    let targetBuffer = formations.orbitalRing;
    if (sceneState.scene === "transform" || sceneState.scene === "about") {
      targetBuffer = formations.meridianWall;
    } else if (sceneState.scene === "projects") {
      targetBuffer = formations.projects[sceneState.projectIndex] ?? formations.projects[0];
    } else if (sceneState.scene === "skills") {
      targetBuffer = formations.gyro;
    } else if (sceneState.scene === "achievements") {
      targetBuffer = formations.spire;
    }

    const vanes = vanesRef.current;
    const dummy = dummyRef.current;
    const currentPos = currentVanePosRef.current;
    if (vanes && dummy && currentPos) {
      const lerpAlpha = reduced ? 1 : Math.min(1, dt * 4.4);
      const ptrWorldX = s.px * 2.8;
      const ptrWorldY = -s.py * 2.2;

      for (let i = 0; i < VANE_COUNT; i++) {
        const idx = i * 3;
        currentPos[idx] += (targetBuffer[idx] - currentPos[idx]) * lerpAlpha;
        currentPos[idx + 1] += (targetBuffer[idx + 1] - currentPos[idx + 1]) * lerpAlpha;
        currentPos[idx + 2] += (targetBuffer[idx + 2] - currentPos[idx + 2]) * lerpAlpha;

        let px = currentPos[idx];
        let py = currentPos[idx + 1];
        const pz = currentPos[idx + 2];

        const dx = px - ptrWorldX;
        const dy = py - ptrWorldY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 2.2 && distSq > 0.0001) {
          const push = (1 - distSq / 2.2) * 0.28;
          px += (dx / Math.sqrt(distSq)) * push;
          py += (dy / Math.sqrt(distSq)) * push;
        }

        dummy.position.set(
          px,
          py + (reduced ? 0 : Math.sin(t * 0.9 + i * 0.25) * 0.03),
          pz,
        );
        // Orient tangential to orbit around Y axis for sleek architectural flow
        const yaw = Math.atan2(px, pz);
        dummy.rotation.set(0.35, yaw, Math.PI * 0.5 + Math.sin(t * 0.4 + i * 0.1) * 0.15);
        dummy.scale.set(1, 1 + (i % 3) * 0.35, 1);
        dummy.updateMatrix();
        vanes.setMatrixAt(i, dummy.matrix);
      }
      vanes.instanceMatrix.needsUpdate = true;
    }

    if (fogRef.current) {
      fogRef.current.color.set("#060709").lerp(s.accent, 0.035);
    }
  });

  return (
    <>
      {envTex && <primitive object={envTex} attach="environment" />}
      <color attach="background" args={["#060709"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#060709", 0.045]} />

      <ambientLight intensity={0.28} color="#a4badc" />
      <directionalLight position={[5, 7, 4]} intensity={2.1} color="#f8f9fc" />
      <directionalLight
        ref={rimLightRef}
        position={[-6, -3, -4]}
        intensity={2.2}
        color="#ff6b3d"
      />
      <pointLight
        ref={ptrLightRef}
        position={[0, 0, 3.8]}
        intensity={18}
        distance={13}
        decay={1.8}
        color="#ff6b3d"
      />

      {/* Subtle Atmospheric Aura */}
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

      {/* Deep Space Dust */}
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

      {/* Main Kinetic Liquid-Chrome & Obsidian Sculpture */}
      <group ref={rootRef}>
        {/* Primary Sweeping Liquid-Chrome Trefoil Ribbon */}
        <mesh ref={chromeKnotRef} scale={[1.05, 1.05, 0.72]}>
          <torusKnotGeometry args={[1.14, 0.22, 200, 36, 2, 3]} />
          <shaderMaterial
            ref={chromeMatRef}
            vertexShader={coreVertex}
            fragmentShader={coreFragment}
            uniforms={chromeUniforms}
          />
        </mesh>

        {/* Secondary Interlocking Obsidian-Graphite Ribbon */}
        <mesh ref={obsidianKnotRef} scale={[0.84, 0.84, 0.62]}>
          <torusKnotGeometry args={[1.02, 0.14, 180, 28, 3, 2]} />
          <shaderMaterial
            ref={obsidianMatRef}
            vertexShader={coreVertex}
            fragmentShader={coreFragment}
            uniforms={obsidianUniforms}
          />
        </mesh>

        {/* Sculpted Architectural Blade Fins */}
        <group ref={bladesRef}>
          {finDefs.map((b, i) => (
            <mesh key={i}>
              <torusGeometry args={[b.radius, 0.042, 4, 48, b.arc]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? "#d2dced" : "#1a1e28"}
                metalness={0.96}
                roughness={i % 2 === 0 ? 0.1 : 0.22}
                envMapIntensity={1.75}
              />
            </mesh>
          ))}
        </group>

        {/* Precision Chamfered Gimbal Rings (4-sided architectural bevel) */}
        <group ref={gimbalsRef}>
          <mesh>
            <torusGeometry args={[2.24, 0.018, 4, 108]} />
            <meshStandardMaterial
              color="#dce4f2"
              metalness={0.97}
              roughness={0.09}
              envMapIntensity={1.8}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[2.68, 0.013, 4, 108]} />
            <meshStandardMaterial
              color="#ff7a4d"
              metalness={0.88}
              roughness={0.16}
              emissive="#ff4d1a"
              emissiveIntensity={0.22}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[3.12, 0.011, 4, 120]} />
            <meshStandardMaterial
              color="#8ba0c4"
              metalness={0.94}
              roughness={0.14}
              envMapIntensity={1.5}
            />
          </mesh>
        </group>

        {/* 96 Sleek Tangential Architectural Micro-Vanes (1 Draw Call) */}
        <instancedMesh ref={vanesRef} args={[undefined, undefined, VANE_COUNT]}>
          <boxGeometry args={[0.022, 0.26, 0.008]} />
          <meshStandardMaterial
            color="#d6e0f0"
            metalness={0.95}
            roughness={0.12}
            envMapIntensity={1.65}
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
      camera={{ position: [0, 0.1, 7.6], fov: 44, near: 0.1, far: 45 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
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
