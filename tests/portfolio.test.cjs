const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { Script } = require("node:vm");

const out = path.resolve(__dirname, "../out");
const base = new URL("https://nithinraj070.github.io/Nithinraj-Portfolio/");
const read = (file) => fs.readFileSync(path.join(out, file), "utf8");

test("the published page identifies the author, projects and contact address", () => {
  const html = read("index.html");
  assert.match(html, /<title>Nithinraj P. — Sky Ocean<\/title>/);
  assert.match(html, /rel="canonical"\s+href="([^"]+)"/);
  assert.equal(html.match(/rel="canonical"\s+href="([^"]+)"/)[1], base.href);
  assert.ok(html.includes('href="mailto:pnithinraj07@gmail.com"'));
  for (const name of ["CTFProof", "GameMetrics", "GameChain"]) {
    assert.ok(read("app.js").includes(name), name);
  }
});

test("local resources resolve with exact case under the Pages project path", () => {
  const files = fs
    .readdirSync(out, { recursive: true })
    .map((f) => f.split(path.sep).join("/"));
  function check(ref, from) {
    const url = new URL(ref, new URL(from, base));
    if (url.origin !== base.origin) return;
    assert.ok(url.pathname.startsWith(base.pathname), ref);
    const file =
      decodeURIComponent(url.pathname.slice(base.pathname.length)) ||
      "index.html";
    assert.ok(files.includes(file), from + " links to missing " + file);
    assert.ok(fs.statSync(path.join(out, file)).size > 0, file);
  }
  for (const file of files.filter((f) => /\.(html|css|js)$/.test(f))) {
    const text = read(file);
    if (file.endsWith(".html")) {
      for (const [, attr, ref] of text.matchAll(
        /(href|src|content)="([^"]+)"/g,
      )) {
        if (attr !== "content" || ref.startsWith("https://")) check(ref, file);
      }
    }
    if (file.endsWith(".js")) {
      for (const [, ref] of text.matchAll(
        /["']([\w./-]+\.(?:webp|jpg|glb|svg))["']/g,
      ))
        check(ref, "index.html");
    } else {
      for (const [, ref] of text.matchAll(/url\(["']?([^"')]+)["']?\)/g))
        check(ref, file);
    }
  }
  assert.ok(read("404.html").includes('b.href = "' + base.pathname + '"'));
});

test("cinema is a classic browser script with the model and license included", () => {
  const code = read("cinema.js");
  new Script(code);
  assert.match(code, /traveller\.glb/);
  assert.match(read("THREE-LICENSE.txt"), /Permission is hereby granted/);
});

test("Three.js loads an animated traveller with all controlled bones", async () => {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const bytes = fs.readFileSync(path.join(out, "traveller.glb"));
  const data = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.length,
  );
  const { scene, animations } = await new GLTFLoader().parseAsync(data, "");
  assert.ok(animations[0].duration > 0 && animations[0].validate());
  const joints = new Set();
  scene.traverse((node) => {
    if (node.isSkinnedMesh) {
      for (const bone of node.skeleton.bones) joints.add(bone.name);
    }
  });
  for (const name of [
    "Spine",
    "Fringe",
    "PaperEdge",
    "Head",
    "Satchel",
    "UpperArmL",
    "ForearmL",
    "HandL",
    "Cover",
    "Journal",
  ]) {
    assert.ok(joints.has(name), name);
  }
  for (const prefix of ["Silk", "Tail"]) {
    for (let i = 0; i < 16; i++) {
      const name = prefix + String(i).padStart(2, "0");
      assert.ok(joints.has(name), name);
    }
  }
});

test("existing bookmarks lead back to the appropriate Sky Ocean section", () => {
  for (const key of [
    "ctfproof",
    "gamemetrics",
    "gamechain",
    "cricket-analytics",
    "certificates",
  ]) {
    const route = key === "certificates" ? key : "projects/" + key;
    const target = read(route + "/index.html").match(/url=([^"]+)/)[1];
    const url = new URL(target, new URL(route + "/", base));
    assert.equal(url.pathname, base.pathname);
    assert.equal(url.hash, key === "certificates" ? "#achievements" : "#work");
    if (!["certificates", "cricket-analytics"].includes(key))
      assert.equal(url.searchParams.get("project"), key);
  }
});
