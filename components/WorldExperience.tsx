"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Globe2,
  Shield,
  Sparkles,
  Terminal,
} from "lucide-react";
import { principles, profile, result, skills } from "@/data/profile";
import { projects } from "@/data/projects";
import {
  getStationForProgress,
  notifyWorld,
  scrollToProgress,
  setHoveredSkill,
  setInspected,
  setPhilosophyIndex,
  STATIONS,
  stationWeight,
  worldState,
  type StationId,
} from "@/lib/world-data";
import { Ambience, LocalTime } from "./Story";

const CTF_EXIT_PREVIEW = [
  { code: "0", status: "CLEAR", note: "Coverage complete. No blocker found." },
  { code: "1", status: "BLOCKED", note: "Blocker flagged before player release." },
  { code: "2", status: "PARTIAL", note: "Coverage incomplete; package not cleared." },
] as const;

const CRICKET_INNINGS = [
  { match: "01 Apr · DC", predicted: 18.67, actual: 0 },
  { match: "05 Apr · SRH", predicted: 24.21, actual: 12 },
  { match: "09 Apr · KKR", predicted: 26.61, actual: 54 },
  { match: "12 Apr · GT", predicted: 23.59, actual: 9 },
] as const;

const PROJECT_WARP_LIST = [
  { id: "ctfproof" as const, num: "01", title: "CTFProof", progress: 0.415 },
  { id: "gamemetrics" as const, num: "02", title: "GameMetrics", progress: 0.505 },
  { id: "gamechain" as const, num: "03", title: "GameChain", progress: 0.595 },
  { id: "cricket" as const, num: "04", title: "Cricket Analytics", progress: 0.685 },
];

