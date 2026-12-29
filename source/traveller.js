import { dress } from "./materials.js";
import { lens } from "./lens.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Stage coordinates are relative to the visible hero, including the portrait crop.
// The painted backdrop, skinned model and manta are independent focal planes.
const hero = document.querySelector(".hero");
const horizon = hero.querySelector(".horizon");
const actor = document.getElementById("actor");
const home = document.querySelector("#home");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const step = (x, a, b) => ease((x - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const { sin, cos, PI } = Math;
const v = new T.Vector3(),
  euler = new T.Euler(),
  rot = new T.Quaternion(),
  prev = new T.Quaternion(),
  local = new T.Quaternion();

async function prepare() {
  if (!window.WebGL2RenderingContext || location.protocol === "file:") return;
  const gl = actor.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const [gltf, plateReady] = await Promise.all([
    new GLTFLoader().loadAsync("traveller.glb"),
    window.cleanBackdrop,
  ]);
  if (!plateReady) return;
  const renderer = new T.WebGLRenderer({
    canvas: actor,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setClearColor(0, 0);
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 0.08, 40);
  const figure = gltf.scene;
  if (!gltf.animations.length) throw Error("Incomplete character");
  stage.add(figure);
  const surfaces = dress(figure, stage, renderer);
  const { bones } = surfaces;
  const focus = lens(renderer, camera, horizon);
  const mixer = new T.AnimationMixer(figure);
  const action = mixer.clipAction(gltf.animations[0]);
  action.setLoop(T.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  action.paused = true;
  const silk = ["Silk", "Tail"].map((prefix) =>
    Array.from(
      { length: 16 },
      (_, i) => bones[prefix + String(i).padStart(2, "0")],
    ),
  );
  const bookPoint = new T.Vector3();
  const handoff = { x: 0, y: 0 };
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.16, 0.33),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 st; void main(){float d=length((st-.5)*2.);gl_FragColor=vec4(.035,.045,.078,.75*(1.-smoothstep(.09,1.,d)));}",
    }),
  );
  stage.add(shadow);
  const boots = [-1, 1].map(() => {
    const m = shadow.clone();
    m.scale.set(0.24, 0.36, 1);
    stage.add(m);
    return m;
  });
  let aim = 0,
    up = 0,
    stamp = -1,
    view = null,
    blocked = false;
  function fit() {
    const w = hero.offsetWidth,
      h = hero.offsetHeight;
    const dpr = Math.min(
      1.65,
      Math.max(1, devicePixelRatio),
      Math.sqrt(2100000 / (w * h)),
    );
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    const aw = horizon.offsetWidth,
      ah = horizon.offsetHeight;
    const ax = horizon.offsetLeft + aw * 0.181,
      ay = horizon.offsetTop + ah * 0.783;
    view = { w, h, ax, ay, aw, ah };
  }
  new ResizeObserver(() => {
    view = null;
  }).observe(hero);
  const inner = hero.querySelector(".leviathan");
  const controls = [
    ...hero.querySelectorAll(".signature,.waypoints,.below,.hero-current"),
  ];
  function release() {
    if (!home.classList.contains("cinema")) return;
    // Preserve the reader’s position in later chapters if the shot collapses.
    const y = window.scrollY,
      before = home.offsetHeight;
    window.journalPoint = null;
    focus.reset();
    home.classList.remove("cinema");
    hero.style.removeProperty("--distance");
    horizon.style.transform = inner.style.transform = "";
    for (const node of controls) {
      node.style.opacity = "";
      node.style.translate = "";
      node.inert = false;
    }

    window.setBackdrop?.(false);
    if (y > 0)
      window.scrollTo({
        top: Math.max(0, y + home.offsetHeight - before),
        behavior: "instant",
      });
    window.dispatchEvent(new Event("cinema-ready"));
  }
  reduce.addEventListener("change", () => {
    if (reduce.matches) release();
  });
  document
    .getElementById("weather")
    .addEventListener("webglcontextlost", release);
  actor.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    blocked = true;
    release();
  });
  actor.addEventListener("webglcontextrestored", () => {
    blocked = false;
    view = null;
  });
  const add = (b, x, y, z) =>
    b.quaternion.multiply(rot.setFromEuler(euler.set(x, y, z)));
  // The keyframed arm IK, weight shift and book hinge follow distance. Breathing
  // and the silk's travelling waves run in seconds even at a complete stop.
  const bind = Object.values(bones).map((b) => [
    b,
    b.position.clone(),
    b.quaternion.clone(),
  ]);
  let sampled = -1;
  function pose(p, t, vel) {
    const reading = step(p, 0.44, 0.9);
    // Restore sampled keys before applying additive motion to avoid drift
    // when the visitor holds a pose or the mixer skips unchanged tracks.
    if (sampled !== -1)
      for (const [b, pos, q] of bind) {
        b.position.copy(pos);
        b.quaternion.copy(q);
      }
    if (sampled !== p) {
      action.time = gltf.animations[0].duration * p;
      mixer.update(0);
      for (const [b, pos, q] of bind) {
        pos.copy(b.position);
        q.copy(b.quaternion);
      }
      sampled = p;
    }
    const breath = sin(t * 1.78) * 0.009 + sin(t * 0.91) * 0.004;
    bones.Spine.position.y += breath * 0.45;
    add(bones.Spine, breath, -0.026 * sin(0.81 * t), 0.008 * sin(t * 1.05));
    add(
      bones.Fringe,
      0.035 * sin(t * 3.18),
      0.031 * cos(t * 3.28),
      0.021 * sin(t * 4.01),
    );
    add(bones.PaperEdge, 0, 0, -0.047 * reading * (1 + sin(t * 3.82)));
    add(
      bones.Head,
      (0.038 * sin(t * 0.84) + up * 0.085) * (1 - reading) +
        0.012 * sin(t * 1.94),
      (-0.097 * sin(0.66 * t) - 0.14 * aim) * (1 - reading),
      0.023 * cos(t * 0.93),
    );
    add(bones.Satchel, breath * 1.14, 0, 0.012 * sin(t * 1.05 - 0.39));
    add(
      bones.UpperArmL,
      0.035 * sin(t * 1.58) * (1 - reading),
      0,
      -0.019 * (1 - reading),
    );
    add(bones.ForearmL, 0.024 * cos(t * 1.58) * (1 - reading), 0, 0);
    add(bones.HandL, 0.023 * sin(t * 1.55), 0, 0);
    add(bones.Cover, 0, 0, 0.024 * reading * sin(t * 2.11));
    for (let k = 0; k < 2; k++) {
      prev.identity();
      for (let j = 0; j < 16; j++) {
        const b = silk[k][j],
          u = j / 15;
        const phase = t * 2.66 - u * 8.56 - k * 0.96 + sin(t * 0.83) * 0.63;
        const gust = 1 + 0.24 * sin(0.95 * t) + 0.33 * vel;
        // Use absolute tangent angles to bound strain. Local rotations are
        // differences between adjacent tangents, so the collar stays attached.
        rot.setFromEuler(
          euler.set(
            0.36 * sin(phase + 0.4) + 0.15 * cos(t * 0.87),
            0.17 * cos(phase) + p * 0.57,
            (0.21 * sin(phase) + 0.095 * cos(phase * 1.85)) * gust +
              0.074 * sin(t * 0.85) +
              (k ? 0.07 : -0.018),
          ),
        );
        b.quaternion.copy(local.copy(prev).invert().multiply(rot));
        prev.copy(rot);
      }
    }
  }
  function render(y, t, heroRect, sections, w, h, pointer, speed) {
    if (reduce.matches || blocked || !window.setBackdrop) return;
    if (!view) fit();
    const a = view,
      portrait = a.w / a.h <= 1.12;
    if (!home.classList.contains("cinema")) {
      // Defer activation if a deep link or quick scroll is already past the shot.
      if (y > 0.2 * a.h || window.scrollY > 0.2 * a.h) return;
      if (!window.setBackdrop(true)) return;
      home.classList.add("cinema");
      window.dispatchEvent(new Event("cinema-ready"));
    }
    const runway = home.offsetHeight - a.h;
    if (y > home.offsetHeight + 80) return;
    const p = clamp(y / Math.max(runway, 1));
    const elapsed = stamp < 0 ? 0.033 : Math.min(0.1, t - stamp);
    stamp = t;
    const influence = pointer && t - pointer.time < 3 ? 1 : 0;
    aim +=
      ((pointer ? (pointer.x / w) * 2 - 1 : 0) * influence - aim) *
      (1 - Math.exp(-elapsed * 3));
    up +=
      ((pointer ? 1 - (pointer.y / h) * 2 : 0) * influence - up) *
      (1 - Math.exp(-elapsed * 3));
    pose(p, t, speed);
    const turn = step(p, 0.11, 1),
      dolly = ease(p);
    const arc = 0.49 + turn * 0.41 + 0.019 * sin(0.51 * t) + 0.036 * aim;
    const pitch = 0.014 + 0.254 * step(p, 0.52, 1);
    const target = 1.28 + 0.118 * dolly;
    // A logarithmic dolly keeps optical speed consistent. Off-axis projection
    // lets the actor stay on the original cliff at the beginning of the shot.
    const wide = (8.46 * a.h) / a.ah;
    const extent = wide * Math.pow((portrait ? 2.34 : 1.59) / wide, dolly);
    const px = a.h / extent;
    const fov = mix(42, 34, turn);
    const radius = extent / (2 * Math.tan((fov * PI) / 360));
    const sx = mix(a.ax, a.w * (portrait ? 0.34 : 0.365), dolly);
    const sy = mix(
      a.ay - (1.28 * a.ah) / 8.46,
      a.h * (portrait ? 0.484 : 0.475),
      dolly,
    );
    camera.fov = fov;
    camera.position.set(
      sin(arc) * radius * cos(pitch),
      target + radius * sin(pitch),
      cos(arc) * radius * cos(pitch),
    );
    camera.lookAt(v.set(0, target, 0));
    camera.setViewOffset(a.w, a.h, a.w * 0.5 - sx, a.h * 0.5 - sy, a.w, a.h);
    camera.updateProjectionMatrix();
    shadow.position.set(-0.255, 0.006, 0.14);
    shadow.rotation.set(-1.44, 0, 0.26);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      boots[i].position.set(s * 0.135, 0.011, -s * 0.048 - 0.032);
      boots[i].rotation.set(-1.22, 0, 1.53);
    }
    const read = step(p, 0.65, 0.98);
    surfaces.update(p, t, step(p, 0.72, 0.945));
    focus.draw(stage, bones, step(p, 0.36, 1), read);
    // Project a point on the actual turning leaf, so the thread starts in
    // the same place on the book for each viewport and scroll position.
    bookPoint
      .set(0.11, 0.021, -0.06)
      .applyMatrix4(bones.Journal.matrixWorld)
      .project(camera);
    handoff.x = (bookPoint.x + 1) * 0.5 * a.w;
    handoff.y = (1 - bookPoint.y) * 0.5 * a.h;
    window.journalPoint = handoff;
    const ankle = v.set(0, 0, 0).project(camera);
    const floor = (1 - ankle.y) * 0.5 * a.h;
    const scale = Math.min(2.68, (px * 8.46) / a.ah);
    // Keep the foot contact patch locked until it leaves the frame. Beyond
    // that point the valley recedes more slowly than the foreground.
    const floorY = Math.min(floor, a.h * (1 + 0.19 * step(p, 0.55, 1)));
    horizon.style.transformOrigin = "18.1% 78.3%";
    horizon.style.transform =
      "translate3d(" +
      (sx - a.ax) +
      "px," +
      (floorY - a.ay) +
      "px,0) scale(" +
      scale +
      ")";
    inner.style.transformOrigin = "70% 32%";
    inner.style.transform =
      "translate3d(" +
      a.w * 0.06 * dolly +
      "px," +
      -a.h * 0.57 * dolly +
      "px,0) scale(" +
      (1 + 0.68 * dolly) +
      ")";
    const fade = step(p, 0.015, 0.36);
    for (const node of controls) {
      const hide = fade > 0.96;
      if (node.inert !== hide) node.inert = hide;
      node.style.opacity = String(1 - fade);
      node.style.translate = "0 " + -a.h * 0.12 * fade + "px";
    }
    hero.style.setProperty("--distance", dolly);
  }
  window.drawTraveller = render;
}
function start() {
  if (reduce.matches) return;
  reduce.removeEventListener("change", start);
  prepare().catch((e) => {
    console.warn("Sky Ocean is using the original illustration.", e.message);
  });
}
reduce.addEventListener("change", start);
start();
