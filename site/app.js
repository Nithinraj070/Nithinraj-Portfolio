"use strict";
const byId = (id) => document.getElementById(id);
const menu = byId("menu");
for (const id of ["open", "heroMenu"])
  byId(id).onclick = () => menu.showModal();
menu.querySelectorAll("a").forEach((a) => (a.onclick = () => menu.close()));
function showMenu() {
  const edge = byId("heroMenu").getBoundingClientRect().bottom;
  byId("open").hidden = edge > 0;
}
showMenu();
addEventListener("resize", showMenu);
addEventListener("scroll", showMenu, { passive: true });
function choose(container, labels, selected) {
  const buttons = labels.map((name, i) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => set(i);
    container.append(button);
    return button;
  });
  function set(i) {
    buttons.forEach((btn, k) => btn.setAttribute("aria-pressed", k === i));
    selected(i);
  }
  set(0);
  return set;
}

const scenarios = [
  [
    "Full-stack",
    "Did my rating save?",
    "You tap Save on a game rating. The connection drops before the phone gets an answer. What should the app do?",
    [
      "Show “Saved” immediately",
      "Keep the rating pending and check the server",
      "Discard the edit",
    ],
    [
      "The screen looks settled, but the server may never have received the request. A later refresh could make the rating disappear.",
      "Keep the local edit visible, then reconcile it with the stored rating when the phone reconnects. That way the player can tell what is confirmed.",
      "The player loses their edit, even if the server accepted it. A pending state can preserve their work.",
    ],
    "I like tracing an action from the interface to storage and back. A lost reply makes this surprisingly interesting.",
  ],
  [
    "Cybersecurity",
    "Can the author ship this file?",
    "A release checker reads nine of ten files. None contains a flagged value. How would you describe the result?",
    ["All clear", "Nine checked, one uninspected", "Ten files failed"],
    [
      "That hides the one place the tool could not look. An author might publish the release with false confidence.",
      "Exactly. Findings and inspection coverage answer different questions. The author can review the remaining file before deciding.",
      "A gap in coverage calls for review. It does not establish that any particular file contains a secret.",
    ],
    "In CTFProof I separate the findings from the coverage report and keep sensitive matches out of the output.",
  ],
  [
    "Cloud & DevOps",
    "Where should the key live?",
    "A mobile game library needs data from an external service. The service requires a private API credential.",
    [
      "Put the credential in the mobile app",
      "Let a backend function make the request",
      "Ask every user for the service key",
    ],
    [
      "An app ships to the user’s device. Embedding a shared service credential there gives up control of the secret.",
      "This is the approach I use in GameMetrics. Firebase Functions call game services and return data to the app. The app does not need the service credential.",
      "Players should be able to manage a game library without setting up a developer account at each service.",
    ],
    "I’m learning how a service moves from a local build to the cloud, including packaging, checks and deployment.",
  ],
];
choose(
  document.querySelector(".route"),
  scenarios.map((s) => s[0]),
  (i) => {
    const [, title, prompt, options, results, why] = scenarios[i];
    byId("question").innerHTML = "<h3>" + title + "</h3><p>" + prompt + "</p>";
    const answers = byId("answers"),
      out = byId("outcome"),
      path = byId("path");
    answers.replaceChildren();
    path.classList.remove("lit");
    out.innerHTML = "<h3>Why I care</h3><p>" + why + "</p>";
    options.forEach((label, k) => {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.onclick = () => {
        for (const el of answers.children)
          el.setAttribute("aria-pressed", el === btn);
        path.classList.remove("lit");
        void path.offsetWidth;
        path.classList.add("lit");
        out.innerHTML =
          "<h3>" +
          (k === 1 ? "That’s my pick too." : "What happens next?") +
          "</h3><p>" +
          results[k] +
          '</p><p class="note">' +
          why +
          "</p>";
      };
      answers.append(btn);
    });
  },
);

