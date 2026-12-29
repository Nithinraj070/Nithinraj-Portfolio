import { paintTraveller, brushSheet } from "./paint.js";
import * as T from "three";

const tau = Math.PI * 2;
const { sin, cos } = Math;
// Reproducible, tileable fibres and grain. The red channel is also a bump
// height field and the green channel modulates surface roughness.
function weave(kind) {
  const N = 256,
    pixels = new Uint8Array(N * N * 4);
  let state = 384149;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const grain = Float32Array.from({ length: N * N }, random);
  const noise = (i, j) => grain[(i & 255) + ((j & 255) << 8)];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = (tau * i) / N,
        v = (tau * j) / N;
      const n = noise(i, j) - 0.5;
      const coarse = noise(i >> 2, j >> 2) - 0.5;
      let k = 0.5 + 0.3 * n;
      if (kind === "hair")
        k = 0.38 + 0.32 * noise(i, 0) + 0.07 * sin(34 * u + sin(v)) + 0.07 * n;
      else if (kind === "leather")
        k +=
          0.1 * coarse +
          0.11 * (noise(i + 1, j) + noise(i, j + 1) - 1) +
          0.04 * cos(u * 7 + cos(v * 5)) * sin(v * 8);
      else if (kind === "cloth" || kind === "scarf") {
        const warp = sin(52 * u + sin(28 * v)),
          weft = sin(56 * v + 0.8 * cos(26 * u));
        k += 0.135 * (warp + weft) + 0.06 * cos(34 * (u + v)) + 0.08 * coarse;
      }
      const p = (j * N + i) * 4;
      pixels[p] = Math.min(255, Math.max(0, 128 + 150 * (k - 0.5)));
      pixels[p + 1] = Math.min(255, Math.max(0, 119 + 108 * (k - 0.5)));
      pixels[p + 2] = 128;
      pixels[p + 3] = 255;
    }
  }
  const tex = new T.DataTexture(pixels, N, N);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function ink(name) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 672;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff9ee";
  ctx.fillRect(0, 0, 512, 672);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, "#b9906344");
  g.addColorStop(0.15, "#ffebaa10");
  g.addColorStop(0.88, "#ffffff24");
  g.addColorStop(1, "#b57c521c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 672);
  ctx.strokeStyle = "#b37d3b";
  ctx.lineWidth = 2;
  ctx.strokeRect(23, 26, 466, 619);
  const chart = name === "chart" || name === "verso";
  if (name === "verso") {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = "#3e3540";
  ctx.textAlign = "center";
  ctx.font = "italic bold 37px Georgia";
  ctx.fillText(chart ? "The Sky Ocean" : "Field notes", 256, 86);
  ctx.strokeStyle = "#b98447";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 104);
  ctx.lineTo(380, 104);
  ctx.stroke();
  if (chart) {
    ctx.save();
    ctx.translate(256, 283);
    ctx.strokeStyle = "#bc914c";
    for (const r of [103, 146, 151]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      ctx.rotate(tau / 60);
      ctx.beginPath();
      ctx.moveTo(0, 132);
      ctx.lineTo(0, i % 5 ? 138 : 146);
      ctx.stroke();
    }
    ctx.restore();
    const stars = [
      [56, 212],
      [163, 249],
      [251, 263],
      [340, 238],
      [428, 188],
      [409, 281],
      [334, 331],
      [249, 349],
      [198, 309],
      [119, 298],
      [56, 212],
      [163, 249],
      [198, 309],
      [251, 263],
      [249, 349],
      [209, 399],
      [129, 435],
      [91, 398],
    ];
    ctx.strokeStyle = "#233b66";
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (const pt of stars) ctx.lineTo(...pt);
    ctx.stroke();
    for (const pt of stars) {
      ctx.beginPath();
      ctx.arc(...pt, 7, 0, tau);
      ctx.fillStyle = "#b77133";
      ctx.fill();
    }
  }
  ctx.textAlign = "left";
  ctx.font = "italic 26px Georgia";
  ctx.fillStyle = "#584739";
  const text = chart
    ? [
        "Follow the stars across the sky.",
        "West of the floating islands,",
        "a golden trail leads home.",
      ]
    : [
        "On the way to the observatory",
        "I found a constellation in the",
        "shape of a manta ray.",
        "",
        "One star for every tool I learn,",
        "one journey for every project.",
        "",
        "I keep a record of the questions",
        "that took me somewhere new.",
        "",
        "What happens beneath the",
        "surface?",
      ];
  for (let i = 0; i < text.length; i++)
    ctx.fillText(text[i], 52, (chart ? 504 : 158) + i * 37, 408);
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A small equirectangular studio sky gives brass and leather a reflected
// horizon consistent with the warm painted valley and cool overhead light.
function sky() {
  const w = 256,
    h = 128,
    pixels = new Uint16Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const pitch = (y / h - 0.5) * Math.PI,
        a = (tau * x) / w;
      const high = Math.max(0, sin(pitch)),
        glow = Math.exp(-pitch * pitch * 16);
      const sun = Math.exp(-60 * ((pitch - 0.28) ** 2 + 2 - 2 * cos(a - 2.17)));
      const p = (y * w + x) * 4;
      const rgb = [
        0.12 + 0.43 * high + 1.26 * glow + 8 * sun,
        0.11 + 0.58 * high + 0.65 * glow + 4.3 * sun,
        0.18 + 1.12 * high + 0.45 * glow + 1.3 * sun,
        1,
      ];
      for (let j = 0; j < 4; j++)
        pixels[p + j] = T.DataUtils.toHalfFloat(rgb[j]);
    }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

export function dress(figure, stage, renderer) {
  const skins = [];
  figure.traverse((o) => {
    if (o.isSkinnedMesh) skins.push(o);
  });
  if (!skins.length) throw new Error("Traveller skin missing");
  const mats = {};
  const brushes = brushSheet();
  const isSmall = matchMedia("(max-width:760px)").matches;
  if (
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float")
  ) {
    stage.environment = sky();
    stage.environmentIntensity = 0.32;
  }
  const key = new T.DirectionalLight(0xffd092, 4.6);
  key.position.set(2.1, 3.6, -3.2);
  key.target.position.set(0, 1.22, -0.03);
  key.castShadow = true;
  const shadow = key.shadow;
  shadow.mapSize.setScalar(isSmall ? 512 : 1024);
  Object.assign(shadow.camera, {
    left: -1.12,
    right: 1.12,
    top: 1.08,
    bottom: -1.08,
    near: 1,
    far: 8,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00022;
  shadow.normalBias = 0.0032;
  shadow.radius = 2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const bounce = new T.HemisphereLight(0xe6efff, 0xeeb994, 0.74);
  const fill = new T.DirectionalLight(0xa7c4ff, 0.74);
  fill.position.set(2, 2, 3);
  const rim = new T.DirectionalLight(0xff9c40, 4.3);
  rim.position.set(-1.75, 2, -3.5);
  const pageLight = new T.PointLight(0xffb342, 0, 0.86, 2);
  stage.add(key, key.target, bounce, fill, rim, pageLight);
  for (const skin of skins) {
    const name = skin.material.name;
    const textile = name === "cloth" || name === "scarf";
    const shiny = name === "brass",
      paper = ["chart", "notes", "verso", "paper"].includes(name);
    const detail = ["cloth", "scarf", "leather", "hair"].includes(name)
      ? weave(name)
      : null;
    const settings = {
      name,
      vertexColors: true,
      side: T.DoubleSide,
      metalness: shiny ? 0.84 : 0,
      roughness:
        {
          hair: 0.68,
          skin: 0.62,
          brass: 0.32,
          leather: 0.57,
          cloth: 0.83,
          scarf: 0.78,
        }[name] ?? 0.89,
      color: paper ? 0xe9dcca : 0xffffff,
    };
    if (detail) {
      settings.bumpMap = detail;
      settings.bumpScale = {
        hair: 0.56,
        leather: 0.44,
        scarf: 0.46,
        cloth: 0.39,
      }[name];
      settings.roughnessMap = detail;
      settings.roughness *= 1.86;
    }
    if (paper && name !== "paper") {
      settings.map = ink(name);
      settings.emissiveMap = settings.map;
      settings.emissive = 0xffbd63;
      settings.emissiveIntensity = 0.04;
    }
    const material =
      textile || name === "hair"
        ? new T.MeshPhysicalMaterial({
            ...settings,
            sheen: name === "hair" ? 0.18 : 0.46,
            sheenColor:
              name === "hair"
                ? 0x485275
                : name === "scarf"
                  ? 0xff7940
                  : 0x8095bd,
            sheenRoughness: name === "hair" ? 0.48 : 0.72,
          })
        : new T.MeshStandardMaterial(settings);
    if (detail) {
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          `
       #include <roughnessmap_fragment>
       diffuseColor.rgb*=.42+1.16*texture2D(roughnessMap,vRoughnessMapUv).r;
       `,
        );
      };
    }
    paintTraveller(material, brushes, name, paper);
    skin.material.dispose();
    skin.material = material;
    mats[name] = material;
    skin.frustumCulled = false;
    skin.castShadow = true;
    skin.receiveShadow = true;
  }
  const bones = Object.fromEntries(
    skins[0].skeleton.bones.map((b) => [b.name, b]),
  );
  if (!mats.notes || !bones.Satchel) throw Error("Missing surface or rig");
  // Waxed saddle stitches. All of the thread segments share one GPU draw.
  const marks = [];
  function row(a, b, n) {
    const curve = new T.CatmullRomCurve3(a.map((p) => new T.Vector3(...p)));
    const pen = new T.Object3D();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      // Follow the same soft leather profile as the authored Satchel mesh.
      const p = curve.getPoint(t);
      const v = (p.y - 1.192) / 0.246,
        u = p.x / 0.19;
      pen.position
        .set(
          p.x * (1.035 - 0.145 * v * v - 0.058 * v),
          p.y - 0.027 * u * u * v,
          p.z - 0.026 * v * v - 0.017 * u * u,
        )
        .sub(new T.Vector3(0, 1.422, 0.1));
      pen.quaternion.setFromUnitVectors(
        new T.Vector3(1, 0, 0),
        curve.getTangent(t),
      );
      pen.scale.set(b, 0.00112, 0.00108);
      pen.updateMatrix();
      marks.push(pen.matrix.clone());
    }
  }
  const lid = [];
  for (let j = 0; j <= 20; j++) {
    const x = (j - 10) * 0.016,
      y = 1.255 + 0.023 * (Math.abs(x) / 0.175) ** 3;
    lid.push([
      x,
      y,
      0.343 +
        0.01 * (1 - (x / 0.175) ** 2) +
        0.009 * (1 - Math.abs(y - 1.344) / 0.103),
    ]);
  }
  row(lid, 0.00355, 28);
  row(
    [
      [-0.104, 1.037, 0.37],
      [0, 1.037, 0.37],
      [0.104, 1.037, 0.37],
    ],
    0.0036,
    19,
  );
  for (const x of [-0.115, 0.115])
    row(
      [
        [x, 1.055, 0.369],
        [x, 1.135, 0.369],
      ],
      0.0036,
      8,
    );
  const threads = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 4),
    new T.MeshStandardMaterial({ color: 0xe8b177, roughness: 0.76 }),
    marks.length,
  );
  marks.forEach((m, i) => threads.setMatrixAt(i, m));
  threads.receiveShadow = true;
  threads.name = "Waxed saddle stitching";
  bones.Satchel.add(threads);
  const beacon = new T.Mesh(
    new T.OctahedronGeometry(0.008),
    new T.MeshStandardMaterial({
      color: 0xffd571,
      emissive: 0xff9b20,
      emissiveIntensity: 0.6,
      roughness: 0.38,
    }),
  );
  beacon.position.set(0.11, 0.019, -0.06);
  beacon.scale.y = 0.54;
  bones.Journal.add(beacon);
  let stamp = -1,
    progress = -1;
  return {
    bones,
    update(p, t, g) {
      const pulse = g * (1 + 0.085 * sin(3 * t));
      pageLight.intensity = 0.034 * pulse;
      beacon.material.emissiveIntensity = 0.17 + 3.6 * pulse;
      mats.notes.emissiveIntensity = 0.026 + 0.065 * pulse;
      mats.chart.emissiveIntensity = 0.026 + 0.06 * pulse;
      key.intensity = 3.64 + 0.84 * p;
      beacon.getWorldPosition(pageLight.position);
      pageLight.position.y += 0.085;
      shadow.autoUpdate = false;
      if (Math.abs(progress - p) > 0.001 || t - stamp > 0.068 || stamp < 0) {
        shadow.needsUpdate = true;
        stamp = t;
        progress = p;
      }
    },
  };
}
