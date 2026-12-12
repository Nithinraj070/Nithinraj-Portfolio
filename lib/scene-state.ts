export type SceneId =
  | "hero"
  | "transform"
  | "about"
  | "projects"
  | "skills"
  | "achievements"
  | "contact";

export interface SceneState {
  /** Global scroll progress 0..1 across the homepage */
  scroll: number;
  /** Scroll velocity (-1..1 clamped) for reactive motion */
  velocity: number;
  /** Current normalized pointer (-1..1) */
  pointerX: number;
  pointerY: number;
  /** Active project index (0..3) */
  projectIndex: number;
  /** Whether user clicked to inspect/explode the sculpture */
  inspected: boolean;
  /** Active principle index (0..2) in About/Journey */
  principleIndex: number;
  /** Hovered skill accent intensity 0..1 */
  skillPulse: number;
  /** Current chapter section */
  scene: SceneId;
  /** Local progress inside each major section 0..1 */
  heroOut: number;
  aboutProgress: number;
  projectsProgress: number;
  skillsProgress: number;
  achievementsProgress: number;
  contactProgress: number;
}

export const sceneState: SceneState = {
  scroll: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
  projectIndex: 0,
  inspected: false,
  principleIndex: 0,
  skillPulse: 0,
  scene: "hero",
  heroOut: 0,
  aboutProgress: 0,
  projectsProgress: 0,
  skillsProgress: 0,
  achievementsProgress: 0,
  contactProgress: 0,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeScene(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyScene() {
  listeners.forEach((fn) => fn());
}

export function setActiveProject(index: number) {
  sceneState.projectIndex = index;
  notifyScene();
}

export function setInspected(value: boolean) {
  sceneState.inspected = value;
  notifyScene();
}

export function setPrincipleIndex(index: number) {
  sceneState.principleIndex = index;
  notifyScene();
}

export function setSkillPulse(value: number) {
  sceneState.skillPulse = value;
}