const skills = [
  [
    "Go",
    "CTFProof",
    "The Windows CLI uses Go to check release inputs and report the limits of each inspection.",
  ],
  [
    "Dart",
    "GameMetrics",
    "I use Dart for the application logic behind the Flutter game library.",
  ],
  [
    "Java",
    "Practice",
    "I use small Java programs to study data structures and test boundary cases.",
  ],
  [
    "Python",
    "Practice",
    "I explore data structures and experiment with small programs in Python.",
  ],
  [
    "TypeScript",
    "Web development",
    "I’ve used types to describe the data a component expects from another part of an application.",
  ],
  [
    "Solidity",
    "GameChain",
    "The local ERC-721 contract records the asset creator separately from its current holder.",
  ],
  [
    "JavaScript",
    "Web development",
    "I use JavaScript for browser interactions and handling changes to the interface.",
  ],
  [
    "C",
    "Explored",
    "I’m developing my understanding of memory, pointers and how data is represented.",
  ],
  [
    "C++",
    "Explored",
    "I’m exploring containers, object lifetimes and how to choose between data structures.",
  ],
  [
    "React",
    "GameChain",
    "The frontend displays a sample asset’s owner and the sequence of transfers that led there.",
  ],
  [
    "Flutter",
    "GameMetrics",
    "I use widgets to present the game library, achievements and playtime views.",
  ],
  [
    "Firebase",
    "GameMetrics",
    "Authentication handles sign-in. Functions call external game services from the backend.",
  ],
  [
    "ERC-721",
    "GameChain",
    "I use ERC-721 to track the current holder of a sample asset and follow its transfers.",
  ],
  [
    "Firestore",
    "GameMetrics",
    "Cloud Firestore stores application records while Firebase Storage handles files.",
  ],
  [
    "Storage",
    "GameMetrics",
    "Firebase Storage handles files while Firestore stores structured data.",
  ],
  [
    "PostgreSQL",
    "Explored",
    "I’m familiarising myself with relational schemas and how constraints protect data quality.",
  ],
  [
    "MongoDB",
    "Explored",
    "I’ve explored document storage and how it differs from related tables.",
  ],
  [
    "Git",
    "Development",
    "I use version history to inspect changes as a project evolves.",
  ],
  [
    "Docker",
    "Learning",
    "I’m learning to package services so the same configuration can run in another environment.",
  ],
  [
    "Actions",
    "GitHub Actions",
    "I’m learning to run automated checks when a change reaches a repository.",
  ],
  [
    "Kali Linux",
    "CTF practice",
    "I’ve explored this Linux environment as part of my cybersecurity learning.",
  ],
  [
    "Vite",
    "GameChain",
    "Vite provides the local development setup and builds the React frontend.",
  ],
  [
    "ethers.js",
    "GameChain",
    "It connects the interface to the local node to read contract state and transfer events.",
  ],
  [
    "Hardhat",
    "GameChain",
    "A local chain lets me test registrations and transfers using sample assets.",
  ],
];
const pos = [
  [34, 58],
  [103, 79],
  [174, 92],
  [245, 83],
  [277, 44],
  [320, 80],
  [384, 77],
  [462, 52],
  [562, 28],
  [522, 90],
  [477, 142],
  [426, 176],
  [369, 196],
  [313, 216],
  [247, 201],
  [187, 175],
  [115, 143],
  [69, 110],
  [251, 252],
  [198, 288],
  [137, 312],
  [203, 356],
  [292, 349],
  [371, 319],
];
const pathD =
  "M" +
  pos
    .slice(0, 18)
    .map((p) => p.join(" "))
    .join("L") +
  "Z M313 216 Q300 244 251 252 T198 288 L137 312 Q164 352 203 356 T292 349 L371 319 Q125 396 163 317 Q302 250 313 216";
byId("outline").setAttribute("d", pathD);
const selected = new Set(),
  map = byId("map"),
  stars = [],
  list = [];
function light(i) {
  const [name, where, what] = skills[i];
  const last = [...selected].at(-1);
  if (!selected.has(i)) {
    if (last !== undefined) {
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line",
      );
      for (const [j, which] of [last, i].entries()) {
        line.setAttribute("x" + (j + 1), pos[which][0]);
        line.setAttribute("y" + (j + 1), pos[which][1]);
      }
      line.setAttribute("pathLength", "1");
      byId("lines").append(line);
    }
    selected.add(i);
  }
  stars.forEach((s, k) => {
    s.classList.toggle("current", i === k);
    for (const btn of [s, list[k]])
      btn.setAttribute("aria-pressed", selected.has(k));
  });
  const done = selected.size === skills.length;
  map.classList.toggle("done", done);
  byId("found").textContent =
    (done ? "✦ Manta complete · " : "") +
    selected.size +
    " / " +
    skills.length +
    " stars lit";
  byId("skill").innerHTML =
    '<div class="eyebrow">' +
    where +
    "</div><h3>" +
    name +
    "</h3><p>" +
    what +
    "</p>";
}
let row;
skills.forEach(([name], i) => {
  const marker = document.createElement("button");
  marker.style.left = pos[i][0] / 6 + "%";
  marker.style.top = pos[i][1] / 3.9 + "%";
  marker.innerHTML = "<b>✦</b><span>" + name + "</span>";
  marker.setAttribute("aria-label", name);
  marker.title = name;
  map.append(marker);
  stars.push(marker);
  if ([0, 9, 17].includes(i)) {
    row = document.createElement("div");
    row.innerHTML =
      "<small>" +
      { 0: "Languages", 9: "Frameworks & data", 17: "Tools & platforms" }[i] +
      "</small>";
    byId("index").append(row);
  }
  const key = document.createElement("button");
  key.textContent = name === "Actions" ? "GitHub Actions" : name;
  row.append(key);
  list.push(key);
  marker.onclick = key.onclick = () => light(i);
});
function clearStars() {
  selected.clear();
  byId("lines").replaceChildren();
  map.classList.remove("done");
  for (const btn of [...list, ...stars]) {
    btn.setAttribute("aria-pressed", "false");
    btn.classList.remove("current");
  }
  byId("found").textContent = "0 / " + skills.length + " stars lit";
  byId("skill").innerHTML =
    '<div class="eyebrow">Choose a star</div><h3>Where did I use it?</h3><p>Try Go for CTFProof, Flutter for GameMetrics or Solidity for GameChain.</p>';
}
byId("reset").onclick = clearStars;
clearStars();
let dragging = false,
  hit = -1;
