/* Illustrated project environments. The original demos remain the source of truth. */
(() => {
  const work = document.getElementById("work");
  const demo = work?.querySelector(".demo");
  const sample = document.getElementById("try");
  const tabs = document.getElementById("projects");
  if (!demo || !sample || !tabs) return;
  const stage = document.createElement("div");
  stage.className = "world-stage";
  demo.prepend(stage);
  const skyline = document.createElement("div");
  skyline.className = "skyline";
  skyline.setAttribute("aria-hidden", "true");
  skyline.innerHTML = "<i></i><i></i><i></i>";
  work.prepend(skyline);
  const stars = Array.from({ length: 52 }, (_, i) => {
    const x = (i * 139 + 29) % 640,
      y = (i * 67 + 13) % 220;
    return (
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (i % 7 === 0 ? 1.8 : 0.85) +
      '" opacity="' +
      (0.28 + (i % 5) * 0.13) +
      '"/>'
    );
  }).join("");
  const defs = `<defs>
    <linearGradient id="wsSky" x2="0" y2="1"><stop stop-color="#051538"/><stop offset=".55" stop-color="#124976"/><stop offset="1" stop-color="#071b39"/></linearGradient>
    <linearGradient id="wsRock" x2=".35" y2="1"><stop stop-color="#519bac"/><stop offset=".3" stop-color="#265779"/><stop offset="1" stop-color="#101e40"/></linearGradient>
    <linearGradient id="wsMetal" x2="1" y2=".8"><stop stop-color="#ffdc95"/><stop offset=".28" stop-color="#a87a55"/><stop offset=".5" stop-color="#48657e"/><stop offset=".72" stop-color="#e3b876"/><stop offset="1" stop-color="#364764"/></linearGradient>
    <linearGradient id="wsGlass" x2="1" y2="1"><stop stop-color="#9deded" stop-opacity=".9"/><stop offset=".48" stop-color="#427fa9" stop-opacity=".82"/><stop offset="1" stop-color="#172952"/></linearGradient>
    <radialGradient id="wsGlow"><stop stop-color="#ffdc96" stop-opacity=".48"/><stop offset="1" stop-color="#ffdc96" stop-opacity="0"/></radialGradient>
    <linearGradient id="wsBeam" x2="0" y2="1"><stop stop-color="#88f6ee" stop-opacity=".7"/><stop offset="1" stop-color="#5bcef2" stop-opacity="0"/></linearGradient>
  </defs>`;
  function island(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-130 0 Q-74 -28 0 -22 Q88 -25 132 0 L104 30 76 36 58 67 32 75 8 110 -22 82 -45 73 -65 45 -98 34Z" fill="url(#wsRock)" stroke="#5194a5" stroke-width="1.5"/>
      <path d="M-130 0 L-74 16 -45 73 -22 82 -38 29 0 20 8 110 M0 20 L32 75 58 67 76 36 104 30 132 0 M-98 34 L-74 16 -38 29 M0 20 L48 13 76 36" fill="none" stroke="#74b5c0" stroke-opacity=".38"/>
      <path d="M-130 0 Q-75 -32 0 -24 Q82 -25 132 0 Q61 25 0 20 Q-70 23 -130 0Z" fill="#356e78" stroke="#87c6ac" stroke-width="2"/>
      <path d="M-111 0 Q-32 -19 95 -3" fill="none" stroke="#9dc9a4" stroke-opacity=".6"/>
      <path d="M-45 19 Q-37 45 -43 67 T-40 104 L-33 100 Q-36 74 -31 59 T-30 22Z" fill="#63c6d3" opacity=".62"/>
      <path d="M-40 22 Q-34 49 -38 67 T-36 101" fill="none" stroke="#c0f2e7" stroke-opacity=".8"/>
    </g>`;
  }
  function bg() {
    return `<rect width="640" height="290" fill="url(#wsSky)"/>
      <circle cx="494" cy="53" r="56" fill="url(#wsGlow)"/>
      <circle cx="494" cy="53" r="13" fill="#e7d39e" opacity=".85"/>
      <g fill="#c7eff5">${stars}</g>
      <g fill="none" stroke="#87b7d0" stroke-linecap="round">
       <path d="M-20 100 Q60 70 138 93 T300 91 T482 85 T680 72" opacity=".19" stroke-width="9"/>
       <path d="M-20 111 Q80 90 150 111 T322 103 T490 98 T670 88" opacity=".25" stroke-width="3"/>
       <path d="M-20 228 Q70 202 153 220 T312 218 T480 224 T670 206" opacity=".18" stroke-width="11"/>
      </g>
      <path d="M0 190 Q32 170 62 174 L88 190 122 183 146 194 172 190 196 205 H0Z" fill="#163756" opacity=".75"/>
      <path d="M420 202 L466 185 496 192 528 177 554 187 584 171 619 184 640 180 V216 H420Z" fill="#193755" opacity=".65"/>
    `;
  }
  function observatory() {
    return `<svg class="world-art" viewBox="0 0 640 290" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${defs}${bg()}
      <g class="world-cloud" fill="#73b5c2" opacity=".16"><ellipse cx="86" cy="238" rx="102" ry="5"/><ellipse cx="532" cy="248" rx="118" ry="6"/></g>
      ${island(316, 194, 1.17)}
      <g stroke="#b0bbbc" stroke-width="1.4">
       <path d="M223 190 L223 134 Q316 116 409 134 L409 190 Q316 212 223 190Z" fill="url(#wsMetal)"/>
       <path d="M232 185 L232 140 Q316 126 400 140 L400 185 Q316 203 232 185Z" fill="#213c58"/>
       ${Array.from({ length: 9 }, (_, i) => {
         const x = 239 + i * 19,
           y = 142 - Math.sin((i / 8) * Math.PI) * 6;
         return `<path d="M${x} ${y + 23} v-17 q5 -8 10 0 v17Z" fill="#ffd889" opacity="${i % 2 ? 0.65 : 0.95}"/><path d="M${x + 12} ${y - 2} v37" stroke="#bf9a6e" stroke-width="3"/>`;
       }).join("")}
       <path d="M217 132 Q316 111 415 132 L411 141 Q316 123 221 141Z" fill="url(#wsMetal)"/>
       <path d="M236 127 A80 80 0 0 1 396 127 Q316 144 236 127Z" fill="url(#wsGlass)"/>
       <path d="M316 47 Q272 74 263 132 M316 47 Q352 82 369 132 M316 47 V135 M243 106 Q316 123 389 106 M254 85 Q316 100 377 85" fill="none" stroke="#e5c28b" stroke-opacity=".8"/>
       <path d="M308 47 L311 37 321 37 325 47Z" fill="url(#wsMetal)"/>
      </g>
      <g class="world-scan"><path d="M316 43 L264 4 363 4Z" fill="url(#wsBeam)" opacity=".8"/><circle cx="316" cy="43" r="3" fill="#b7fff2"/></g>
      <path d="M108 223 Q317 252 533 221" fill="none" stroke="#e9bd7f" stroke-dasharray="2 7" opacity=".6"/>
    </svg>`;
  }
  function arcade() {
    return `<div class="world-phone" aria-label="GameMetrics preview">
       <div class="world-phone-screen">
        <div class="world-screen-slide" data-slide="0"><img src="gamemetrics.jpg" alt="GameMetrics application screenshot"></div>
        <div class="world-screen-slide world-sample" data-slide="1" hidden>
         <small>Sample playtime</small><strong>16 h</strong>
         <div class="world-chart" aria-hidden="true"><i style="--bar:36%"></i><i style="--bar:60%"></i><i style="--bar:42%"></i><i style="--bar:88%"></i><i style="--bar:65%"></i></div>
         <span>Session total</span>
        </div>
       </div>
      </div>
      <svg class="world-art world-back" viewBox="0 0 640 290" aria-hidden="true">${defs}${bg()}
       <g class="world-cloud">
        ${[68, 160, 462, 550]
          .map(
            (x, i) => `<g transform="translate(${x} ${i % 2 ? 125 : 151})">
         <path d="M-32 0 L-17 -29 13 -34 31 -15 26 10 5 22 -19 17Z" fill="url(#wsRock)" stroke="#6096a6"/>
         <path d="M-32 0 L-9 8 26 10 31 -15 5 -5 -17 -29Z" fill="url(#wsGlass)" stroke="#79bec0"/>
         <path d="M-13 -1 l13 -6 14 4 -12 7Z" fill="#ffd58a"/>
        </g>`,
          )
          .join("")}
       </g>
       <path d="M12 245 Q180 184 306 238 T628 230" fill="none" stroke="#ffce85" stroke-dasharray="3 8" opacity=".45"/>
      </svg>
      <div class="world-screen-nav" aria-label="Preview pages"><button type="button" data-page="0" aria-pressed="true">App</button><button type="button" data-page="1" aria-pressed="false">Sample chart</button></div>`;
  }
  function chain() {
    return `<svg class="world-art" viewBox="0 0 640 290" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${defs}${bg()}
      <g opacity=".55">${island(106, 135, 0.48)}${island(520, 110, 0.42)}</g>
      <g class="world-bridge" stroke="#ffe0a3" fill="none">
       <path d="M123 175 Q182 130 234 157 T341 166 T446 146 T539 137" stroke-width="12" opacity=".15"/>
       <path d="M123 171 Q182 126 234 153 T341 162 T446 142 T539 133" stroke-width="2"/>
       <path d="M123 181 Q182 136 234 163 T341 172 T446 152 T539 143" stroke-width="2"/>
       <path d="M123 176 Q182 131 234 158 T341 167 T446 147 T539 138" stroke-width="2" stroke-dasharray="4 8"/>
      </g>
      ${island(105, 181, 0.65)}${island(323, 153, 0.7)}${island(535, 157, 0.6)}
      ${[
        [105, 181],
        [323, 153],
        [535, 157],
      ]
        .map(
          ([x, y], i) => `<g transform="translate(${x} ${y})">
       <path d="M-16 -4 L-16 -29 0 -40 16 -29 16 -4 0 4Z" fill="url(#wsMetal)" stroke="#f0c888"/>
       <path d="M-16 -29 L0 -19 16 -29 M0 -19 V4" fill="none" stroke="#152f50"/>
       <path d="M-10 -24 V-11 M-5 -21 V-8 M5 -18 V-6 M10 -21 V-9" stroke="#ffe3a0" stroke-width="2"/>
       <circle class="world-owner" data-owner="${i}" cx="0" cy="-48" r="4" fill="#ffe2a3" opacity="${i === 0 ? 1 : 0.25}"/>
      </g>`,
        )
        .join("")}
      <g class="world-token" transform="translate(105 130)"><path d="M0 -9 L8 0 0 9 -8 0Z" fill="#ffe1a2" stroke="#fff0c2"/><path d="M0 -9 V9 M-8 0 H8" stroke="#af764a" fill="none"/></g>
    </svg>`;
  }
  const names = [
    ["The observatory", "Release inspection"],
    ["Arcade island", "Mobile app preview"],
    ["Connected islands", "Ownership transfer"],
  ];
  let active = -1,
    page = 0;
  function setPage(n) {
    page = n;
    stage
      .querySelectorAll("[data-slide]")
      .forEach((el) => (el.hidden = Number(el.dataset.slide) !== n));
    stage
      .querySelectorAll("[data-page]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", Number(el.dataset.page) === n),
      );
  }
  function update() {
    const selected = Array.from(tabs.children).findIndex(
      (el) => el.getAttribute("aria-pressed") === "true",
    );
    if (selected < 0) return;
    if (selected !== active) {
      active = selected;
      [...skyline.children].forEach((el, i) =>
        el.classList.toggle("land-active", i === active),
      );
      stage.innerHTML =
        [observatory, arcade, chain][active]() +
        '<div class="world-caption"><span>' +
        names[active][0] +
        "</span><small>" +
        names[active][1] +
        "</small></div>";
      stage.dataset.world = ["observatory", "arcade", "chain"][active];
      page = 0;
      if (active === 1) setPage(0);
    }
    const output = sample.querySelector("output");
    const result = output?.textContent || "";
    stage.classList.toggle(
      "world-checked",
      active === 0 && !!result && !result.startsWith("Edited"),
    );
    if (active === 0) {
      stage.classList.toggle("clear-inspection", result.startsWith("Ready"));
      stage.classList.toggle(
        "needs-review",
        stage.classList.contains("world-checked") &&
          !result.startsWith("Ready"),
      );
    }
    if (active === 1) {
      const hours = Number(sample.querySelector("input").value) + 4;
      stage.querySelector(".world-sample strong").textContent =
        12 + hours + " h";
      stage.querySelector(".world-chart i:last-child").style.height =
        (hours / 24) * 100 + "%";
    }
    if (active === 2) {
      const match = result.match(/Current holder\s+(Mira|Sol|Ari)/);
      const owner = match ? ["Mira", "Sol", "Ari"].indexOf(match[1]) : 0;
      const locations = [
        [105, 130],
        [323, 102],
        [535, 106],
      ];
      stage
        .querySelector(".world-token")
        ?.setAttribute(
          "transform",
          "translate(" + locations[owner].join(" ") + ")",
        );
      stage
        .querySelectorAll("[data-owner]")
        .forEach((el) =>
          el.setAttribute(
            "opacity",
            Number(el.dataset.owner) === owner ? "1" : ".25",
          ),
        );
    }
  }
  stage.addEventListener("pointermove", (e) => {
    if (
      active !== 1 ||
      e.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty(
      "--tilt",
      ((e.clientX - r.left) / r.width - 0.5) * 40 + "deg",
    );
  });
  stage.addEventListener("pointerleave", () =>
    stage.style.removeProperty("--tilt"),
  );
  stage.addEventListener("click", (e) => {
    const button = e.target.closest("[data-page]");
    if (button) setPage(Number(button.dataset.page));
  });
  let touchX = null,
    touchY = null;
  stage.addEventListener(
    "touchstart",
    (e) => {
      if (active !== 1 || !e.target.closest(".world-phone")) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX,
        dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5)
        setPage(dx < 0 ? 1 : 0);
      touchX = touchY = null;
    },
    { passive: true },
  );
  // Observe the demo output and tab changes without replacing their handlers.
  const observer = new MutationObserver(update);
  observer.observe(tabs, {
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-pressed"],
  });
  observer.observe(sample, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  update();
})();
