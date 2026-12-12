"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  evaluateCameraAtProgress,
  getStationForProgress,
  worldState,
} from "@/lib/world-data";
import { auraFragment, auraVertex, dustFragment, dustVertex } from "./WorldShaders";
import {
  AboutColonnade,
  AchievementsSpire,
  ContactEclipse,
  HeroSingularity,
  PhilosophyGates,
  ProjectCricketAnalytics,
  ProjectCTFProof,
  ProjectGameChain,
  ProjectGameMetrics,
  SkillsAstrolabe,
  TravelingSwarm,
} from "./WorldStations";

const DUST_COUNT = 680;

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
    { pos: [8.5, 1.5, 2], rot: [0, -Math.PI / 2, 0], scale: [10, 1.8], color: "#ff7242", intensity: 3.2 },
    { pos: [-8.5, 2.0, 3], rot: [0, Math.PI / 2, 0], scale: [11, 2.8], color: "#90b4ff", intensity: 3.0 },
    { pos: [0, -7.5, 2], rot: [-Math.PI / 2, 0, 0], scale: [14, 6], color: "#252b38", intensity: 1.4 },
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

function applyWarpFov(cam: THREE.PerspectiveCamera, nextFov: number) {
  cam.fov = nextFov;
  cam.updateProjectionMatrix();
}