function pick(e) {
  const r = map.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  const ds = pos.map(([u, v]) =>
    Math.hypot(x - (u * r.width) / 600, y - (v * r.height) / 390),
  );
  const dist = Math.min(...ds),
    i = ds.indexOf(dist);
  if (dist < Math.min(34, r.width * 0.056) && hit !== i) {
    hit = i;
    light(i);
  }
}
map.onpointerdown = (e) => {
  if (e.button !== 0) return;
  dragging = true;
  hit = -1;
  map.setPointerCapture(e.pointerId);
  pick(e);
};
map.onpointermove = (e) => {
  if (dragging) pick(e);
};
map.onpointerup =
  map.onpointercancel =
  map.onlostpointercapture =
    () => {
      dragging = false;
    };

const projects = [
  [
    "CTFProof",
    "Security engineering · Windows CLI",
    "Can I give this archive to players?",
    "A single misplaced flag can spoil a CTF challenge. I built an offline release checker so an author can inspect the package on their own machine.",
    "A policy separates player files from private author material. The Go CLI checks the manifest, inspects supported ZIP structures and scans declared text for accidental disclosures.",
    "A clean result is only useful if the author knows what was checked. The report separates findings from coverage and hides matched values. My PCAPNG experiments are separate from the public V1 tool.",
    "Go · Windows · YAML · ZIP",
    "https://github.com/Nithinraj070/CTFProof-v1",
    "View source",
  ],
  [
    "GameMetrics",
    "Mobile application",
    "Where did my playtime go?",
    "I wanted to see what I finished, which games I kept returning to and how much time I spent playing. The library brings Steam imports, ratings, favourites and achievements together.",
    "Flutter presents the library. Firebase Authentication supports Google Sign-In. Firestore stores records and Firebase Storage handles files.",
    "Steam and IGDB requests run through Firebase Functions. This keeps the service credentials out of the distributed phone app.",
    "Dart · Flutter · Firebase · Steam API",
    "https://play.google.com/store/apps/details?id=com.gamemetrics.app",
    "View on Google Play",
  ],
  [
    "GameChain",
    "Local blockchain prototype",
    "Who owns the asset now?",
    "I built a small local demo to follow a fictional game asset as it changes hands. The interface shows both the current holder and earlier transfers.",
    "A React client uses ethers.js to read a Solidity contract on a local Hardhat chain. The contract tracks the creator separately from the owner.",
    "Large media files stay off-chain. The contract stores a metadata reference and the interface reads Transfer events to build the history. The tokens only describe assets inside the demo.",
    "React · Vite · ethers.js · Solidity · ERC-721 · Hardhat",
    null,
    "Read the case study",
  ],
];
function showProject(i) {
  const [, cat, title, why, how, trade, tools, url, label] = projects[i];
  byId("story").innerHTML =
    '<div class="eyebrow">' +
    cat +
    "</div><h3>" +
    title +
    "</h3><p>" +
    why +
    "</p><p><strong>How it works. </strong>" +
    how +
    "</p><p><strong>Design decision. </strong>" +
    trade +
    "</p><small>" +
    tools +
    "</small>";
  if (url) {
    const source = document.createElement("a");
    source.href = url;
    source.target = "_blank";
    source.rel = "noopener";
    source.textContent = label + " ↗";
    byId("story").append(document.createElement("br"), source);
  } else {
    byId("story").insertAdjacentHTML(
      "beforeend",
      "<details><summary>Read the case study</summary><p>How can a player check an item’s history without trusting a single label on a screen?</p><dl><dt>Register</dt><dd>The React interface sends a registration through ethers.js. MetaMask signs it on a local Hardhat chain.</dd><dt>Transfer</dt><dd>The Solidity contract uses OpenZeppelin ERC-721. Ownership changes, while the creator stays the same.</dd><dt>Trace</dt><dd>The interface reads Transfer events from the start of the local chain and reconstructs the sequence in order.</dd></dl><p>Reading the entire history is practical at this scale. A much longer history would make the cost of that choice visible.</p><p>Tokens in this experiment do not grant copyright or commercial game licences.</p></details>",
    );
  }
  if (i === 0)
    byId("story").insertAdjacentHTML(
      "beforeend",
      "<details><summary>Inside a real CTFProof check</summary><p>In my Windows V1 smoke tests, the CLI returned these results for three release fixtures.</p><dl><dt>Exit 0</dt><dd>Strict ZIP, no declared flag. Complete scan, ineligible for release.</dd><dt>Exit 1</dt><dd>Declared flag found. Complete scan, release blocked.</dd><dt>Exit 2</dt><dd>Unsupported selected file. Incomplete scan, ineligible for release.</dd></dl><p>That first result is why I show coverage and release eligibility separately.</p></details>",
    );
  const box = byId("try");
  box.onchange = null;
  if (i === 0) {
    box.innerHTML =
      '<h3>Pack the handout</h3><p>Choose what goes into a fictional release, then check it against the sample rules.</p><label><input type="checkbox" checked> player/readme.txt</label><label><input type="checkbox" checked> author/solution.txt</label><label><input type="checkbox"> player/unknown.bin</label><button class="gold">Check selection →</button><output aria-live="polite"></output>';
    const out = box.querySelector("output");
    box.onchange = () =>
      (out.textContent = "Edited selection. Run the check again.");
    box.querySelector("button").onclick = () => {
      const [readme, solution, binary] = Array.from(
        box.querySelectorAll("input"),
        (input) => input.checked,
      );
      const issues = [];
      if (!readme) issues.push("Missing required readme.");
      if (solution)
        issues.push("Remove the private solution from the player package.");
      if (binary)
        issues.push("Coverage gap — inspect the unknown binary manually.");
      out.textContent = issues.length
        ? issues.join("\n")
        : "Ready in this example. The required readme is present and the private solution is excluded.";
    };
  } else if (i === 1) {
    box.innerHTML =
      '<h3>Plan a play session</h3><div class="meter" aria-hidden="true"><span></span></div><div class="stats"><span>Skybound</span><span>Night Trail</span></div><label>Extra hours for Skybound <input style="width:100%" type="range" min="0" max="20" value="3"></label><output></output><details><summary>View app screenshot</summary><img alt="GameMetrics statistics screen" src="gamemetrics.jpg"></details>';
    const range = box.querySelector("input");
    range.oninput = () => {
      const more = Number(range.value),
        hours = more + 4,
        pct = Math.round((hours / (hours + 12)) * 100);
      box.querySelector(".meter span").style.width = pct + "%";
      box.querySelector("output").textContent =
        "Skybound   " +
        hours +
        " h  (+" +
        more +
        ")\nNight Trail   12 h\n\nSkybound accounts for " +
        pct +
        "% of your " +
        (hours + 12) +
        " hours.";
    };
    range.oninput();
  } else {
    box.innerHTML =
      '<img alt="GameChain prototype preview" src="gamechain.jpg"><h3>Trace a transfer</h3><p>Pass a sample glider between three fictional players. This simulation stays in your browser.</p><button class="gold">Transfer to Sol →</button><output></output>';
    let turn = 0;
    const people = ["Mira", "Sol", "Ari"],
      btn = box.querySelector("button"),
      out = box.querySelector("output");
    const render = () => {
      btn.textContent =
        turn === 3
          ? "Reset demo ↺"
          : "Transfer to " + people[(turn + 1) % 3] + " →";
      out.textContent =
        "Creator   Mira\nCurrent holder   " +
        people[turn % 3] +
        "\nHistory   " +
        Array.from({ length: turn + 1 }, (_, k) => people[k % 3]).join(" → ");
    };
    btn.onclick = () => {
      turn = (turn + 1) % 4;
      render();
    };
    render();
  }
}
const selectProject = choose(
  byId("projects"),
  projects.map((p) => p[0]),
  showProject,
);
const linkedProject = new URLSearchParams(location.search).get("project");
const linkedIndex = projects.findIndex(
  ([name]) => name.toLowerCase() === linkedProject,
);
if (linkedIndex > 0) selectProject(linkedIndex);
const events = [
  [
    "Trivarna",
    "TRIVARNA CTF 2026",
    "I competed with Rogue Nation in four categories.",
    '<div class="disciplines"><span>⌘ Cryptography</span><span>◎ Digital forensics</span><span>⌖ OSINT</span><span>◇ Web security</span></div><div class="tally"><span><strong>17 / 377</strong>Team rank</span><span><strong>13,600</strong>Points</span><span><strong>22</strong>Solves</span></div>',
    "https://ctftime.org/ctf/1665",
    "Competition overview",
  ],
  [
    "Shaastra",
    "Shaastra CTF · IIT Madras",
    "I qualified for the final round. What draws me to CTFs is the moment a small observation changes how I understand the whole problem.",
    "<p>It’s a habit I carry into development too. Before changing code, I want to work out what evidence would confirm my explanation.</p>",
    "https://unstop.com/hackathons/ctf-capture-the-flag-iit-madras-1782683",
    "Event details",
  ],
  [
    "Community",
    "The Fable Club",
    "I’m a member of The Fable Club at VIT Chennai. It’s a student community exploring AI tools through projects and workshops.",
    "<p>In Cloud and DevOps, I’m interested in how a change travels from my laptop to a running service and which checks help catch a bad release.</p>",
    "https://thefableclub.com/",
    "Visit the club",
  ],
];
choose(
  byId("events"),
  events.map((e) => e[0]),
  (i) => {
    const [, title, copy, more, url, label] = events[i];
    byId("event").innerHTML =
      "<h3>" +
      title +
      "</h3><p>" +
      copy +
      "</p>" +
      more +
      '<a target="_blank" rel="noopener" href="' +
      url +
      '">' +
      label +
      " ↗</a>";
  },
);

