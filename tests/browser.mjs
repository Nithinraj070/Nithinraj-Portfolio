import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { strict as assert } from "node:assert";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as pause } from "node:timers/promises";
const base = "http://127.0.0.1:3187";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3187"],
  { stdio: "inherit", windowsHide: true },
);
let browser;
try {
  mkdirSync(".qa", { recursive: true });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await pause(300);
  }
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext({
    baseURL: base,
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(7500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const shot = async (name) => {
    await pause(650);
    await page.screenshot({ path: ".qa/" + name + ".jpg", quality: 90 });
  };
  const noOverflow = async () =>
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
      "overflow " + page.url(),
    );
  const axe = async () => {
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      ),
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    for (const v of violations)
      errors.push(
        page.url(),
        v.id,
        v.nodes.slice(0, 3).map((n) => n.target + " " + n.failureSummary),
      );
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.locator(".inspect").waitFor();
  await pause(1100);
  await shot("laptop");
  assert.equal(
    await page.locator(".rail [aria-current]").getAttribute("aria-label"),
    "Home",
  );
  await page.locator(".inspect").click();
  assert.equal(
    await page.locator(".inspect").getAttribute("aria-pressed"),
    "true",
  );
  await shot("open");
  await page.locator(".inspect").click();
  await page.locator(".sound").click();
  await button("Sound on").click();
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Jump to…").fill("projects");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/#projects");
  await pause(1300);
  await shot("work");
  await button("Next project").click();
  await page.locator(".spread h3").getByText("GameMetrics").waitFor();
  await button("Previous project").click();
  await page.getByText("View case study").click();
  await page.waitForURL("**/projects/ctfproof");
  await button("Exit 2").click();
  await page.getByText(/command failed/).waitFor();
  await axe();
  console.log(
    "WebGL, audio control, command palette, work navigation and CLI example passed",
  );
  for (const slug of ["gamemetrics", "gamechain", "cricket-analytics"]) {
    const res = await page.goto("/projects/" + slug);
    assert.equal(res.status(), 200);
    await noOverflow();
    if (slug === "cricket-analytics") {
      await page.locator("select").selectOption("2");
      await page.getByText("Actual · 54 runs").waitFor();
    }
  }
  await page.goto("/");
  await pause(1400);
  await axe();
  for (const [width, height] of [
    [1024, 768],
    [768, 1024],
    [390, 844],
    [360, 740],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await noOverflow();
    await shot("home" + width);
  }
  await page.getByLabel("Open navigation").click();
  await page.getByRole("dialog").getByText("Certificates").click();
  await page.waitForURL("**/certificates");
  await button("Courses").click();
  await page.getByPlaceholder("Search credentials").fill("search");
  await noOverflow();
  await shot("gallery");
  await axe();
  await page.goto("/admin");
  await noOverflow();
  await shot("admin");
  await axe();
  await page.setViewportSize({ width: 1366, height: 768 });
  await shot("login");
  await page.goto("/certificates");
  await shot("gallery-desktop");
  console.log(
    "Case pages, mobile nav, responsive widths and certificate filters passed",
  );
  const request = context.request;
  const id = "00000000-0000-4000-8000-000000000001";
  for (const [endpoint, method, status] of [
    ["certificates", "GET", 401],
    ["certificates", "POST", 401],
    ["certificates/" + id, "DELETE", 401],
    ["certificates/" + id, "PATCH", 401],
    ["certificates/" + id + "/file", "GET", 401],
    ["public/" + id + "/file", "GET", 404],
  ]) {
    const response = await request.fetch("/api/vault/" + endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
    });
    assert.equal(response.status(), status, endpoint);
  }
  assert.equal(
    (
      await request.post("/api/vault/login", {
        headers: { origin: "https://example.org" },
        data: {},
      })
    ).status(),
    403,
  );
  assert.equal((await request.get("/no-such-page")).status(), 404);
  console.log("Anonymous access denials, cross-origin refusal and 404 passed");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const ctx = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : ctx.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await shot("fallback");
  assert.equal(await page.locator("canvas").count(), 0);
  assert.equal(await page.locator(".standin").isVisible(), true);
  await page.locator(".hero .pill").click();
  await page.waitForURL("**/#projects");
  await page.locator("#achievements").scrollIntoViewIfNeeded();
  await shot("rank");
  console.log("Reduced motion, WebGL fallback and hero link passed");
  // An isolated browser mock checks UI sequencing without writing to any Supabase project.
  const writes = [];
  let item;
  await page.route("**/api/vault/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace("/api/vault/", "");
    const ok = (json) => route.fulfill({ json });
    if (path === "session")
      return ok({
        authenticated: true,
        configured: true,
        email: "owner@example.invalid",
      });
    if (path === "cleanup") return ok({ pending: 0 });
    if (path === "public")
      return ok({
        configured: true,
        certificates: item?.published
          ? [{ ...item, fileUrl: "/cover.jpg" }]
          : [],
      });
    if (req.method() === "GET") return ok({ certificates: item ? [item] : [] });
    if (req.method() === "DELETE") {
      item = null;
      return ok({ ok: true });
    }
    if (path.endsWith("/file")) {
      writes.push("file");
      item = {
        ...item,
        fileMime: "image/jpeg",
        fileName: "cover.jpg",
        fileSize: 30000,
      };
    } else {
      const input = req.postDataJSON();
      writes.push(input.published ? "publish" : "draft");
      item = { ...item, ...input, id };
    }
    return ok({ certificate: item });
  });
  await page.goto("/admin");
  await button("Add credential").click();
  await page.getByLabel(/Credential title/).fill("Browser fixture");
  await page.getByLabel(/Issuing organization/).fill("Local test");
  await page.locator("input[type=date]").fill("2026-01-01");
  await page.locator("input[type=file]").setInputFiles("public/cover.jpg");
  await page.locator("input[type=checkbox]").check();
  await noOverflow();
  await axe();
  await button("Save credential").click();
  await button("Unpublish credential").waitFor();
  assert.deepEqual(writes, ["draft", "file", "publish"]);
  await page.goto("/certificates");
  await page.getByText("Browser fixture").waitFor();
  await axe();
  await button("Courses").click();
  await page.getByText("Nothing matches this search.").waitFor();
  await button("Cybersecurity").click();
  await page.getByText("Preview", { exact: true }).waitFor();
  await page.goto("/admin");
  await button("Unpublish credential").click();
  await button("Publish credential").waitFor();
  await button("Edit credential").click();
  await page.getByLabel(/Credential title/).fill("Revised fixture");
  await page.locator("input[type=file]").setInputFiles("public/cover.jpg");
  await button("Save credential").click();
  await page.getByText("Revised fixture", { exact: true }).waitFor();
  page.once("dialog", (d) => d.accept());
  await button("Delete credential").click();
  await button("Add first credential").waitFor();
  console.log(
    "Mock API only: create, upload, publish, gallery filters, unpublish, replace, edit and delete UI passed",
  );
  assert.deepEqual(errors, []);
  console.log("Zero console or page errors");
} finally {
  await browser?.close();
  server.kill();
}