function FlightRig({ reduced }: { reduced: boolean }) {
  const { gl, size } = useThree();
  const [envTex, setEnvTex] = useState<THREE.Texture | null>(null);

  const auraMeshRef = useRef<THREE.Mesh>(null);
  const auraMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const ptrLightRef = useRef<THREE.PointLight>(null);
  const fogRef = useRef<THREE.FogExp2>(null);

  useEffect(() => {
    const tex = buildStudioEnvironment(gl);
    const frame = requestAnimationFrame(() => setEnvTex(tex));
    return () => {
      cancelAnimationFrame(frame);
      tex.dispose();
    };
  }, [gl]);

  const smooth = useRef({
    progress: 0,
    px: 0,
    py: 0,
    vel: 0,
    time: 0,
    camPos: new THREE.Vector3(0, 0.12, 7.8),
    lookAt: new THREE.Vector3(0.95, 0.08, 0),
    tmpCam: new THREE.Vector3(),
    tmpTarget: new THREE.Vector3(),
    accent: new THREE.Color("#ff6b3d"),
    targetAccent: new THREE.Color("#ff6b3d"),
  });

  const auraUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color("#ff6b3d") },
      uIntensity: { value: 0.72 },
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

  // Distribute deep-space starfield along the full 370-unit Z-corridor
  const dustAttrs = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3);
    const scale = new Float32Array(DUST_COUNT);
    const phase = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = i * 2.39996;
      const r = 2.6 + ((i * 19) % 100) * 0.14;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r * 0.75 + (((i * 7) % 10) - 5) * 0.35;
      pos[i * 3 + 2] = 16 - (i / DUST_COUNT) * 372;
      scale[i] = 0.45 + ((i * 11) % 10) * 0.12;
      phase[i] = i * 0.37;
    }
    return { pos, scale, phase };
  }, []);

  useFrame((state, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const s = smooth.current;
    if (!reduced) s.time += dt;
    const t = reduced ? 0.3 : s.time;
    const isMobile = size.width < 768;

    const jumpDist = Math.abs(worldState.progress - s.progress);
    if (reduced || jumpDist > 0.45) {
      s.progress = worldState.progress;
    } else {
      s.progress = THREE.MathUtils.damp(s.progress, worldState.progress, 9.0, dt);
    }
    s.px = THREE.MathUtils.damp(s.px, reduced ? 0 : worldState.pointerX, 6.5, dt);
    s.py = THREE.MathUtils.damp(s.py, reduced ? 0 : worldState.pointerY, 6.5, dt);
    s.vel = THREE.MathUtils.damp(s.vel, reduced ? 0 : worldState.velocity, 7.0, dt);

    const clampedP = THREE.MathUtils.clamp(s.progress, 0, 1);
    evaluateCameraAtProgress(clampedP, s.tmpCam, s.tmpTarget);

    // Pull back slightly on narrow mobile screens so wide monuments fit cleanly
    if (isMobile) {
      s.tmpCam.z += 2.6;
      s.tmpCam.x *= 0.35;
      s.tmpTarget.x *= 0.35;
    }

    // Subtle cursor-driven parallax camera drift
    s.tmpCam.x += s.px * 0.38;
    s.tmpCam.y -= s.py * 0.25;
    s.tmpTarget.x += s.px * 0.14;
    s.tmpTarget.y -= s.py * 0.1;

    // Evaluate directly on spline to avoid double-lag when flying fast or jumping back to top
    s.camPos.copy(s.tmpCam);
    s.lookAt.copy(s.tmpTarget);

    state.camera.position.copy(s.camPos);
    state.camera.lookAt(s.lookAt);

    // Dynamic perspective FOV warp during scroll velocity & hero dive
    const perspCam = state.camera as THREE.PerspectiveCamera;
    const diveBoost = Math.sin(THREE.MathUtils.clamp((clampedP - 0.03) / 0.11, 0, 1) * Math.PI) * 9.5;
    const desiredFov = (isMobile ? 49 : 44) + diveBoost + Math.min(6, Math.abs(s.vel) * 3.5);
    if (Math.abs(perspCam.fov - desiredFov) > 0.05) {
      applyWarpFov(perspCam, THREE.MathUtils.damp(perspCam.fov, desiredFov, 5.5, dt));
    }

    // Station lighting & fog tint interpolation
    const station = getStationForProgress(clampedP);
    s.targetAccent.set(station.accent);
    s.accent.lerp(s.targetAccent, Math.min(1, dt * 4.5));

    if (auraMeshRef.current) {
      auraMeshRef.current.position.set(s.camPos.x, s.camPos.y, s.camPos.z - 22);
      auraMeshRef.current.lookAt(s.camPos);
    }
    if (auraMatRef.current) {
      auraMatRef.current.uniforms.uTime.value = t;
      auraMatRef.current.uniforms.uAccent.value.copy(s.accent);
      auraMatRef.current.uniforms.uIntensity.value = 0.68 + worldState.skillPulse * 0.25;
    }
    if (dustMatRef.current) {
      dustMatRef.current.uniforms.uTime.value = t;
      dustMatRef.current.uniforms.uVelocity.value = s.vel;
      dustMatRef.current.uniforms.uAccent.value.copy(s.accent);
    }
    if (ptrLightRef.current) {
      ptrLightRef.current.position.set(
        s.lookAt.x + s.px * 3.5,
        s.lookAt.y - s.py * 2.5 + 0.5,
        s.camPos.z - 4.2,
      );
      ptrLightRef.current.color.copy(s.accent);
    }
    if (keyLightRef.current) {
      keyLightRef.current.position.set(s.camPos.x + 5, s.camPos.y + 7, s.camPos.z + 2);
    }
    if (fogRef.current) {
      fogRef.current.color.set("#060709").lerp(s.accent, 0.04);
    }
  });

  return (
    <>
      {envTex && <primitive object={envTex} attach="environment" />}
      <color attach="background" args={["#060709"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#060709", 0.044]} />

      <ambientLight intensity={0.34} color="#a6bce0" />
      <directionalLight ref={keyLightRef} position={[5, 7, 10]} intensity={2.1} color="#f7f8fc" />
      <pointLight
        ref={ptrLightRef}
        position={[0, 0, 3]}
        intensity={22}
        distance={22}
        decay={1.6}
        color="#ff6b3d"
      />

      {/* Camera-Tracking Volumetric Atmospheric Horizon */}
      <mesh ref={auraMeshRef} position={[0, 0, -14]} scale={[38, 22, 1]}>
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

      {/* Deep Corridor Starfield */}
      <points frustumCulled={false}>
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

      {/* Shared Morphing Swarm Traveling With Camera */}
      <TravelingSwarm reduced={reduced} />

      {/* 10 Continuous Spatial Monuments Along the 206-Unit Corridor */}
      <HeroSingularity reduced={reduced} />
      <AboutColonnade reduced={reduced} />
      <PhilosophyGates reduced={reduced} />
      <ProjectCTFProof reduced={reduced} />
      <ProjectGameMetrics reduced={reduced} />
      <ProjectGameChain reduced={reduced} />
      <ProjectCricketAnalytics reduced={reduced} />
      <SkillsAstrolabe reduced={reduced} />
      <AchievementsSpire reduced={reduced} />
      <ContactEclipse reduced={reduced} />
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
      camera={{ position: [0, 0.12, 7.8], fov: 44, near: 0.1, far: 54 }}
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
      <FlightRig reduced={reduced} />
    </Canvas>
  );
}
