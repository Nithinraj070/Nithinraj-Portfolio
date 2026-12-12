// Compact 3D Simplex Noise & Obsidian-Chrome Procedural Shaders
// Optimized for integrated GPUs (e.g., Intel Iris Xe) with zero external texture fetches.

export const coreVertex = /* glsl */ `
uniform float uTime;
uniform float uMorph;
uniform float uFracture;
uniform float uVelocity;
uniform vec2 uPointer;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vWorldPos;
varying float vNoise;
varying float vRim;

// Ashima 3D Simplex Noise
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float evalNoise(vec3 p, float freq, float t) {
  float n1 = snoise(p * freq + vec3(t, -t * 0.65, t * 0.4));
  float n2 = snoise(p * (freq * 2.1) - vec3(t * 0.8, t * 0.5, 0.0)) * 0.45;
  return n1 + n2;
}

float evalDisp(vec3 p, float wave) {
  float ptrDist = length(p.xy - uPointer * 1.1);
  float ptrRipple = sin(ptrDist * 5.0 - uTime * 3.0) * exp(-ptrDist * 1.4) * 0.055;
  float ridge = smoothstep(0.08, 0.75, abs(wave)) * uFracture * 0.16;
  return wave * (0.11 + uMorph * 0.14 + abs(uVelocity) * 0.04) + ridge + ptrRipple;
}

void main() {
  vec3 p = position;
  float freq = mix(1.15, 2.25, uMorph);
  float t = uTime * 0.26;

  float wave = evalNoise(p, freq, t);
  float disp = evalDisp(p, wave);
  vec3 displaced = p + normal * disp;

  // Finite-difference perturbed normal for silky-smooth liquid chrome reflections
  vec3 up = abs(normal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(up, normal));
  vec3 bitangent = normalize(cross(normal, tangent));
  float eps = 0.025;
  vec3 pT = p + tangent * eps;
  vec3 pB = p + bitangent * eps;
  vec3 dT = (pT + normal * evalDisp(pT, evalNoise(pT, freq, t))) - displaced;
  vec3 dB = (pB + normal * evalDisp(pB, evalNoise(pB, freq, t))) - displaced;
  vec3 smoothNormal = normalize(cross(dT, dB));
  if (dot(smoothNormal, normal) < 0.0) smoothNormal = -smoothNormal;

  vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
  vViewPos = -mvPos.xyz;
  vWorldPos = (modelMatrix * vec4(displaced, 1.0)).xyz;
  vNormal = normalize(normalMatrix * mix(normal, smoothNormal, 0.75));
  vNoise = wave;

  vec3 viewDir = normalize(vViewPos);
  vRim = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.6);

  gl_Position = projectionMatrix * mvPos;
}
`;

export const coreFragment = /* glsl */ `
uniform float uTime;
uniform float uFracture;
uniform float uHeat;
uniform vec3 uAccent;
uniform vec2 uPointer;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vWorldPos;
varying float vNoise;
varying float vRim;

void main() {
  // Silky-smooth liquid normal in resting state; subtle crystalline tension on fracture
  vec3 dpdx = dFdx(vViewPos);
  vec3 dpdy = dFdy(vViewPos);
  vec3 geoN = normalize(cross(dpdy, dpdx));
  vec3 n = normalize(mix(normalize(vNormal), geoN, smoothstep(0.35, 1.05, uFracture) * 0.24));

  vec3 v = normalize(vViewPos);
  vec3 refl = reflect(-v, n);

  // Procedural studio reflection environment (deep obsidian + liquid platinum + copper rim)
  float horizon = smoothstep(-0.22, 0.36, refl.y);
  float upperStrip = smoothstep(0.62, 0.94, refl.y) * smoothstep(0.45, -0.25, abs(refl.x));
  float crispHighlight = smoothstep(0.82, 0.98, refl.y) * smoothstep(0.28, -0.15, abs(refl.x));
  float sideKey = smoothstep(0.32, 0.96, dot(refl, normalize(vec3(0.85, 0.35, 0.4))));
  float coolFill = smoothstep(0.18, 0.92, dot(refl, normalize(vec3(-0.85, 0.28, 0.38))));

  // Base obsidian-chrome palette
  vec3 obsidian = vec3(0.018, 0.022, 0.030);
  vec3 titanium = vec3(0.76, 0.82, 0.94);
  vec3 warmMetal = vec3(0.98, 0.96, 0.93);

  vec3 env = mix(obsidian, vec3(0.09, 0.11, 0.16), horizon);
  env += titanium * coolFill * 0.58;
  env += warmMetal * upperStrip * 0.72;
  env += vec3(1.0) * crispHighlight * 0.65;
  env += uAccent * sideKey * 0.42;

  // Fresnel chrome intensity
  float fresnel = pow(1.0 - max(0.0, dot(v, n)), 2.8);
  vec3 baseCol = mix(obsidian * 1.2, env, 0.38 + fresnel * 0.62);

  // Specular highlights (dual studio lights + mouse-reactive specular)
  vec3 ptrLight = normalize(vec3(uPointer.x * 1.6, uPointer.y * 1.2 + 0.3, 1.4));
  float specPtr = pow(max(0.0, dot(refl, ptrLight)), 36.0);
  baseCol += mix(vec3(1.0), uAccent, 0.35) * specPtr * 0.95;

  // Razor-thin luminous contour lines + controlled ember seams in deep crevices
  float seam = smoothstep(-0.08, -0.52, vNoise);
  float contour = smoothstep(0.024, 0.0, abs(fract(vNoise * 3.0 + uTime * 0.05) - 0.5));
  float energy = (seam * 0.32 + contour * 0.52) * (0.18 + uFracture * 0.65 + uHeat * 0.35);

  baseCol += uAccent * energy * 1.15;
  baseCol += uAccent * vRim * (0.28 + uHeat * 0.25);

  gl_FragColor = vec4(baseCol, 1.0);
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
  p.x *= 1.35;
  float dist = length(p);

  float glow = exp(-dist * 2.9) * 0.34 * uIntensity;
  float halo = exp(-abs(dist - 0.36) * 9.5) * 0.14 * uIntensity;
  float sweep = sin(atan(p.y, p.x) * 3.0 + uTime * 0.25) * 0.5 + 0.5;
  float beam = exp(-dist * 1.8) * sweep * 0.08 * uIntensity;

  vec3 col = uAccent * (glow + halo + beam);
  float alpha = clamp(glow + halo + beam, 0.0, 0.55);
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
  pos.y += sin(uTime * 0.22 + aPhase) * 0.25;
  pos.x += cos(uTime * 0.17 + aPhase * 1.3) * 0.18;
  // Subtle Z-stretch feel on scroll velocity
  pos.z += uVelocity * 0.4 * sin(aPhase);

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aScale * (210.0 / max(1.5, -mvPos.z));
  vAlpha = smoothstep(24.0, 4.0, -mvPos.z) * (0.35 + 0.45 * sin(uTime * 0.8 + aPhase));
  gl_Position = projectionMatrix * mvPos;
}
`;

export const dustFragment = /* glsl */ `
uniform vec3 uAccent;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float soft = pow(1.0 - d * 2.0, 2.2);
  vec3 col = mix(vec3(0.82, 0.87, 0.98), uAccent, 0.35);
  gl_FragColor = vec4(col, soft * vAlpha);
}
`;
