"use strict";
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const cue = (name) => window.skyCue?.(name);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pages = [
    [
      "Start",
      "Introduction",
      "Who is Nithinraj?",
      "I’m Nithinraj P., a Computer Science Engineering student at VIT Chennai. I build mobile apps, developer tools and small experiments to understand what happens behind a screen.",
      "I’m drawn to software engineering and cybersecurity because both ask me to look closely at how a system behaves.",
      "Draw the path",
      "A tap travels through the interface, the network and the service that stores the result.",
    ],
    [
      "Study",
      "Education",
      "Two ways of asking questions",
      "At VIT Chennai, I study Computer Science and Engineering. I’m interested in how a choice in one part of a system changes the rest, from the interface to the data it stores.",
      "I also completed the Foundation level of the IIT Madras BS in Data Science programme. When I look at a chart, I want to know which observations went into it and what got left out.",
      "Read the chart",
      "Before interpreting a chart, check what was measured and which observations are missing.",
    ],
    [
      "Build",
      "Field notes",
      "Start small. Try to break it.",
      "I build the smallest version that lets me test one idea. With GameMetrics, a question about where my playtime went leads from the library screen to data from game services.",
      "I use AI assistance during implementation and I’m working on my independent programming skills. My goal is to explain why a solution works and what happens when an assumption fails.",
      "Test an assumption",
      "If a service is unavailable, what can the app still show from its saved data?",
    ],
    [
      "CTFs",
      "Competition notes",
      "The other side of a challenge",
      "In a CTF, I look for details that someone else missed. When preparing a challenge for players, I have to ask which clues I meant to share.",
      "CTFProof grew out of that question. It checks the actual handout and tells the author which parts it could inspect. I care about an unchecked file as much as a clear finding.",
      "Check coverage",
      "A clean finding list has meaning only alongside the list of files the tool could inspect.",
    ],
    [
      "Systems",
      "Engineering interests",
      "Follow the whole system",
      "A screen can look finished while a request is still waiting for a reply. I like tracing what happens from a user action through the backend and back to the screen.",
      "When a connection drops, I want the interface to show what is pending and what has been confirmed. That distinction shapes how I think about reliable software.",
      "Trace a reply",
      "An interrupted connection leaves the client unsure whether the server saved the change.",
    ],
    [
      "Learn",
      "Learning notes",
      "Keep the feedback loop open",
      "I’m exploring programming languages, frameworks and tools through projects and practice. I’m still developing fluency in writing code independently.",
      "I use AI assistance and try to work back through the implementation, checking assumptions and testing edge cases. I want to be able to explain the result in my own words.",
      "Review a change",
      "Read the change, test a boundary case and check whether the result matches your expectation.",
    ],
    [
      "Next",
      "Looking ahead",
      "The engineer I want to become",
      "I want to build meaningful, reliable and technically sophisticated software. Software engineering, cybersecurity and creative technology all give me different ways to approach that goal.",
      "I enjoy experimenting with practical tools and learning how systems work beneath the surface. I’m looking forward to building more and learning from the people who use what I make.",
      "Sketch the next step",
      "Start with a concrete problem, build a small test and use the result to guide the next change.",
    ],
  ];
  const leaf = $("#leaf"),
    marks = $(".marks");
  if (!leaf || !marks) return;
  let current = 0,
    flip;
  const buttons = pages.map(([label], i) => {
    const b = el("button", "", label);
    b.type = "button";
    b.setAttribute("aria-label", "Notebook page " + (i + 1) + ": " + label);
    b.onclick = () => show(i);
    marks.append(b);
    return b;
  });
  function sketch(i) {
    const paths = [
      '<circle cx="15" cy="28" r="6"/><path d="M22 28 Q45 4 67 25 T110 23 M102 18l9 5-8 6"/>',
      '<path d="M10 39H112 M19 34V25h16v9 M45 34V16h16v18 M72 34V9h16v25 M98 34V20h12v14"/>',
      '<path d="M17 11h30v26H17z M71 11h30v26H71z M49 24h20m-6-5 6 5-6 5"/>',
      '<path d="M22 14h77v25H22z M32 14V8h55l12 6 M42 24h33m-33 7h24"/>',
      '<path d="M12 23h25m8 0h23m8 0h31 M37 18v10m31-10v10 M18 18l-6 5 6 5 M101 18l6 5-6 5"/>',
      '<path d="M22 29l13 10 24-30 M70 16h35m-35 9h30m-30 9h23"/>',
      '<path d="M11 38l24-17 18 9 26-22 31 14 M79 8h13m-13 0v12"/>',
    ];
    return (
      '<svg aria-hidden="true" viewBox="0 0 124 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      paths[i] +
      "</svg>"
    );
  }
  function show(i) {
    const old = current;
    if (flip) {
      flip.remove();
      flip = null;
    }
    if (old !== i && !reduce.matches) {
      const sheet = el("div", "ink-flip");
      sheet.setAttribute("aria-hidden", "true");
      sheet.innerHTML = leaf.innerHTML;
      sheet.querySelectorAll("button,a").forEach((n) => n.remove());
      sheet.classList.toggle("backward", i < old);
      leaf.append(sheet);
      flip = sheet;
      sheet.addEventListener(
        "animationend",
        () => {
          sheet.remove();
          if (flip === sheet) flip = null;
        },
        { once: true },
      );
    }
    current = i;
    const [, caption, title, a, b, sketchTitle, sketchCopy] = pages[i];
    leaf
      .querySelectorAll(":scope > :not(.ink-flip)")
      .forEach((n) => n.remove());
    const content = el("div", "ink-page");
    const small = el("small", "", "✦   " + caption);
    content.append(small, el("h3", "", title), el("p", "", a), el("p", "", b));
    const note = el("details", "ink-margin");
    const summary = el("summary");
    summary.innerHTML = sketch(i) + "<span>" + sketchTitle + "</span>";
    note.append(summary, el("p", "", sketchCopy));
    content.append(note);
    leaf.insertBefore(content, flip || null);
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    $("#prev").disabled = i === 0;
    $("#page").textContent = i + 1 + " / " + pages.length;
    $("#next").textContent =
      i === pages.length - 1 ? "Start again ↺" : "Turn page →";
    if (old !== i) cue("page");
  }
  $("#prev").onclick = () => show(Math.max(0, current - 1));
  $("#next").onclick = () => show((current + 1) % pages.length);
  let touch;
  leaf.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches[0];
    },
    { passive: true },
  );
  leaf.addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX,
        dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5)
        show(
          Math.max(0, Math.min(pages.length - 1, current + (dx < 0 ? 1 : -1))),
        );
      touch = null;
    },
    { passive: true },
  );
  show(0);
  // Relate the selected tool to the project links already provided by the atlas.
  const skill = $("#skill"),
    map = $("#map"),
    atlas = $(".atlas");
  if (skill && map && atlas) {
    const relations = [
      ["Go", "Kali Linux"],
      ["Flutter", "Dart", "Firebase", "Firestore", "Storage"],
      ["React", "Solidity", "ethers.js", "Hardhat", "Vite", "ERC-721"],
    ];
    let lastCount = 0;
    const progress = el("div", "atlas-progress");
    progress.setAttribute("aria-hidden", "true");
    progress.innerHTML = "<span></span>";
    map.after(progress);
    function sync() {
      const selected = [...map.querySelectorAll("button[aria-pressed=true]")];
      const count = selected.length;
      progress.firstChild.style.width =
        (count / Math.max(1, map.querySelectorAll("button").length)) * 100 +
        "%";
      if (count > lastCount)
        cue(
          count === map.querySelectorAll("button").length ? "complete" : "star",
        );
      lastCount = count;
      skill.querySelector(".atlas-related")?.remove();
      const name = skill.querySelector("h3")?.textContent;
      const family = relations.find((group) => group.includes(name));
      const nodes = [...map.querySelectorAll("button")];
      const nearby = nodes.filter((btn) =>
        family?.includes(btn.getAttribute("aria-label")),
      );
      nodes.forEach((btn) =>
        btn.classList.toggle("neighbour", nearby.includes(btn)),
      );
      const vector = map.querySelector("svg");
      vector.querySelector(".links-sky")?.remove();
      if (!family) return;
      const origin = nodes.find(
        (btn) => btn.getAttribute("aria-label") === name,
      );
      const lines = document.createElementNS(vector.namespaceURI, "g");
      lines.setAttribute("class", "links-sky");
      for (const target of nearby) {
        if (target === origin) continue;
        const ray = document.createElementNS(vector.namespaceURI, "line");
        for (const [i, btn] of [origin, target].entries()) {
          ray.setAttribute("x" + (i + 1), parseFloat(btn.style.left) * 6);
          ray.setAttribute("y" + (i + 1), parseFloat(btn.style.top) * 3.9);
        }
        ray.setAttribute("pathLength", 1);
        lines.append(ray);
      }
      vector.append(lines);
      const related = el("div", "atlas-related");
      related.append(el("small", "", "Explore related tools"));
      family
        .filter((n) => n !== name)
        .forEach((n) => {
          const target = [...$("#index").querySelectorAll("button")].find(
            (b) => b.textContent === n,
          );
          if (!target) return;
          const b = el("button", "", n);
          b.type = "button";
          b.onclick = () => target.click();
          related.append(b);
        });
      const project = skill.querySelector(".eyebrow")?.textContent;
      const link = [...document.querySelectorAll("#projects button")].find(
        (btn) => btn.textContent === project,
      );
      if (link) {
        const jump = el("a", "visit-project", "Try " + project + " →");
        jump.href = "#work";
        jump.onclick = () => link.click();
        related.append(jump);
      }
      skill.append(related);
    }
    const observer = new MutationObserver(() => {
      observer.disconnect();
      sync();
      observer.observe(skill, { childList: true });
    });
    sync();
    observer.observe(skill, { childList: true });
  }
  const event = $("#event");
  if (event) {
    const trophy = el("details", "trophy-art");
    trophy.innerHTML =
      '<summary>Explore team placement</summary><div aria-hidden="true"><svg viewBox="0 0 220 130" fill="none"><g class="trophy-orbits" stroke="currentColor" stroke-width="1"><ellipse cx="110" cy="64" rx="95" ry="36" transform="rotate(-13 110 64)"/><ellipse cx="110" cy="64" rx="75" ry="49" transform="rotate(16 110 64)"/></g><g class="trophy-cup" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M81 28h58l-5 35q-4 20-24 24-20-4-24-24z M81 36H64q0 29 24 30 M139 36h17q0 29-24 30 M105 86v14l-18 8v6h46v-6l-18-8V86"/><path d="M110 41l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z"/></g><g fill="currentColor"><path d="M35 34l2 6 6 2-6 2-2 6-2-6-6-2 6-2z M180 72l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M147 12l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g></svg></div><p>Rogue Nation placed 17th among 377 participating teams. The rank is approximately the top 4.5% of the field.</p>';
    event.after(trophy);
    const crest = trophy.querySelector("div");

    crest.className = "crest";
    function syncTrophy() {
      trophy.hidden = !event
        .querySelector("h3")
        ?.textContent.includes("TRIVARNA");
      if (!trophy.hidden && !event.contains(crest)) event.prepend(crest);
    }
    new MutationObserver(syncTrophy).observe(event, { childList: true });
    syncTrophy();
  }
})();
