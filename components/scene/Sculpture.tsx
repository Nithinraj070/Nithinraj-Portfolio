"use client";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useRef, useMemo, Suspense } from "react";
import * as T from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fragment, vertex } from "./material";
type Props = { expanded: boolean; onReady: (v: boolean) => void };
const pieces = [
  [-1.79, 1.1],
  [-0.88, 0.6],
  [0.04, 1.12],
  [1.51, 1.7],
];
function Debris() {
  const positions = useMemo(() => {
    const result: number[] = [];
    for (let i = 0; i < 340; i++) {
      const a = i * 2.39996,
        r = 1.2 + 1.9 * Math.sin(43 * i) ** 2;
      result.push(
        r * Math.sin(a),
        2.65 * Math.sin(i * 71.4),
        r * Math.cos(a) * 0.42,
      );
    }
    return new Float32Array(result);
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ff7637"
        size={0.012}
        transparent
        opacity={0.78}
        toneMapped={false}
      />
    </points>
  );
}
function Monument({ expanded, onReady }: Props) {
  const stone = useLoader(T.TextureLoader, "/basalt.webp");
  const group = useRef<T.Group>(null),
    { invalidate, gl } = useThree();
  const goal = useRef({ x: 0, y: 0, scroll: 0, open: 0 }),
    current = useRef({ x: 0, y: 0, scroll: 0, open: 0 });
  const reduced = useRef(false);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = motion.matches;
      invalidate();
    };
    update();
    const pointer = (e: PointerEvent) => {
      if (
        motion.matches ||
        e.pointerType !== "mouse" ||
        window.scrollY > innerHeight * 2.3
      )
        return;
      goal.current.x = (e.clientX / innerWidth - 0.5) * 0.42;
      goal.current.y = (e.clientY / innerHeight - 0.5) * 0.33;
      invalidate();
    };
    const trigger = ScrollTrigger.create({
      trigger: "#home",
      start: "top top",
      endTrigger: "#about",
      end: "bottom top",
      onUpdate: (self) => {
        goal.current.scroll = self.progress;
        invalidate();
      },
    });
    const lost = () => onReady(false),
      restored = () => {
        onReady(true);
        invalidate();
      };
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    motion.addEventListener("change", update);
    window.addEventListener("pointermove", pointer);
    onReady(true);
    return () => {
      trigger.kill();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener("change", update);
      window.removeEventListener("pointermove", pointer);
    };
  }, [gl, invalidate, onReady]);
  useEffect(() => {
    goal.current.open = expanded ? 1 : 0;
    invalidate();
  }, [expanded, invalidate]);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const c = current.current,
      d = goal.current;
    let moving = false;
    for (const k of ["scroll", "open", "x", "y"] as const) {
      c[k] = reduced.current
        ? d[k]
        : T.MathUtils.damp(c[k], d[k], 8, Math.min(0.06, dt));
      moving ||= Math.abs(d[k] - c[k]) > 0.0002;
    }
    const s = reduced.current ? 0 : c.scroll,
      opening = Math.sin(s * 2.95) * 0.7 + c.open;
    state.camera.position.setZ(9.7 + s * 2.3 + c.open * 1.5);
    g.rotation.set(
      -0.22 + c.y * 0.7 + s * 0.48,
      -0.57 + c.x + s * 2.25 + c.open * 0.45,
      -0.16 - s * 0.32,
      "ZXY",
    );
    g.scale.setScalar(
      Math.min(1, (state.size.width / state.size.height) * 1.5),
    );
    for (let i = 0; i < pieces.length; i++) {
      const mesh = g.children[i];
      mesh.position.y = pieces[i][0] + opening * (i - 1.5) * 0.42;
      mesh.rotation.y = opening * (i - 1.5) * 0.42;
    }
    if (moving) invalidate();
  });
  return (
    <group ref={group}>
      {pieces.map(([center, h], index) => (
        <mesh key={index} position-y={center}>
          <boxGeometry args={[2.08, h, 1.24]} />
          <shaderMaterial
            vertexShader={vertex}
            fragmentShader={fragment}
            uniforms={{
              stone: { value: stone },
              center: { value: center },
              h: { value: h },
              index: { value: index },
            }}
          />
        </mesh>
      ))}
      <Debris />
    </group>
  );
}
export default function Sculpture(props: Props) {
  return (
    <Canvas
      aria-hidden="true"
      frameloop="demand"
      dpr={[1, window.innerWidth < 800 ? 1 : 1.5]}
      camera={{ position: [0, 0, 9.7], fov: 44, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <Suspense fallback={null}>
        <Monument {...props} />
      </Suspense>
    </Canvas>
  );
}