// A verified Formspree form ID enables direct submission on the hosted site.
// No private service credentials belong in this file.
const formId = document
  .querySelector('meta[name="formspree-id"]')
  .content.trim();
const emailAddress = "pnithinraj07@gmail.com";
const mail = byId("mail"),
  send = byId("send"),
  alt = byId("alternative"),
  statusText = byId("mailNote");
if (formId) {
  send.textContent = "Send message ↗";
  statusText.textContent =
    "This form sends your details to Nithinraj via Formspree.";
}
const message = mail.elements.namedItem("message");
const sender = mail.elements.namedItem("name");
sender.oninput = () =>
  sender.setCustomValidity(sender.value.trim() ? "" : "Enter your name.");
message.oninput = () => message.setCustomValidity("");

mail.onsubmit = async (event) => {
  event.preventDefault();
  if (!message.value.trim()) {
    message.setCustomValidity("Write a message first.");
    message.reportValidity();
    return;
  }
  if (send.disabled) return;
  const data = Object.fromEntries(new FormData(mail));
  const body =
    data.message.trim() +
    "\r\n\r\n" +
    data.name.trim() +
    "\r\n" +
    data.email.trim();
  if (event.submitter === alt) {
    location.href =
      "mailto:" +
      emailAddress +
      "?subject=" +
      encodeURIComponent(data.subject) +
      "&body=" +
      encodeURIComponent(body);
    statusText.textContent =
      "Send the draft in your email app. If nothing opened, use the email address below.";
    return;
  }
  if (!formId) {
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: emailAddress,
      su: data.subject,
      body,
    });
    window.open(
      "https://mail.google.com/mail/?" + params,
      "_blank",
      "noopener,noreferrer",
    );
    statusText.textContent =
      "Press Send in Gmail to finish. If no draft opened, use your email app instead.";
    return;
  }
  const payload = new FormData(mail);
  send.disabled = alt.disabled = true;
  for (const field of mail.querySelectorAll("input,textarea,select"))
    field.disabled = true;
  statusText.textContent = "Sending your message…";
  try {
    const response = await fetch(
      "https://formspree.io/f/" + encodeURIComponent(formId),
      {
        method: "POST",
        body: payload,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!response.ok || (await response.json()).ok !== true)
      throw Error("Message not accepted");
    statusText.textContent = "Message accepted. Thank you for reaching out!";
    mail.reset();
    mail.dispatchEvent(new Event("accepted"));
  } catch {
    statusText.textContent =
      "Could not confirm receipt. Your message is still here. Try your email app.";
  } finally {
    send.disabled = alt.disabled = false;
    for (const field of mail.querySelectorAll("input,textarea,select"))
      field.disabled = false;
  }
};
