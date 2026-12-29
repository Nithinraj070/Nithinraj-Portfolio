(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const stops = all("#menu nav a"),
    menu = $("#menu"),
    line = $("#progress");
  const sections = stops.map((a) => $(a.hash)),
    coords = [13, 25, 37, 26, 18, 29, 44];
  stops.forEach((a, i) => {
    a.style.setProperty("--stop", coords[i] + "%");
    a.style.setProperty("--i", i);
  });
  $("#menu nav").insertAdjacentHTML(
    "afterbegin",
    '<svg viewBox="0 0 100 700" preserveAspectRatio="none" aria-hidden="true"><path stroke="#ffdb88" stroke-width=".45" stroke-dasharray="1.1 3.5" fill="none" d="M13 50 C13 95 37 181 37 250 S18 377 18 450 S44 595 44 650"/></svg>',
  );
  menu.addEventListener("click", (e) => {
    if (e.target !== menu) return;
    const r = menu.getBoundingClientRect();
    if (
      e.clientX < r.x ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      menu.close();
  });
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (menu.open) menu.close();
      else menu.showModal();
    }
  });
  let pending = false,
    chapter = -1;
  function track() {
    pending = false;
    const end = document.documentElement.scrollHeight - innerHeight;
    const pct = Math.max(0, Math.min(1, scrollY / Math.max(1, end)));
    let here = sections.findLastIndex(
      (s) => s.getBoundingClientRect().top < innerHeight * 0.46,
    );
    if (pct >= 0.999) here = sections.length - 1;
    line.style.transform = "scaleX(" + pct + ")";
    if (here === chapter) return;
    if (chapter !== -1) window.skyCue("wind");
    chapter = here;
    stops.forEach((a, i) => {
      if (i === here) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  function update() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(track);
    }
  }
  addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(document.body);
  track();
  const follower = document.createElement("div");
  follower.id = "traveller";
  follower.setAttribute("aria-hidden", "true");
  follower.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M1 13A11 11 0 0 0 12 23M23 11A11 11 0 0 0 12 1"/></svg>';
  document.body.append(follower);
  let px = -200,
    py = -200,
    fx = px,
    fy = py,
    idle,
    echo = 0,
    finale = -10;
  addEventListener(
    "pointermove",
    (e) => {
      if (reduced.matches || e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      follower.classList.toggle("near", !!e.target.closest("a,button,summary"));
      follower.style.opacity = e.target.closest("input,select,textarea")
        ? "0"
        : "0.85";
      clearTimeout(idle);
      idle = setTimeout(() => (follower.style.opacity = 0), 600);
    },
    { passive: true },
  );
  const atlas = $("#map");
  let clock = 0;
  new MutationObserver(() => {
    if (atlas.classList.contains("done")) finale = clock;
    else finale = -10;
  }).observe(atlas, { attributes: true, attributeFilter: ["class"] });
  // Hidden flock when a visitor touches the great ray. Doesn't capture scrolling.
  $(".hero").addEventListener("click", (e) => {
    if (e.target.closest("a,button") || reduced.matches) return;
    const r = $(".leviathan").getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    if (x > 0.45 && x < 0.91 && y > 0.07 && y < 0.45) {
      echo = clock + 3.4;
      window.skyCue("wind");
    }
  });
  let flight, ctx;
  window.journeyFrame = (y, t, scene, w, h) => {
    clock = t;
    if (Math.abs(px - fx) + Math.abs(py - fy) > 0.1) {
      fx += (px - fx) * 0.32;
      fy += (py - fy) * 0.32;
      follower.style.transform =
        "translate(" + fx + "px," + fy + "px) rotate(" + t * 100 + "deg)";
    }
    if (t > echo && t - finale > 3.5) return;
    if (!flight) {
      flight = $("#flight");
      ctx = flight.getContext("2d");
    }
    if (echo > t) {
      for (let i = 0; i < 4; i++) {
        const p = (3.4 - echo + t) / 3.3 - i * 0.067;
        if (p <= 0 || p >= 1) continue;
        SkyRay(
          ctx,
          w * (0.59 + p * 0.52),
          h * (0.3 - 0.18 * p + 0.05 * Math.sin(p * 6 + i)),
          Math.min(w * 0.102, 135) * (1 - 0.14 * i),
          -0.24,
          0.38 * Math.sin(t + i),
          4 * t + i,
          Math.sin(Math.PI * p),
        );
      }
    }
    if (t - finale < 3.5) {
      const p = (t - finale) / 3.5,
        rect = atlas.getBoundingClientRect();
      const x = rect.x + rect.width * (0.46 + p * 0.85),
        cy = rect.y + rect.height * (0.46 - 0.44 * p);
      SkyRay(
        ctx,
        x,
        cy,
        rect.width * (0.3 + 0.44 * Math.sin(Math.PI * p)),
        -0.4,
        Math.sin(t * 2) * 0.52,
        t * 4,
        Math.sin(Math.PI * p) * 0.91,
      );
    }
  };
  // Never show a delivery animation for a draft or an unconfirmed request.
  const form = $("#mail");
  form.addEventListener("accepted", () => {
    window.skyCue("fold");
    if (reduced.matches) return;
    const box = form.getBoundingClientRect(),
      paper = document.createElement("div");
    paper.setAttribute("aria-hidden", "true");
    paper.className = "paper-flight";
    paper.innerHTML =
      '<svg width="140" height="92" viewBox="0 0 140 92"><path d="M0 1L140 38L19 91L42 47Z" fill="#fff4d7"/><path d="M42 47L140 38L46 63L19 91Z" fill="#e5af6f"/><path d="M0 1L140 38L42 47Z" fill="#fffbe6"/></svg>';
    document.body.append(paper);
    const x = box.x + box.width * 0.5 - 70,
      y = box.y + box.height * 0.5;
    const state = (a, b, rot, k) =>
      "translate(" +
      a +
      "px," +
      b +
      "px) rotate(" +
      rot +
      "deg) scale(" +
      k +
      ")";
    form.animate(
      [
        { transform: "perspective(650px) rotateX(0)" },
        {
          transform: "perspective(650px) rotateX(65deg) scale(.75)",
          opacity: 0.4,
        },
        { opacity: 1, transform: "none" },
      ],
      { duration: 900 },
    );
    paper.animate(
      [
        { transform: state(x, y, 10, 0.05), opacity: 0 },
        { transform: state(x, y, -18, 1), opacity: 1, offset: 0.22 },
        { transform: state(innerWidth * 0.59, y - 95, -4, 0.8), offset: 0.57 },
        { transform: state(innerWidth, -100, -38, 0.05), opacity: 0 },
      ],
      { duration: 2350, easing: "ease-in-out" },
    ).onfinish = () => paper.remove();
    echo = clock + 3.4;
  });
  // Lead the return trip with the folded letter from the contact chapter.
  $(".top").addEventListener("click", () => {
    if (reduced.matches) return;
    const wing = document.createElement("div");
    wing.className = "paper-flight";
    wing.setAttribute("aria-hidden", "true");
    wing.innerHTML =
      '<svg width="90" height="64" viewBox="0 0 140 92"><path d="M0 1L140 38L19 91L42 47Z" fill="#fff4d7"/><path d="M42 47L140 38L46 63L19 91Z" fill="#d48c49"/></svg>';
    document.body.append(wing);
    wing.animate(
      [
        {
          transform: "translate(8vw,82vh) rotate(-30deg) scale(.25)",
          opacity: 0,
        },
        { transform: "translate(42vw,45vh) rotate(-14deg)", opacity: 1 },
        {
          transform: "translate(80vw,2vh) rotate(-60deg) scale(.2)",
          opacity: 0,
        },
      ],
      { duration: 1350, easing: "ease-in-out" },
    ).onfinish = () => wing.remove();
  });
})();
