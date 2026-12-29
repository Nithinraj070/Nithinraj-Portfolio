(() => {
  "use strict";
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, min, max, abs, PI } = Math;
  const clip = (x) => min(1, max(0, x));
  const ease = (x) => ((x = clip(x)), x * x * (3 - 2 * x));
  const between = (p, a, b) => ease((p - a) / (b - a));
  const variable = (element, name, value) =>
    element.style.setProperty("--" + name, value);
  const hero = one(".hero"),
    chapters = all(".chapter");
  const canvas = document.createElement("canvas");
  canvas.id = "flight";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.body.append(canvas);
  function insert(parent, html) {
    parent.insertAdjacentHTML("afterbegin", html);
    return parent.firstElementChild;
  }
  const heroLight = insert(
    hero,
    `<svg class="hero-current" preserveAspectRatio="none" aria-hidden="true" viewBox="0 0 1672 941" fill="none">
    <defs><radialGradient id="sunlight"><stop stop-color="#ffdaa4"/><stop offset=".34" stop-color="#ff954a" stop-opacity=".32"/><stop offset="1" stop-color="#ffab48" stop-opacity="0"/></radialGradient></defs>
    <ellipse class="pool" cx="1040" cy="645" rx="205" ry="125" fill="url(#sunlight)"/>
    <path id="current-line" pathLength="1" d="M1065 319 C864 417 698 482 478 425 S66 485 370 481 C500 479 513 516 633 507 S810 510 930 505 S1038 562 1187 491 Q1244 467 1310 493"/>
    <use href="#current-line" stroke="#ffb029" stroke-width="8" opacity=".52" style="filter:blur(6px)"/><use href="#current-line" stroke="#ffd97a" stroke-width="2.5"/><use href="#current-line" stroke="#fff3a4" class="wave"/>
    <use href="#current-line" stroke="#fffadb" class="wave faint"/>
    <path d="M1006 169 L1017 206 L1001 237 L1017 206 L1066 226 L1093 199" stroke="#aafaff" pathLength="1" class="wave blue"/>
    <use id="flow" href="#current-line" stroke="#fff5c6" stroke-width="2" stroke-dasharray="1" stroke-dashoffset="1"/>
  </svg>`,
  );
  // Tiny knots of gold follow the painted navigation path in either direction.
  const thread = one("#current-line"),
    length = thread.getTotalLength();
  const knots = document.createElementNS(thread.namespaceURI, "g");
  for (let i = 0; i < 154; i++) {
    const { x, y } = thread.getPointAtLength((length * ((i * 89) % 157)) / 157);
    const grain = document.createElementNS(thread.namespaceURI, "circle");
    grain.setAttribute("cx", x + 3 * Math.sin(i * 47));
    grain.setAttribute(
      "cy",
      y + Math.sin(i * 57) * (0.7 + Math.pow(i % 7, 1.45)),
    );
    grain.setAttribute("r", 0.55 + (i % 6) * 0.19);
    grain.setAttribute("fill", i % 3 ? "#ffdf90" : "#ffffff");
    grain.style.animationDelay = -(i % 16) / 4 + "s";
    knots.append(grain);
  }
  heroLight.insertBefore(knots, heroLight.lastElementChild);
  const titles = all("h2").map((title) => {
    const svg = insert(
      title,
      `<svg class="guide-stroke" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" pathLength="1" stroke-dasharray="1" d="M2 14 Q78 0 219 6 Q246 7 190 10 Q142 12 132 14 Q218 7 294 9"/></svg>`,
    );
    return { title, stroke: svg.firstElementChild };
  });
  const scenery = chapters.map((el) => {
    if (el.id === "stack") return {};
    const plate = insert(
      el,
      '<div class="motion-art" aria-hidden="true"></div>',
    );
    const light = insert(el, '<div class="flare" aria-hidden="true"></div>');
    return { plate, light };
  });
  const outline = one("#outline");
  const trace = outline.cloneNode(false);
  trace.removeAttribute("id");
  trace.setAttribute("pathLength", "1");
  trace.setAttribute("stroke-dasharray", "1");
  trace.classList.add("star-trace");
  outline.after(trace);
  const starButtons = all("#map button");
  const path = one("#path");
  const nav = one("#menu");
  let enabled = false,
    pending = 0,
    dirty = true,
    width = 0,
    height = 0,
    compact = false,
    scene = [],
    items = [];
  let lastTime = 0,
    lastY = 0,
    speed = 0,
    limit = 0,
    clock = 0,
    heroRect,
    point = null;
  const sprites = [];
  const hooks = [];
  function hook(el, kind = "rise", n = 0) {
    if (el) hooks.push({ el, kind, n });
  }
  for (const { title } of titles) {
    hook(title, "ink");
    hook(title.previousElementSibling, "eyebrow");
    if (title.nextElementSibling.matches("p")) hook(title.nextElementSibling);
  }
  hook(one(".journal"), "journal");
  all(".marks button").forEach((b, i) => hook(b, "tab", i));
  all(".switch").forEach((s) => hook(s, "switch"));
  hook(one("#question"), "left");
  hook(one("#answers"), "rise");
  hook(one(".result"), "right");
  hook(one("#map"), "map");
  hook(one("#skill"), "right");
  all("#index>div").forEach((e, i) => hook(e, "tool", i));
  hook(one("#stack .note"));
  hook(one("#story"), "left");
  hook(one(".demo"), "demo");
  hook(one("#event"), "event");
  all("#mail label,.actions,.links").forEach((e, i) => hook(e, "mail", i));
  // Measure layout independently of animation transforms, including after a
  // journal, scenario or project choice changes the natural section heights.
  function box(el) {
    let x = 0,
      y = 0;
    for (let n = el; n; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function measure() {
    dirty = false;
    width = document.documentElement.clientWidth;
    height = innerHeight;
    compact = width <= 760;
    limit = max(0, document.documentElement.scrollHeight - height);
    const dpr = min(
      devicePixelRatio || 1,
      compact ? 1.35 : 1.25,
      Math.sqrt(2400000 / (width * height)),
    );
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heroRect = box(hero);
    heroRect.y = 0;
    scene = chapters.map((el, i) => ({
      el,
      ...box(el),
      ...scenery[i],
      ...titles[i],
      titleBox: box(titles[i].title),
    }));
    scene[0].paper = box(one(".journal"));
    items = hooks.map((obj) => ({ ...obj, ...box(obj.el) }));
  }
  const animated = new Set();
  function transform(el, value, alpha) {
    animated.add(el);
    if (el.style.transform !== value) el.style.transform = value;
    if (alpha !== undefined) el.style.opacity = alpha.toFixed(3);
  }
  // Each element moves only near the viewport boundaries. The central
  // reading area stays still for typing, pointer accuracy and keyboard focus.
  function choreograph(scroll) {
    const { y, h } = heroRect;
    const away = clip((scroll - y) / max(h, 1));
    const cinema = one("#home").classList.contains("cinema");
    if (cinema) transform(hero, "scale(1)");
    else
      transform(
        hero,
        "translate3d(0," +
          away * h * (compact ? -0.036 : 0.21) +
          "px,0) scale(" +
          (1 + 0.105 * away) +
          ")",
      );
    variable(
      one("#home"),
      "haze",
      cinema
        ? between(scroll, scene[0].y - heroRect.h, scene[0].y)
        : between(away, 0, 0.53),
    );
    heroLight.lastElementChild.style.strokeDashoffset = 1 - clip(away * 2.8);
    for (const s of scene) {
      const top = s.y - scroll;
      if (top > height + 90 || top + s.h < -90) continue;
      const progress = clip((height - top) / (height + s.h));
      const drift = progress - 0.5;
      if (s.el.id === "work") {
        // Bypass any scaling of the sample controls.
        const skyline = s.el.querySelector(".skyline");
        if (skyline)
          transform(
            skyline,
            "translateY(" +
              drift * 38 +
              "px) scale(" +
              (1 + 0.19 * drift * drift) +
              ")",
          );
      }
      if (s.plate) {
        transform(
          s.plate,
          "translate3d(0," +
            drift * min(height * (compact ? 0.145 : 0.3), s.h * 0.3) +
            "px,0)" +
            (s.el.id === "achievements"
              ? ""
              : " scale(" +
                (1 + drift * drift * (compact ? 0.28 : 0.62)) +
                ")"),
        );
        if (s.el.id === "about")
          transform(
            s.light,
            "rotate(" + drift * 65 + "deg)",
            0.4 + 0.3 * sin(PI * progress),
          );
        if (s.el.id === "work" || s.el.id === "achievements")
          transform(s.light, "translate3d(" + drift * 55 + "%,0,0)");
      } else variable(s.el, "sky-shift", drift * 260 + "px");
      const titleY = s.titleBox.y - scroll;
      const write = between(titleY, height * 0.93, height * 0.56);
      s.stroke.style.strokeDashoffset = 1 - write;
      variable(s.title, "spin", (1 - write) * -230 + 35 * drift + "deg");
    }
    for (const item of items) {
      const { el, kind, n, h, y } = item,
        top = y - scroll;
      if (top > height + 120 || top + h < -160) continue;
      const visible =
        el.contains(document.activeElement) &&
        document.activeElement.matches(":focus-visible");
      const delay =
        kind === "mail" || kind === "tool" || kind === "tab" ? n * 0.018 : 0;
      const enter = visible
        ? 1
        : max(
            between(top / height, 1.02 - delay, 0.75 - delay),
            between(scroll, limit - height * 0.35, limit),
          );
      const leave = visible ? 0 : between((top + h) / height, 0.16, -0.095);
      const i = 1 - enter;
      const a = clip(1 - i * 0.84 - leave * 0.68);
      const shift = (compact ? 24 : 45) * (i - leave);
      const side = compact ? 25 : 72;
      let t = "translate3d(0," + shift + "px,0)";
      switch (kind) {
        case "ink":
          t = "translate3d(" + -side * i + "px,0,0) rotate(" + -2 * i + "deg)";
          break;
        case "eyebrow":
          t = "translate3d(" + -30 * i + "px,0,0)";
          break;
        case "journal":
          t +=
            " perspective(1350px) rotateY(" +
            -37 * i +
            "deg) rotateZ(" +
            (-5 * i + leave * 3) +
            "deg)";
          break;
        case "tab":
          t = "translateY(" + 25 * i + "px)";
          break;
        case "switch":
          t = "translate3d(" + -side * i * 0.5 + "px,0,0)";
          break;
        case "left":
          t = "translate3d(" + -side * i + "px," + shift * 0.5 + "px,0)";
          break;
        case "right":
        case "tool":
          t = "translate3d(" + side * i + "px," + shift * 0.5 + "px,0)";
          break;
        case "demo":
          t +=
            " perspective(1400px) rotateY(" +
            23 * i +
            "deg) rotateX(" +
            9 * i +
            "deg)";
          break;
        case "event":
          t += " scale(" + (1 - 0.09 * i) + ")";
          break;
        case "mail":
          t = "translate3d(" + -i * 24 + "px," + shift * 0.55 + "px,0)";
          break;
        case "map": {
          // Keep the map itself stationary so dragging always hits real stars.
          const p = between(top / height, 1, 0.36);
          const completed = el.classList.contains("done");
          trace.style.strokeDashoffset = 1 - p;
          trace.style.opacity = completed ? 0 : 0.8 * (1 - between(p, 0.8, 1));
          starButtons.forEach((button, k) => {
            const fraction = between(p - k / 35, 0, 0.3);
            variable(
              button,
              "appear",
              0.2 + 0.8 * fraction + 0.23 * sin(PI * fraction),
            );
            variable(button, "roll", -110 * (1 - fraction) + "deg");
          });
          continue;
        }
      }
      if (el.classList.contains("result")) variable(path, "path", enter);
      transform(el, t, a);
    }
  }
  // A small number of procedurally drawn motes at different depths.
  function makeGlow(rgb) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const g = sprite.getContext("2d"),
      fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [p, opacity] of [
      [0, 1],
      [0.09, 0.92],
      [0.18, 0.55],
      [0.42, 0.14],
      [1, 0],
    ])
      fill.addColorStop(p, "rgba(" + rgb + "," + opacity + ")");
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
    return sprite;
  }
  sprites.push(makeGlow("255,208,101"), makeGlow("119,222,255"));
  function glow(x, y, r, alpha, blue = 0) {
    ctx.globalAlpha = clip(alpha);
    ctx.drawImage(sprites[blue], x - r, y - r, r * 2, r * 2);
  }
  function sparkle(x, y, r, alpha) {
    glow(x, y, r * 1.7, alpha * 0.76);
    ctx.globalAlpha = clip(alpha);
    ctx.fillStyle = "#fff9ce";
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 1.42);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 1.42);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.fill();
  }
  const rand = (i) => {
    const v = sin(i * 85.385 + 2.113) * 42315;
    return v - Math.floor(v);
  };
  const dust = Array.from({ length: 106 }, (_, i) => [
    rand(i),
    rand(i + 114),
    rand(i + 221),
    rand(i + 501),
  ]);
  function atmosphere(y, t) {
    ctx.clearRect(0, 0, width, height);
    const count = compact ? 43 : min(106, Math.ceil(width / 14));
    for (let i = 0; i < count; i++) {
      const [x0, y0, z, f] = dust[i];
      const x = x0 * width + sin(t * 0.23 + 57 * f + y * 0.001) * 18;
      const sy = y0 * (height + 60) - t * (4 + z * 9) - y * (0.12 + z * 0.55);
      const py = sy - Math.floor(sy / (height + 60)) * (height + 60) - 30;
      const a = (0.48 + 0.42 * sin(t * (0.6 + z) + 47 * f)) * (0.38 + 0.5 * z);
      if (i % 9 === 0) sparkle(x, py, 2.5 + z * 2.5, a);
      else glow(x, py, 3 + z * 5, a, i % 3 === 0 ? 1 : 0);
    }
    // A brief stream of shooting stars as the scroll gains velocity.
    for (let i = 0; i < (compact ? 3 : 7); i++) {
      const x = width * rand(i + 821);
      const p = (t * 0.22 + rand(i + 197) + y * 0.00054) % 1;
      const alpha = sin(p * PI) * (0.14 + speed * 0.55);
      const px = x + (p - 0.5) * width * 0.38,
        py = p * height;
      const size = (compact ? 24 : 58) * (1 + speed);
      const g = ctx.createLinearGradient(px - size, py - size * 0.57, px, py);
      g.addColorStop(0, "rgba(145,212,255,0)");
      g.addColorStop(1, "#fcf6cf");
      ctx.beginPath();
      ctx.moveTo(px - size, py - size * 0.57);
      ctx.lineTo(px, py);
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = alpha;
      ctx.stroke();
      glow(px, py, 6, alpha, 1);
    }
    if (point && t - point.time < 0.65) {
      glow(point.x, point.y, 25, 0.28 * (1 - (t - point.time) / 0.65));
    }
  }

  // A continuous flight path crosses each seam. Perspective and speed peak
  // as the ray banks past the viewer. Trail points are sampled in scroll space,
  // so reversing a wheel or touch gesture rewinds the wake without drift.

  function dart(x, y, span, heading, roll, fade, letter) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(span, span);
    ctx.globalAlpha = fade;
    const edge = (points, fill) => {
      ctx.beginPath();
      for (const [u, v, z] of points) {
        const tilt = roll - 0.37;
        const depth = v * sin(tilt) + z * cos(tilt);
        const proj = 4 / (4 - depth);
        ctx.lineTo(
          (u + 0.32 * depth) * proj,
          (v * cos(tilt) - z * sin(tilt)) * proj,
        );
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 0.75 / span;
      ctx.strokeStyle = "#ffefc3";
      ctx.stroke();
    };
    const nose = [0.65, 0, 0],
      crease = [-0.29, 0, 0],
      fold = [-0.35, 0.02, 0.21];
    edge([nose, [-0.55, -0.47, 0], crease], letter ? "#fff4ce" : "#82d2f6");
    edge([nose, crease, fold], letter ? "#bf8c5a" : "#3264b3");
    edge([nose, fold, [-0.61, 0.42, 0]], letter ? "#ffe0a6" : "#c8e9ff");
    edge([nose, fold, [-0.42, 0.16, 0.13]], letter ? "#f29f66" : "#5ca4eb");
    ctx.restore();
  }
  function glide(seam, index, progress, t) {
    const sign = index % 2 === 0 ? 1 : -1;
    const turn = ((index % 3) - 1) * 0.25;
    const px = progress;
    if (px < -0.1 || px > 1.16) return;
    const breath = sin(t * 1.15 + index) * 0.014;
    const span = min(width * 0.18, height * 0.285, 248);
    const swell = sin(clip(px) * PI);
    const size = span * (0.4 + 0.6 * swell);
    const fade = between(px, -0.04, 0.14) * (1 - between(px, 0.88, 1.12));
    const clearance = min(
      compact ? 34 : 60,
      height * 0.085,
      scene[index].h * 0.09,
    );
    const amplitude = clearance * (index === 0 ? 1.4 : 0.62);
    function position(s) {
      const f = s + breath;
      return [
        width * (sign === 1 ? -0.09 + 1.18 * f : 1.09 - 1.18 * f),
        seam +
          amplitude *
            (sin(f * PI * 2 + turn + t * 0.27) * 0.62 +
              cos(f * PI * 3 + index) * 0.38) +
          clearance * 0.15 * sin(t + index),
      ];
    }
    const [x, y] = position(px);
    const [bx, by] = position(px - 0.01);
    const heading = Math.atan2(y - by, x - bx);
    const bank = 0.51 * sin(px * 6 + index) + 0.18 * sin(t * 0.7);
    const ph = t * 2.25 + px * 7.5 + index * 2;
    const tailLength = compact ? 0.45 : 0.36;
    const tailN = compact ? 26 : 46;
    const [tx, ty] = position(px - tailLength);
    const ramp = ctx.createLinearGradient(tx, ty, x, y);
    ramp.addColorStop(0, "#7fcaff00");
    ramp.addColorStop(0.4, "#ffb34977");
    ramp.addColorStop(0.8, "#ffe491f0");
    ramp.addColorStop(1, "#fff9d0");
    ctx.save();
    for (let strand = -1; strand <= 1; strand++) {
      ctx.beginPath();
      for (let j = 0; j <= tailN; j++) {
        const d = 1 - j / tailN;
        const [u, v] = position(px - tailLength * d);
        const curl = amplitude * 0.32 * d * sin(d * 10 + t * 1.3) * strand;
        ctx.lineTo(u, v + curl);
        if (strand === 0) {
          const offset =
            (rand(index * 70 + j) - 0.5) * size * (0.12 + d * 0.39);
          const b = v + offset + 5 * cos(j + t * 1.4);
          glow(
            u,
            b,
            3 + rand(300 + j) * 5,
            fade * (1 - d) * 0.83,
            j % 4 === 0 ? 1 : 0,
          );
          if (j % 8 === 0)
            sparkle(u, b, 3 + 2 * sin(t * 3 + j), fade * (1 - d));
        }
      }
      ctx.lineWidth = strand === 0 ? 1.85 : 1;
      ctx.globalAlpha = fade * (strand === 0 ? 1 : 0.65);
      ctx.strokeStyle = ramp;
      ctx.stroke();
    }
    // Small companions take a slower, offset line through the same current.
    if (!compact && (index === 0 || index === 4)) {
      for (let k = 0; k < 2; k++) {
        const [u, v] = position(px - 0.12 - k * 0.082);
        SkyRay(
          ctx,
          u,
          v + (k ? 1 : -1) * size * 0.22,
          size * (0.34 - 0.08 * k),
          heading,
          bank * 0.9,
          ph - 1 - k,
          fade * 0.84,
        );
      }
    }
    glow(x, y, size * 0.67, 0.4 * fade, 1);
    if (index === 0) {
      // A tiny book lifts from the traveller and opens along the spine.
      const f = sin(PI * clip(px));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.38 + 0.45 * px);
      ctx.scale(size * 0.34, size * 0.34);
      ctx.globalAlpha = fade;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * (0.16 + 0.84 * f), 1);
        for (let z = 0; z < 4; z++) {
          const open = z * 0.061;
          ctx.beginPath();
          ctx.moveTo(0, -0.45);
          ctx.quadraticCurveTo(0.37, -0.64 - open, 1, -0.51 - open);
          ctx.lineTo(1, 0.62 - open);
          ctx.quadraticCurveTo(0.35, 0.47 - open, 0, 0.68);
          ctx.closePath();
          ctx.fillStyle = ["#8b482d", "#d9ac66", "#ffda8e", "#fff1c7"][z];
          ctx.fill();
        }
        ctx.strokeStyle = "#946735";
        ctx.lineWidth = 0.015;
        for (let row = 0; row < 4; row++) {
          ctx.beginPath();
          ctx.moveTo(0.13, -0.36 + row * 0.18);
          ctx.quadraticCurveTo(
            0.53,
            -0.48 + row * 0.18,
            0.86,
            -0.41 + row * 0.18,
          );
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (index === 1) {
      // The trail divides into three choices above the scenario controls.
      for (let side = -1; side <= 1; side++) {
        const d = clearance * side * sin(PI * clip(px)) * 0.8;
        const x0 = x + sign * size * 0.48,
          y0 = y + d;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + sign * size * 0.27, y + d, x0, y0);
        ctx.strokeStyle = "#ffdf94";
        ctx.lineWidth = 1;
        ctx.globalAlpha = fade * 0.82;
        ctx.stroke();
        sparkle(x0, y0, (compact ? 6 : 13) + sin(t * 4 + side) * 2, fade);
      }
      sparkle(x, y, compact ? 9 : 16, fade);
    } else if (index === 2) {
      ctx.globalAlpha = fade;
      for (let branch = -1; branch <= 1; branch++) {
        const strandPath = new Path2D();
        for (let j = 0; j <= 6; j++) {
          const xx = x + (j - 3) * size * 0.18;
          const yy =
            y +
            branch * (0.16 + 0.065 * cos(j * 2 + t)) * size +
            sin(j * 1.1 + t) * size * 0.055;
          strandPath.lineTo(xx, yy);
          if (j % 2 === 0)
            sparkle(xx, yy, (compact ? 4 : 8) + 2 * cos(t + j), fade);
        }
        ctx.strokeStyle = "#a4d6ff";
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6 * fade;
        ctx.stroke(strandPath);
      }
    } else if (index === 5) {
      dart(
        x,
        y,
        size * (index === 3 ? 0.47 : 0.6),
        heading,
        bank,
        fade,
        index === 5,
      );
    } else {
      SkyRay(ctx, x, y, size, heading, bank, ph, fade);
    }
    ctx.restore();
  }

  function handoff(seam, t, origin, section) {
    const cameraEnd = seam - heroRect.h;
    const progress = clip((-cameraEnd / height + 0.09) / 1.03);
    if (!progress) return;
    const paper = section.paper;
    const x0 = origin.x,
      y0 = origin.y + cameraEnd;
    const ex = paper.x + paper.w * 0.67,
      ey = seam + paper.y - section.y + 13;
    const u = between(progress, 0, 0.97);
    // A page glint lifts into a trail that curves through the seam, then
    // becomes ink as the actual notebook enters the viewport.
    const curl = (compact ? 0.18 : 0.22) * width;
    const at = (q) => [
      x0 + (ex - x0) * q + sin(PI * q) * curl + sin(q * PI * 2) * width * 0.05,
      y0 +
        (ey - y0) * q -
        0.17 * height * sin(PI * q * 2) +
        sin(t * 1.5 + q * 6) * q * (1 - q) * 24,
    ];
    ctx.save();
    const intensity =
      between(progress, 0, 0.12) * (1 - between(progress, 0.76, 1));
    for (let layer = 0; layer < 2; layer++) {
      const tail = new Path2D();
      for (let k = 0; k <= 60; k++) {
        const f = k / 60;
        const [x, y] = at(max(0, u - 0.54 * (1 - f)));
        const delta = sin(f * PI) * cos(f * 9 + t) * 12 * layer;
        tail.lineTo(x + delta, y + delta);
        if (layer === 0 && k % 3 === 0)
          glow(
            x + sin(k) * 9,
            y + sin(3 * k + t) * 7,
            6 + 3 * sin(k),
            intensity * f * 0.88,
          );
      }
      ctx.globalAlpha = intensity * (layer ? 0.35 : 0.92);
      ctx.strokeStyle = layer ? "#ffbd68" : "#fff2b8";
      ctx.lineWidth = layer ? 1 : 1.7;
      ctx.shadowBlur = 7;
      ctx.shadowColor = "#ffad36";
      ctx.stroke(tail);
    }
    const [x, y] = at(u);
    sparkle(x, y, (compact ? 10 : 17) + 2 * sin(4 * t), intensity);
    glow(x, y, compact ? 36 : 72, intensity * 0.62);
    ctx.restore();
  }
  function chapterEffects(scroll, t) {
    const away = clip((scroll - heroRect.y) / heroRect.h);
    const H = {
      width: heroRect.w * (1 + 0.105 * away),
      height: heroRect.h * (1 + 0.105 * away),
      left: heroRect.x - heroRect.w * 0.0525 * away,
      top:
        heroRect.y -
        scroll +
        away * heroRect.h * ((compact ? -0.036 : 0.21) - 0.105 * 0.71),
    };
    H.bottom = H.top + H.height;
    if (
      window.journalPoint &&
      scroll < scene[0].y &&
      scroll > height * 0.71 &&
      scroll <= scene[0].y - heroRect.h
    ) {
      const { x, y } = window.journalPoint;
      const a = between(scroll, height * 0.75, height * 0.999);
      glow(x, y, 32, a * 0.66);
      sparkle(x, y, 6 + 2 * sin(t * 3), a * 0.95);
    }
    if (H.bottom > 0 && !one("#home").classList.contains("cinema")) {
      if (width / height > 1.12)
        for (const [u, v, k] of [
          [0.22, 0.512, 0],
          [0.38, 0.54, 1],
          [0.558, 0.538, 2],
          [0.713, 0.522, 3],
        ]) {
          sparkle(
            H.left + H.width * u,
            H.top + H.height * v,
            H.width * (0.006 + 0.003 * cos(t * 2 - k)),
            0.76,
          );
        }
      // Rising specks follow the wind over the cliff on the opening shot.
      for (let k = 0; k < (compact ? 12 : 40); k++) {
        const f = (rand(k + 901) + t * 0.14 + scroll * 0.0013) % 1;
        const x = H.left + H.width * (0.03 + rand(408 + k) * 0.29 + f * 0.08);
        const y = H.top + H.height * (0.97 - 0.36 * f - 0.09 * rand(k + 702));
        glow(x, y, 4 + rand(40 + k) * 6, sin(f * PI) * 0.9);
      }
    }
    scene.forEach((s, k) => {
      const seam = s.y - scroll;
      if (seam > height * 1.22 || seam + s.h < 0) return;
      if (seam > -0.24 * height) {
        let p = (height * 1.025 - seam) / (height * 1.09);
        if (k === 0) p = (min(height, s.y) - seam) / (min(height, s.y) * 1.03);
        if (k === 0 && window.journalPoint)
          handoff(seam, t, window.journalPoint, s);
        else glide(seam, k, p, t);
      }
      if (s.el.id === "achievements") {
        const size = compact ? 340 : max(s.h, (width * 941) / 1672);
        const imgW = (size * 1672) / 941;
        const dx = width > 760 && width <= 1100 ? (width - imgW) * 0.3 : 0;
        const dy = compact ? 0 : (s.h - size) * 0.5;
        const drift =
          (clip((height - seam) / (height + s.h)) - 0.5) *
          min(height * (compact ? 0.145 : 0.3), s.h * 0.3);
        const points = [
          [0.08, 0.195],
          [0.125, 0.23],
          [0.194, 0.28],
          [0.233, 0.318],
          [0.239, 0.372],
          [0.165, 0.376],
          [0.404, 0.457],
          [0.471, 0.403],
          [0.514, 0.456],
        ];
        points.forEach(([a, b], i) => {
          const x = dx + a * imgW,
            y = seam + dy + b * size + drift;
          const pulse = 0.5 + 0.5 * sin(t * 2.8 + i * 1.26 - scroll * 0.012);
          if (x < width * 0.515 || compact)
            sparkle(x, y, (compact ? 4 : 8) * (1 + pulse), pulse * 0.92);
        });
      }
      // Slow atmospheric updrafts in the open margins, clear of the text.
      if (!compact && ["about", "work", "contact"].includes(s.el.id)) {
        for (let j = 0; j < 24; j++) {
          const u = (t * 0.103 + rand(j + 908) + scroll * 0.0004) % 1;
          const x =
            width * (0.71 + 0.27 * rand(j + 334) + 0.027 * sin(t + u * 4 + j));
          const y = seam + s.h * (0.99 - u * 0.86);
          if (s.el.id === "work" && x < width * 0.92 && u < 0.68) continue;
          glow(
            x,
            y,
            rand(j + 99) * 9 + 3,
            0.78 * sin(u * PI),
            j % 3 === 1 ? 1 : 0,
          );
        }
      }
    });
  }
  function request() {
    if (enabled && !pending && !document.hidden && !nav.open)
      pending = requestAnimationFrame(frame);
  }
  function frame(time) {
    pending = 0;
    if (!enabled || document.hidden || nav.open) return;
    const scroll = max(0, window.scrollY);
    const moved = scroll !== lastY,
      changed = dirty;
    const dt = min(80, max(0, time - lastTime));
    if (!moved && !dirty && dt < (compact ? 48 : 32)) {
      request();
      return;
    }
    if (dirty) measure();
    if (moved || changed) choreograph(scroll);
    speed +=
      (min(1, (abs(scroll - lastY) / max(1, dt)) * 0.28) - speed) *
      min(1, dt / 130);
    lastY = scroll;
    clock += dt * 0.001;
    lastTime = time;
    atmosphere(scroll, clock);
    chapterEffects(scroll, clock);
    window.skyFlight?.(
      scroll,
      clock,
      heroRect,
      scene,
      width,
      height,
      point,
      speed,
    );
    request();
  }
  function invalidate() {
    dirty = true;
    request();
  }
  const observer = new ResizeObserver(invalidate);
  addEventListener("cinema-ready", invalidate);
  const changeFX = new MutationObserver((changes) => {
    if (!enabled) return;
    for (const { target } of changes) {
      if (!target.matches("#try,#outcome,#skill,#story,#event,#question"))
        continue;
      target.getAnimations().forEach((a) => a.cancel());
      target.animate(
        [
          { opacity: 0.5, transform: "translateY(14px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 300, easing: "cubic-bezier(.18,.8,.3,1)" },
      );
    }
    invalidate();
  });
  function refresh() {
    enabled = !preference.matches;
    document.documentElement.classList.toggle("flying", enabled);
    if (enabled) {
      for (const el of [hero, document.body, ...chapters, ...all(".wrap")])
        observer.observe(el);
      for (const el of all(
        "#try,#outcome,#skill,#story,#event,#question,#answers",
      ))
        changeFX.observe(el, { childList: true });
      invalidate();
    } else {
      cancelAnimationFrame(pending);
      pending = 0;
      observer.disconnect();
      changeFX.disconnect();
      for (const el of animated) {
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
      }
      animated.clear();
      ctx.clearRect(0, 0, width, height);
    }
  }
  preference.addEventListener("change", refresh);
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", invalidate, { passive: true });
  addEventListener("pageshow", invalidate);
  addEventListener("focusin", invalidate);
  addEventListener("focusout", invalidate);
  addEventListener(
    "pointermove",
    (e) => {
      if (enabled && e.pointerType === "mouse")
        point = { x: e.clientX, y: e.clientY, time: clock };
    },
    { passive: true },
  );
  nav.addEventListener("close", invalidate);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(pending);
      pending = 0;
    } else invalidate();
  });
  document.fonts.ready.then(invalidate);
  refresh();
})();
