import * as THREE from "three";

export type StationId =
  | "hero"
  | "about"
  | "philosophy"
  | "ctfproof"
  | "gamemetrics"
  | "gamechain"
  | "cricket"
  | "skills"
  | "achievements"
  | "contact";

export interface StationMeta {
  id: StationId;
  chapter: string;
  label: string;
  start: number;
  peak: number;
  end: number;
  z: number;
  accent: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

export const STATIONS: StationMeta[] = [
  {
    id: "hero",
    chapter: "home",
    label: "01 // SINGULARITY",
    start: 0.0,
    peak: 0.025,
    end: 0.11,
    z: 0,
    accent: "#ff6b3d",
    camPos: [0.0, 0.12, 7.8],
    lookAt: [0.95, 0.08, 0.0],
  },
  {
    id: "about",
    chapter: "about",
    label: "02 // FRAGMENTED JOURNEY",
    start: 0.12,
    peak: 0.18,
    end: 0.24,
    z: -38,
    accent: "#e8986c",
    camPos: [1.05, 0.18, -26.5],
    lookAt: [-0.75, 0.08, -38.0],
  },
  {
    id: "philosophy",
    chapter: "philosophy",
    label: "03 // ARCHITECTURE GATES",
    start: 0.245,
    peak: 0.305,
    end: 0.365,
    z: -74,
    accent: "#ff6b3d",
    camPos: [0.0, 0.18, -61.5],
    lookAt: [0.0, 0.35, -74.0],
  },
  {
    id: "ctfproof",
    chapter: "projects",
    label: "04A // CTFPROOF VAULT",
    start: 0.37,
    peak: 0.415,
    end: 0.46,
    z: -112,
    accent: "#ff6332",
    camPos: [-0.65, 0.15, -100.5],
    lookAt: [-0.95, 0.08, -112.0],
  },
  {
    id: "gamemetrics",
    chapter: "projects",
    label: "04B // GAMEMETRICS WAVE",
    start: 0.46,
    peak: 0.505,
    end: 0.55,
    z: -150,
    accent: "#7c9cff",
    camPos: [0.65, 0.28, -138.0],
    lookAt: [0.95, 0.08, -150.0],
  },
  {
    id: "gamechain",
    chapter: "projects",
    label: "04C // GAMECHAIN LEDGER",
    start: 0.55,
    peak: 0.595,
    end: 0.64,
    z: -188,
    accent: "#5ce1b8",
    camPos: [-0.65, 0.12, -176.0],
    lookAt: [-0.95, 0.05, -188.0],
  },
  {
    id: "cricket",
    chapter: "projects",
    label: "04D // CRICKET TRAJECTORY",
    start: 0.64,
    peak: 0.685,
    end: 0.73,
    z: -226,
    accent: "#eab85d",
    camPos: [0.65, 0.95, -214.0],
    lookAt: [0.85, -0.15, -226.0],
  },
  {
    id: "skills",
    chapter: "skills",
    label: "05 // TECHNICAL ASTROLABE",
    start: 0.735,
    peak: 0.785,
    end: 0.835,
    z: -264,
    accent: "#88a4ff",
    camPos: [0.0, 0.15, -252.0],
    lookAt: [0.0, 0.05, -264.0],
  },
  {
    id: "achievements",
    chapter: "achievements",
    label: "06 // TRIVARNA SPIRE",
    start: 0.84,
    peak: 0.885,
    end: 0.93,
    z: -302,
    accent: "#ff4726",
    camPos: [-0.65, 0.15, -290.0],
    lookAt: [-0.95, 0.1, -302.0],
  },
  {
    id: "contact",
    chapter: "contact",
    label: "07 // EVENT HORIZON",
    start: 0.93,
    peak: 0.985,
    end: 1.0,
    z: -340,
    accent: "#ff6b3d",
    camPos: [0.0, 0.1, -327.5],
    lookAt: [0.0, 0.05, -340.0],
  },
];

// Catmull-Rom scalar interpolation locked strictly to station progress milestones
function catmullRomValue(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Evaluates camera position & lookAt target strictly synchronized to STATIONS[i].peak progress */
export function evaluateCameraAtProgress(
  p: number,
  outCam: THREE.Vector3,
  outLook: THREE.Vector3,
) {
  const clamped = THREE.MathUtils.clamp(p, 0, 1);

  if (clamped <= STATIONS[0].peak) {
    outCam.set(...STATIONS[0].camPos);
    outLook.set(...STATIONS[0].lookAt);
    return;
  }
  const last = STATIONS.length - 1;
  if (clamped >= STATIONS[last].peak) {
    outCam.set(...STATIONS[last].camPos);
    outLook.set(...STATIONS[last].lookAt);
    return;
  }

  let idx = 0;
  for (let i = 0; i < last; i++) {
    if (clamped >= STATIONS[i].peak && clamped <= STATIONS[i + 1].peak) {
      idx = i;
      break;
    }
  }

  const s0 = STATIONS[Math.max(0, idx - 1)];
  const s1 = STATIONS[idx];
  const s2 = STATIONS[idx + 1];
  const s3 = STATIONS[Math.min(last, idx + 2)];

  const rawT = (clamped - s1.peak) / Math.max(0.0001, s2.peak - s1.peak);
  // Subtle S-curve ease between stations gives each station a steady focal plateau before flying onward
  const t = THREE.MathUtils.smoothstep(rawT, 0.04, 0.96);

  outCam.set(
    catmullRomValue(s0.camPos[0], s1.camPos[0], s2.camPos[0], s3.camPos[0], t),
    catmullRomValue(s0.camPos[1], s1.camPos[1], s2.camPos[1], s3.camPos[1], t),
    catmullRomValue(s0.camPos[2], s1.camPos[2], s2.camPos[2], s3.camPos[2], t),
  );
  outLook.set(
    catmullRomValue(s0.lookAt[0], s1.lookAt[0], s2.lookAt[0], s3.lookAt[0], t),
    catmullRomValue(s0.lookAt[1], s1.lookAt[1], s2.lookAt[1], s3.lookAt[1], t),
    catmullRomValue(s0.lookAt[2], s1.lookAt[2], s2.lookAt[2], s3.lookAt[2], t),
  );
}

export interface WorldState {
  progress: number;
  velocity: number;
  pointerX: number;
  pointerY: number;
  inspected: boolean;
  philosophyIndex: number;
  hoveredSkill: string | null;
  skillPulse: number;
  activeStation: StationId;
  activeAccent: string;
  activeLabel: string;
}

export const worldState: WorldState = {
  progress: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
  inspected: false,
  philosophyIndex: 0,
  hoveredSkill: null,
  skillPulse: 0,
  activeStation: "hero",
  activeAccent: STATIONS[0].accent,
  activeLabel: STATIONS[0].label,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeWorld(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyWorld() {
  listeners.forEach((fn) => fn());
}

export function setInspected(val: boolean) {
  worldState.inspected = val;
  notifyWorld();
}

export function setPhilosophyIndex(idx: number) {
  worldState.philosophyIndex = idx;
  notifyWorld();
}

export function setHoveredSkill(skill: string | null) {
  worldState.hoveredSkill = skill;
  worldState.skillPulse = skill ? 1 : 0;
  notifyWorld();
}

export function getStationForProgress(p: number): StationMeta {
  for (let i = STATIONS.length - 1; i >= 0; i--) {
    if (p >= STATIONS[i].start - 0.015) return STATIONS[i];
  }
  return STATIONS[0];
}

export function stationWeight(p: number, station: StationMeta): number {
  if (p <= station.start || p >= station.end) {
    if (station.id === "hero" && p <= station.peak) return 1;
    if (station.id === "contact" && p >= station.peak) return 1;
    return 0;
  }
  if (p < station.peak) {
    return THREE.MathUtils.smoothstep(p, station.start, station.peak);
  }
  return 1 - THREE.MathUtils.smoothstep(p, station.peak, station.end);
}

export function scrollToProgress(targetProgress: number) {
  const track = document.querySelector<HTMLElement>(".world-track");
  if (!track) return;
  const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
  const targetY = track.offsetTop + maxScroll * THREE.MathUtils.clamp(targetProgress, 0, 1);
  window.scrollTo({ top: targetY, behavior: "smooth" });
}

export function scrollToChapter(chapterId: string) {
  const match =
    STATIONS.find((s) => s.chapter === chapterId) ??
    STATIONS.find((s) => s.id === chapterId);
  if (match) scrollToProgress(match.peak);
}