export function WorldExperience() {
  const trackRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<Record<StationId, HTMLElement | null>>({
    hero: null,
    about: null,
    philosophy: null,
    ctfproof: null,
    gamemetrics: null,
    gamechain: null,
    cricket: null,
    skills: null,
    achievements: null,
    contact: null,
  });

  const [activeStation, setActiveStation] = useState<StationId>("hero");
  const [expanded, setExpanded] = useState(false);
  const [activePhilosophy, setActivePhilosophy] = useState(0);
  const [ctfExit, setCtfExit] = useState(0);
  const [cricketIdx, setCricketIdx] = useState(2);
  const [hoveredSkill, setLocalHoveredSkill] = useState<string | null>(null);
  const [activeCtfArea, setActiveCtfArea] = useState(0);
  const [copied, setCopied] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const ctf = projects[0];
  const gm = projects[1];
  const gc = projects[2];
  const ca = projects[3];

  const setLayerRef = (id: StationId) => ({ "data-station": id }) as const;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = requestAnimationFrame(() => setReducedMotion(mq.matches));
    const onMq = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onMq);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      worldState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      worldState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();

    document.querySelectorAll<HTMLElement>("[data-station]").forEach((el) => {
      const id = el.getAttribute("data-station") as StationId | null;
      if (id) layerRefs.current[id] = el;
    });

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        lerp: 0.08,
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });

      const syncLayers = (p: number) => {
        const station = getStationForProgress(p);
        if (worldState.activeStation !== station.id) {
          worldState.activeStation = station.id;
          worldState.activeAccent = station.accent;
          worldState.activeLabel = station.label;
          setActiveStation(station.id);
        }
        notifyWorld();

        // Synchronize every spatial HTML overlay directly with camera Z-flight!
        for (const meta of STATIONS) {
          const el = layerRefs.current[meta.id];
          if (!el) continue;

          const w = stationWeight(p, meta);
          const past = p > meta.peak;
          const distFromPeak = p - meta.peak;

          if (meta.id === "hero") {
            // Hero disperses forward/upward as camera dives through the knot
            const dive = gsap.utils.clamp(0, 1, p / 0.105);
            el.style.opacity = String(Math.max(0, 1 - dive * 1.35));
            el.style.transform = `translate3d(0, ${-dive * 45}px, 0) scale(${1 + dive * 0.24})`;
            el.style.pointerEvents = dive < 0.45 ? "auto" : "none";
            el.style.visibility = dive < 0.95 ? "visible" : "hidden";
            continue;
          }

          if (meta.id === "contact" && p >= meta.peak) {
            el.style.opacity = "1";
            el.style.transform = "translate3d(0, 0, 0) scale(1)";
            el.style.pointerEvents = "auto";
            el.style.visibility = "visible";
            continue;
          }

          if (w <= 0.005) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
            el.style.visibility = "hidden";
            continue;
          }

          // Smooth spatial emergence from Z-depth: approaches cleanly, rests crisp, scales past lens
          const scale = past ? 1 + Math.min(0.22, distFromPeak * 3.2) : 0.86 + w * 0.14;
          const shiftY = past ? -Math.min(48, distFromPeak * 700) : (1 - w) * 34;
          el.style.opacity = String(w);
          el.style.transform = `translate3d(0, ${shiftY}px, 0) scale(${scale})`;
          el.style.pointerEvents = w > 0.45 ? "auto" : "none";
          el.style.visibility = "visible";
        }

        // Scrub Philosophy gate progress automatically between 0.245 -> 0.365
        if (p >= 0.245 && p <= 0.365) {
          const localIdx = Math.min(
            2,
            Math.floor(((p - 0.245) / 0.12) * 3),
          );
          if (worldState.philosophyIndex !== localIdx) {
            setPhilosophyIndex(localIdx);
            setActivePhilosophy(localIdx);
          }
        }
      };

      // Initial entrance choreography for hero typography
      gsap.from("[data-hero-char]", {
        yPercent: 118,
        rotateX: 36,
        opacity: 0,
        stagger: 0.03,
        duration: 0.95,
        ease: "power4.out",
      });

      const trigger = ScrollTrigger.create({
        trigger: trackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          worldState.progress = self.progress;
          syncLayers(self.progress);
        },
      });

      lenis.on("scroll", ({ velocity }: { velocity: number }) => {
        worldState.velocity = gsap.utils.clamp(-1.5, 1.5, velocity * 0.045);
        ScrollTrigger.update();
      });

      const tickerFn = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);

      // Anchor links smoothly warp to exact 3D coordinate on track
      const onAnchorClick = (e: MouseEvent) => {
        const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
          'a[href^="#"], a[href^="/#"]',
        );
        if (!anchor) return;
        const hash = anchor.getAttribute("href")?.replace(/^\/?#/, "");
        if (!hash) return;
        const station =
          STATIONS.find((s) => s.chapter === hash) ??
          STATIONS.find((s) => s.id === hash);
        if (station && trackRef.current) {
          e.preventDefault();
          const maxScroll = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
          const targetY = trackRef.current.offsetTop + maxScroll * station.peak;
          lenis.scrollTo(targetY, { duration: 1.4 });
          history.replaceState(null, "", `#${hash}`);
        }
      };
      document.addEventListener("click", onAnchorClick);

      // Handle initial hash arrival (e.g. /#projects from case study page)
      if (window.location.hash) {
        const hash = window.location.hash.replace(/^#/, "");
        const station =
          STATIONS.find((s) => s.chapter === hash) ??
          STATIONS.find((s) => s.id === hash);
        if (station && trackRef.current) {
          const maxScroll = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
          const targetY = trackRef.current.offsetTop + maxScroll * station.peak;
          window.scrollTo(0, targetY);
          worldState.progress = station.peak;
        }
      }

      syncLayers(worldState.progress);

      return () => {
        document.removeEventListener("click", onAnchorClick);
        trigger.kill();
        gsap.ticker.remove(tickerFn);
        lenis.destroy();
      };
    });

    return () => {
      cancelAnimationFrame(frame);
      mq.removeEventListener("change", onMq);
      window.removeEventListener("pointermove", onPointer);
      media.revert();
    };
  }, []);

  const toggleInspect = () => {
    const next = !expanded;
    setExpanded(next);
    setInspected(next);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const isProjectActive =
    activeStation === "ctfproof" ||
    activeStation === "gamemetrics" ||
    activeStation === "gamechain" ||
    activeStation === "cricket";

  // Accessible static fallback when prefers-reduced-motion: reduce
  if (reducedMotion) {
    return (
      <main className="reduced-flow">
        <section id="home" className="section">
          <p className="eyebrow">Portfolio / 2026</p>
          <h1 className="hero-title">NITHINRAJ.</h1>
          <p className="hero-tagline">
            Computer Science Engineering at VIT Chennai. Building tools, applications &amp; systems beneath the surface.
          </p>
        </section>
        <section id="about" className="section">
          <h2 className="eyebrow">Engineering Journey</h2>
          <p className="spatial-lead">I’m Nithinraj P., a Computer Science Engineering student at VIT Chennai.</p>
          {profile.education.map((edu) => (
            <p key={edu}>{edu}</p>
          ))}
          {principles.map(([title, body]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </section>
        <section id="projects" className="section">
          <h2 className="eyebrow">Project Universe</h2>
          {projects.map((p) => (
            <article key={p.slug} style={{ marginBottom: 32 }}>
              <h3>{p.title}</h3>
              <p>{p.intro}</p>
              <Link href={`/projects/${p.slug}`} className="pill">View case study</Link>
            </article>
          ))}
        </section>
        <section id="skills" className="section">
          <h2 className="eyebrow">Technical Arsenal</h2>
          {skills.map(([cat, list]) => (
            <div key={cat}>
              <h3>{cat}</h3>
              <p>{list.join(" / ")}</p>
            </div>
          ))}
        </section>
        <section id="achievements" className="section">
          <h2 className="eyebrow">Achievements</h2>
          <h3>{result.event} — Rank #{result.rank} of {result.teams}</h3>
          <Link href="/certificates/" className="pill">Certificate gallery</Link>
        </section>
        <footer id="contact" className="section">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </footer>
      </main>
    );
  }

  return (
    <main className="world-main">
      {/* 980vh Native Scroll Track with Exact Anchor Coordinates */}
      <div ref={trackRef} className="world-track">
        {/* Anchor markers for native hash scrolling & Navigation active detection */}
        <div id="home" className="track-anchor" style={{ top: "0%" }} />
        <div id="about" className="track-anchor" style={{ top: "17%" }} />
        <div id="philosophy" className="track-anchor" style={{ top: "30%" }} />
        <div id="projects" className="track-anchor" style={{ top: "41%" }} />
        <div id="skills" className="track-anchor" style={{ top: "78%" }} />
        <div id="achievements" className="track-anchor" style={{ top: "88%" }} />
        <div id="contact" className="track-anchor" style={{ top: "97%" }} />

        {/* Sticky 100svh Viewport Framing the Living 3D World */}
        <div className="spatial-viewport">
          {/* Quick Project Portal Switcher (visible inside Project Universe stages) */}
          <nav
            className={`project-warp-bar ${isProjectActive ? "is-visible" : ""}`}
            aria-label="Jump between 3D project worlds"
          >
            {PROJECT_WARP_LIST.map((pw) => (
              <button
                key={pw.id}
                type="button"
                className={`warp-pill mono ${activeStation === pw.id ? "is-active" : ""}`}
                onClick={() => scrollToProgress(pw.progress)}
                data-cursor="WARP"
              >
                <span>{pw.num}</span>
                <span>{pw.title}</span>
              </button>
            ))}
          </nav>

          {/* ========== STAGE 01: HERO (z = 0) ========== */}
          <section {...setLayerRef("hero")} className="spatial-layer layer-hero">
            <div className="hero-top-meta mono">
              <span>PORTFOLIO / 2026</span>
              <span>13.0827° N · CHENNAI</span>
            </div>

            <button
              type="button"
              className="core-inspect-hit"
              aria-label={expanded ? "Reassemble 3D sculpture" : "Separate 3D sculpture"}
              aria-pressed={expanded}
              onClick={toggleInspect}
              data-cursor={expanded ? "SEAL" : "SEPARATE"}
            >
              <span className="inspect-badge mono">
                <Sparkles size={13} />
                {expanded ? "Layers separated · click to seal" : "Click sculpture to separate"}
              </span>
            </button>

            <div className="hero-composition">
              <div className="eyebrow">
                Systems <span className="slash">/</span> Security{" "}
                <span className="slash">/</span> Creative Web
              </div>
              <h1 className="hero-title" aria-label="Nithinraj">
                {Array.from("NITHINRAJ").map((char, idx) => (
                  <span key={idx} className="hero-char-mask" aria-hidden="true">
                    <span data-hero-char className="hero-char">
                      {char}
                    </span>
                  </span>
                ))}
                <span className="hero-char-mask" aria-hidden="true">
                  <span data-hero-char className="hero-period" />
                </span>
              </h1>

              <div className="hero-lower">
                <p className="hero-tagline">
                  Computer Science Engineering at <strong>VIT Chennai</strong>.
                  <br />
                  Building tools, applications &amp; systems beneath the surface.
                </p>

                <div className="hero-cta-row">
                  <button
                    type="button"
                    className="pill magnetic"
                    onClick={() => scrollToProgress(0.415)}
                    data-cursor="ENTER"
                  >
                    Enter universe <ArrowUpRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="ghost-pill magnetic"
                    onClick={toggleInspect}
                    aria-pressed={expanded}
                    data-cursor={expanded ? "SEAL" : "SEPARATE"}
                  >
                    {expanded ? "Reassemble" : "Separate sculpture"}
                  </button>
                </div>
              </div>
            </div>

            <div className="hero-base">
              <button
                type="button"
                className="scroll mono"
                onClick={() => scrollToProgress(0.18)}
                data-cursor="FLY"
              >
                <span>
                  <ArrowDown size={15} />
                </span>
                Scroll to fly forward
              </button>
              <Ambience />
            </div>
          </section>

          {/* ========== STAGE 02: ABOUT / FRAGMENTED JOURNEY (z = -24) ========== */}
          <section {...setLayerRef("about")} className="spatial-layer layer-right">
            <div className="spatial-col">
              <span className="eyebrow">02 / Engineering journey</span>
              <h2 className="spatial-headline">
                I’m <span>Nithinraj P.</span>, building software &amp; exploring systems beneath the surface.
              </h2>
              <p className="spatial-copy">
                I build applications and developer tools, compete in CTFs and explore how systems work beneath the surface. I’m drawn to problems that bring software engineering and cybersecurity together.
              </p>
              <p className="spatial-copy">
                My goal is to build reliable software that solves a real problem, and to understand the decisions behind every layer of it.
              </p>
              <div className="spatial-edu-list">
                {profile.education.map((edu, i) => (
                  <div className="spatial-edu-row" key={edu}>
                    <span className="mono slash">0{i + 1}</span>
                    <span>{edu}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ========== STAGE 03: ENGINEERING PHILOSOPHY GATES (z = -48) ========== */}
          <section {...setLayerRef("philosophy")} className="spatial-layer layer-gates">
            <div className="gates-layout">
              <div className="gates-header">
                <span className="eyebrow">03 / Engineering philosophy</span>
                <h2 className="spatial-headline">
                  How I work<span className="slash">.</span>
                </h2>
              </div>

              <div className="gates-selector">
                {principles.map(([title, body], idx) => {
                  const active = activePhilosophy === idx;
                  return (
                    <button
                      key={title}
                      type="button"
                      className={`gate-item ${active ? "is-active" : ""}`}
                      onClick={() => {
                        setActivePhilosophy(idx);
                        setPhilosophyIndex(idx);
                      }}
                      data-cursor="OPEN GATE"
                    >
                      <div className="gate-item-top">
                        <span className="mono slash">GATE 0{idx + 1}</span>
                        <span className="gate-title">{title}</span>
                      </div>
                      {active && <p className="gate-body">{body}</p>}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ========== STAGE 04A: CTFPROOF VAULT (z = -72) ========== */}
          <section {...setLayerRef("ctfproof")} className="spatial-layer layer-right">
            <div className="spatial-col" style={{ ["--proj-accent" as string]: "#ff6332" }}>
              <span className="eyebrow">04A / {ctf.type}</span>
              <h2 className="project-spatial-title">{ctf.title}</h2>
              <p className="spatial-copy">{ctf.intro}</p>

              <div className="spatial-steps">
                {ctf.steps.map((s, idx) => (
                  <div key={s} className="spatial-step-line">
                    <span className="mono slash">0{idx + 1}</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              {/* Interactive CLI probe floating directly in the spatial layout */}
              <div className="spatial-probe">
                <div className="probe-cmd mono">
                  <Terminal size={13} /> ctfproof validate --policy release-policy.yml challenge
                </div>
                <div className="probe-buttons">
                  {CTF_EXIT_PREVIEW.map((item, j) => (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={ctfExit === j}
                      onClick={() => setCtfExit(j)}
                      data-cursor="EXIT"
                    >
                      Exit {item.code}
                    </button>
                  ))}
                </div>
                <p className="probe-status" aria-live="polite">
                  <strong className="mono">{CTF_EXIT_PREVIEW[ctfExit].status}</strong> —{" "}
                  {CTF_EXIT_PREVIEW[ctfExit].note}
                </p>
              </div>

              <div className="spatial-tech-row mono">
                {ctf.tech.join(" · ")}
              </div>

              <div className="spatial-actions">
                <Link href={`/projects/${ctf.slug}`} className="pill" data-cursor="CASE STUDY">
                  View case study <ArrowUpRight size={17} />
                </Link>
                {ctf.repo && (
                  <a href={ctf.repo} target="_blank" rel="noreferrer" className="ghost-pill" data-cursor="GITHUB">
                    GitHub <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            </div>
          </section>

          {/* ========== STAGE 04B: GAMEMETRICS WAVE (z = -94) ========== */}
          <section {...setLayerRef("gamemetrics")} className="spatial-layer layer-left">
            <div className="spatial-col" style={{ ["--proj-accent" as string]: "#7c9cff" }}>
              <span className="eyebrow">04B / {gm.type}</span>
              <h2 className="project-spatial-title">{gm.title}</h2>
              <p className="spatial-copy">{gm.intro}</p>
              <p className="spatial-copy">{gm.architecture}</p>

              <div className="spatial-steps">
                {gm.steps.map((s, idx) => (
                  <div key={s} className="spatial-step-line">
                    <span className="mono" style={{ color: "#7c9cff" }}>0{idx + 1}</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              <div className="spatial-tech-row mono">
                {gm.tech.join(" · ")}
              </div>

              <div className="spatial-actions">
                <Link href={`/projects/${gm.slug}`} className="pill" data-cursor="CASE STUDY">
                  View case study <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </section>

          {/* ========== STAGE 04C: GAMECHAIN LEDGER (z = -116) ========== */}
          <section {...setLayerRef("gamechain")} className="spatial-layer layer-right">
            <div className="spatial-col" style={{ ["--proj-accent" as string]: "#5ce1b8" }}>
              <span className="eyebrow">04C / {gc.type}</span>
              <h2 className="project-spatial-title">{gc.title}</h2>
              <p className="spatial-copy">{gc.intro}</p>
              <p className="spatial-copy">{gc.architecture}</p>

              <div className="spatial-steps">
                {gc.steps.map((s, idx) => (
                  <div key={s} className="spatial-step-line">
                    <span className="mono" style={{ color: "#5ce1b8" }}>0{idx + 1}</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              <div className="spatial-tech-row mono">
                {gc.tech.join(" · ")}
              </div>

              <div className="spatial-actions">
                <Link href={`/projects/${gc.slug}`} className="pill" data-cursor="CASE STUDY">
                  View case study <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </section>

          {/* ========== STAGE 04D: CRICKET ANALYTICS (z = -138) ========== */}
          <section {...setLayerRef("cricket")} className="spatial-layer layer-left">
            <div className="spatial-col" style={{ ["--proj-accent" as string]: "#eab85d" }}>
              <span className="eyebrow">04D / {ca.type}</span>
              <h2 className="project-spatial-title">{ca.title}</h2>
              <p className="spatial-copy">{ca.intro}</p>

              {/* Live IPL 2026 Held-out Prediction Probe */}
              <div className="spatial-probe">
                <div className="probe-cmd mono">IPL 2026 HELD-OUT // A. BADONI</div>
                <div className="probe-buttons">
                  {CRICKET_INNINGS.map((item, j) => (
                    <button
                      key={item.match}
                      type="button"
                      aria-pressed={cricketIdx === j}
                      onClick={() => setCricketIdx(j)}
                      data-cursor="MATCH"
                    >
                      {item.match}
                    </button>
                  ))}
                </div>
                <div className="cricket-bars" aria-live="polite">
                  <div>
                    <div className="bar-label mono">
                      <span>Predicted</span>
                      <span>{CRICKET_INNINGS[cricketIdx].predicted} runs</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill is-accent"
                        style={{
                          width: `${Math.min(100, (CRICKET_INNINGS[cricketIdx].predicted / 60) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="bar-label mono">
                      <span>Actual observed</span>
                      <span>{CRICKET_INNINGS[cricketIdx].actual} runs</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill is-paper"
                        style={{
                          width: `${Math.min(100, (CRICKET_INNINGS[cricketIdx].actual / 60) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="spatial-tech-row mono">
                {ca.tech.join(" · ")}
              </div>

              <div className="spatial-actions">
                <Link href={`/projects/${ca.slug}`} className="pill" data-cursor="CASE STUDY">
                  View case study <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </section>

          {/* ========== STAGE 05: TECHNICAL ARSENAL ASTROLABE (z = -160) ========== */}
          <section {...setLayerRef("skills")} className="spatial-layer layer-skills">
            <div className="skills-spatial-wrap">
              <div className="skills-spatial-top">
                <span className="eyebrow">05 / Technical arsenal</span>
                <h2 className="spatial-headline">
                  Tools I use<span className="slash">.</span>
                </h2>
                <p className="spatial-copy">
                  I’m building independent programming skills. I use AI assistance during implementation and learn by testing the results.
                </p>
                <p className="mono skill-active-note">
                  {hoveredSkill
                    ? `${hoveredSkill} · energizing orbital astrolabe`
                    : "Go for CTFProof · Flutter, Dart and Firebase for GameMetrics · React and Solidity for GameChain · Python for cricket analytics"}
                </p>
              </div>

              <div className="skills-spatial-lanes">
                {skills.map(([cat, list]) => (
                  <div className="skill-lane" key={cat}>
                    <span className="mono lane-label">{cat} · Used or explored</span>
                    <div className="lane-chips">
                      {list.map((item) => (
                        <button
                          key={item}
                          type="button"
                          className={`lane-chip ${hoveredSkill === item ? "is-active" : ""}`}
                          onMouseEnter={() => {
                            setLocalHoveredSkill(item);
                            setHoveredSkill(item);
                          }}
                          onMouseLeave={() => {
                            setLocalHoveredSkill(null);
                            setHoveredSkill(null);
                          }}
                          data-cursor="PULSE"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ========== STAGE 06: ACHIEVEMENTS SPIRE (z = -182) ========== */}
          <section {...setLayerRef("achievements")} className="spatial-layer layer-right">
            <div className="spatial-col">
              <span className="eyebrow">06 / Cybersecurity &amp; competition</span>
              <div className="ctf-rank-hero">
                <strong>#{result.rank}</strong>
                <span className="mono">OF {result.teams} TEAMS</span>
              </div>
              <h2 className="project-spatial-title">{result.event}</h2>
              <p className="mono ctf-team-line">
                <Shield size={14} /> Team {result.team} · {result.points} points · {result.solved} solved
              </p>

              <div className="ctf-areas">
                {result.areas.map((area, i) => (
                  <button
                    key={area}
                    type="button"
                    className={`area-pill mono ${activeCtfArea === i ? "is-active" : ""}`}
                    onClick={() => setActiveCtfArea(i)}
                    data-cursor="FOCUS"
                  >
                    0{i + 1} · {area}
                  </button>
                ))}
              </div>

              <div className="spatial-actions" style={{ marginTop: 22 }}>
                <Link href="/certificates/" className="pill" data-cursor="ARCHIVE">
                  Certificate gallery <ArrowUpRight size={17} />
                </Link>
              </div>
              <p className="spatial-note mono">
                Curated static archive maintained in data/certificates.ts
              </p>
            </div>
          </section>

          {/* ========== STAGE 07: CONTACT ECLIPSE HORIZON (z = -206) ========== */}
          <footer {...setLayerRef("contact")} className="spatial-layer layer-contact">
            <div className="contact-spatial-center">
              <span className="eyebrow">07 / Final horizon</span>
              <h2 className="contact-display">
                Let’s talk<span className="slash">.</span>
              </h2>

              <div className="contact-portal">
                <a className="contact-email magnetic" href={`mailto:${profile.email}`} data-cursor="MAIL">
                  <span>{profile.email}</span>
                  <ArrowUpRight size={32} />
                </a>
                <button type="button" className="ghost-pill magnetic" onClick={copyEmail} data-cursor="COPY">
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? "Copied" : "Copy email"}
                </button>
              </div>
            </div>

            <div className="contact-footer">
              <div className="location-time">
                <Globe2 size={16} />
                <span>Chennai, Tamil Nadu, India</span>
                <LocalTime />
              </div>
              <div className="footer-links">
                <a href={profile.github} target="_blank" rel="noreferrer" data-cursor="GITHUB">
                  GitHub <ArrowUpRight size={15} />
                </a>
                <a href={profile.linkedin} target="_blank" rel="noreferrer" data-cursor="LINKEDIN">
                  LinkedIn <ArrowUpRight size={15} />
                </a>
                <button
                  type="button"
                  className="warp-top"
                  aria-label="Back to origin"
                  onClick={() => scrollToProgress(0)}
                  data-cursor="ORIGIN"
                >
                  <ArrowUp size={16} />
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </main>
  );
}
