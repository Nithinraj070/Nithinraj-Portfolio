// Liquid-Chrome & Obsidian Architectural Ribbon Shaders
// Zero bumpy noise craters: pure sweeping studio chrome reflections + precision contour spine glow.

export const coreVertex = /* glsl */ `
uniform float uTime;
uniform float uMorph;
uniform float uFracture;
uniform float uVelocity;
uniform vec2 uPointer;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec2 vUv;
varying float vRim;
varying float vPulse;

void main() {
  vUv = uv;
  vec3 p = position;

  // Sweeping low-frequency harmonic breath & scroll tension (smooth architectural curves)
  float wave = sin(uv.x * 12.56637 + uTime * 0.65) * cos(uv.y * 6.28318 - uTime * 0.35);
  float ptrInfluence = dot(normalize(p.xy + vec2(0.0001)), uPointer) * 0.045;
  float breath = wave * (0.015 + uMorph * 0.055 + abs(uVelocity) * 0.03) + ptrInfluence;

  // Radial expansion along normal during fracture/separation
  float expand = uFracture * 0.08 * sin(uv.x * 18.84955 + uTime * 0.4);
  vec3 displaced = p + normal * (breath + expand);

  vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
  vViewPos = -mvPos.xyz;
  vNormal = normalize(normalMatrix * normal);
  vPulse = 0.5 + 0.5 * sin(uv.x * 18.84955 - uTime * 1.1);

  vec3 viewDir = normalize(vViewPos);
  vRim = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.5);

  gl_Position = projectionMatrix * mvPos;
}
`;

export const coreFragment = /* glsl */ `
uniform float uTime;
uniform float uFracture;
uniform float uHeat;
uniform vec3 uAccent;
uniform vec2 uPointer;
uniform float uMode; // 0.0 = Mirror Chrome Ribbon, 1.0 = Deep Obsidian Ribbon

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec2 vUv;
varying float vRim;
varying float vPulse;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vViewPos);
  vec3 refl = reflect(-v, n);

  // Crisp studio softbox & architectural horizon environment map
  float skyBand = smoothstep(-0.15, 0.38, refl.y);
  float topSoftbox = smoothstep(0.55, 0.94, refl.y) * smoothstep(0.65, -0.1, abs(refl.x));
  float razorHighlight = smoothstep(0.84, 0.98, refl.y) * smoothstep(0.32, -0.1, abs(refl.x));
  float coolFill = smoothstep(0.15, 0.88, dot(refl, normalize(vec3(-0.88, 0.25, 0.42))));
  float warmRim = smoothstep(0.28, 0.95, dot(refl, normalize(vec3(0.88, 0.18, 0.44))));

  vec3 obsidian = vec3(0.018, 0.021, 0.028);
  vec3 chromeBase = mix(vec3(0.11, 0.13, 0.17), vec3(0.022, 0.025, 0.032), uMode);
  vec3 platinum = vec3(0.86, 0.90, 0.98);
  vec3 slateBlue = vec3(0.58, 0.68, 0.86);

  vec3 env = mix(obsidian, chromeBase, skyBand);
  env += slateBlue * coolFill * mix(0.65, 0.28, uMode);
  env += platinum * topSoftbox * mix(0.95, 0.45, uMode);
  env += vec3(1.0) * razorHighlight * mix(0.85, 0.42, uMode);
  env += uAccent * warmRim * (0.28 + uHeat * 0.22);

  // Fresnel liquid metal curve
  float fresnel = pow(1.0 - max(0.0, dot(v, n)), 2.4);
  vec3 col = mix(chromeBase * 0.9, env, 0.45 + fresnel * 0.55);

  // Mouse-following studio specular sweep
  vec3 ptrDir = normalize(vec3(uPointer.x * 1.5, uPointer.y * 1.2 + 0.35, 1.3));
  float ptrSpec = pow(max(0.0, dot(refl, ptrDir)), 42.0);
  col += mix(vec3(1.0), uAccent, 0.25) * ptrSpec * 0.95;

  // Precision machined spine trace along the ribbon (uv.y)
  float spineDist = abs(fract(vUv.y * 2.0 + 0.25) - 0.5);
  float spineLine = smoothstep(0.026, 0.004, spineDist);
  float glowWeight = spineLine * (0.35 + uFracture * 0.85 + uHeat * 0.45) * (0.65 + 0.35 * vPulse);

  col += uAccent * glowWeight * 1.2;
  col += uAccent * vRim * (0.16 + uFracture * 0.32 + uHeat * 0.18);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const auraVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const auraFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uAccent;
uniform float uIntensity;
uniform vec2 uCenter;
varying vec2 vUv;

void main() {
  vec2 p = vUv - uCenter;
  p.x *= 1.4;
  float dist = length(p);

  float glow = exp(-dist * 3.4) * 0.22 * uIntensity;
  float halo = exp(-abs(dist - 0.38) * 11.0) * 0.09 * uIntensity;
  float sweep = sin(atan(p.y, p.x) * 2.0 + uTime * 0.2) * 0.5 + 0.5;
  float beam = exp(-dist * 2.1) * sweep * 0.05 * uIntensity;

  vec3 coolMist = vec3(0.45, 0.58, 0.85);
  vec3 col = mix(coolMist, uAccent, 0.65) * (glow + halo + beam);
  float alpha = clamp(glow + halo + beam, 0.0, 0.42);
  gl_FragColor = vec4(col, alpha);
}
`;

export const dustVertex = /* glsl */ `
attribute float aScale;
attribute float aPhase;
uniform float uTime;
uniform float uVelocity;
varying float vAlpha;

void main() {
  vec3 pos = position;
  pos.y += sin(uTime * 0.2 + aPhase) * 0.22;
  pos.x += cos(uTime * 0.15 + aPhase * 1.2) * 0.16;
  pos.z += uVelocity * 0.45 * sin(aPhase);

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aScale * (170.0 / max(1.8, -mvPos.z));
  vAlpha = smoothstep(26.0, 5.0, -mvPos.z) * (0.28 + 0.38 * sin(uTime * 0.7 + aPhase));
  gl_Position = projectionMatrix * mvPos;
}
`;

export const dustFragment = /* glsl */ `
uniform vec3 uAccent;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float soft = pow(1.0 - d * 2.0, 2.4);
  vec3 col = mix(vec3(0.84, 0.89, 0.98), uAccent, 0.25);
  gl_FragColor = vec4(col, soft * vAlpha);
}
`;
