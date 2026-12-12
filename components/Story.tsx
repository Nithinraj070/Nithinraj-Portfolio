"use client";

import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AudioLines } from "lucide-react";
import { notifyScene, sceneState, type SceneId } from "@/lib/scene-state";

export function Story() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const media = gsap.matchMedia();
    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;

    const setScene = (next: SceneId) => {
      if (sceneState.scene !== next) {
        sceneState.scene = next;
        notifyScene();
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      sceneState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("pointermove", onPointer, { passive: true });

    media.add("(prefers-reduced-motion: no-preference)", () => {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });

      lenis.on("scroll", ({ velocity }: { velocity: number }) => {
        sceneState.velocity = gsap.utils.clamp(-1.4, 1.4, velocity * 0.04);
        ScrollTrigger.update();
      });

      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);

      // Intercept in-page anchor clicks so Lenis scrolls cleanly
      const onAnchorClick = (e: MouseEvent) => {
        const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
          'a[href^="#"], a[href^="/#"]',
        );
        if (!anchor) return;
        const hash = anchor.getAttribute("href")?.replace(/^\//, "");
        if (!hash || !hash.startsWith("#")) return;
        const target = document.querySelector(hash);
        if (target && lenis) {
          e.preventDefault();
          lenis.scrollTo(target as HTMLElement, { offset: -64, duration: 1.25 });
          history.replaceState(null, "", hash);
        }
      };
      document.addEventListener("click", onAnchorClick);

      // 1. Hero Entrance Choreography
      const heroIntro = gsap.timeline({ defaults: { ease: "power4.out" } });
      heroIntro
        .from("[data-hero-char]", {
          yPercent: 120,
          rotateX: 38,
          opacity: 0,
          stagger: 0.032,
          duration: 0.95,
        })
        .from(
          "[data-hero-meta]",
          {
            y: 18,
            opacity: 0,
            stagger: 0.08,
            duration: 0.7,
            ease: "power3.out",
          },
          0.22,
        );

      // 2. Global scroll progress
      ScrollTrigger.create({
        trigger: "main",
        start: "top top",
        endTrigger: "#contact",
        end: "bottom bottom",
        onUpdate: (self) => {
          sceneState.scroll = self.progress;
        },
      });

      // 3. Scene 01 -> 02: Hero Title Spatial Dispersion & Transformation Bridge
      const heroOutTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#home",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      heroOutTl
        .to(".hero-char-mask", {
          yPercent: -48,
          scale: 1.24,
          x: (i: number, _el: Element, list: Element[]) => {
            const center = (list.length - 1) / 2;
            return (i - center) * 22;
          },
          opacity: 0,
          stagger: { each: 0.015, from: "center" },
          ease: "none",
        })
        .to(
          "[data-hero-fade]",
          {
            y: -36,
            opacity: 0,
            ease: "none",
          },
          0,
        );

      // Scene triggers for 3D choreography
      ScrollTrigger.create({
        trigger: "#home",
        start: "top center",
        end: "75% top",
        onEnter: () => setScene("hero"),
        onEnterBack: () => setScene("hero"),
      });

      ScrollTrigger.create({
        trigger: "#transform",
        start: "top 75%",
        end: "bottom 35%",
        onEnter: () => setScene("transform"),
        onEnterBack: () => setScene("transform"),
      });

      // Transformation horizontal kinetic streams
      gsap.fromTo(
        "[data-stream-left]",
        { xPercent: 18, opacity: 0.15 },
        {
          xPercent: -22,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#transform",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );

      gsap.fromTo(
        "[data-stream-right]",
        { xPercent: -22, opacity: 0.15 },
        {
          xPercent: 18,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#transform",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );

      // 4. Scene 03: Engineering Journey (#about)
      ScrollTrigger.create({
        trigger: "#about",
        start: "top 55%",
        end: "bottom 40%",
        onEnter: () => setScene("about"),
        onEnterBack: () => setScene("about"),
        onUpdate: (self) => {
          sceneState.aboutProgress = self.progress;
        },
      });

      // 5. Scene 04: Project Universe (#projects)
      ScrollTrigger.create({
        trigger: "#projects",
        start: "top 55%",
        end: "bottom 40%",
        onEnter: () => setScene("projects"),
        onEnterBack: () => setScene("projects"),
        onUpdate: (self) => {
          sceneState.projectsProgress = self.progress;
        },
      });

      // 6. Scene 05: Technical Matrix (#skills)
      ScrollTrigger.create({
        trigger: "#skills",
        start: "top 55%",
        end: "bottom 40%",
        onEnter: () => setScene("skills"),
        onEnterBack: () => setScene("skills"),
      });

      // 7. Scene 06: Achievements (#achievements)
      ScrollTrigger.create({
        trigger: "#achievements",
        start: "top 58%",
        end: "bottom 40%",
        onEnter: () => setScene("achievements"),
        onEnterBack: () => setScene("achievements"),
      });

      // Scrubbed rotating radar ring + rank reveal in achievements
      gsap.to("[data-ctf-ring]", {
        rotation: 165,
        ease: "none",
        scrollTrigger: {
          trigger: "#achievements",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });

      // 8. Scene 07: Contact Horizon (#contact)
      ScrollTrigger.create({
        trigger: "#contact",
        start: "top 68%",
        end: "bottom bottom",
        onEnter: () => setScene("contact"),
        onEnterBack: () => setScene("contact"),
      });

      gsap.fromTo(
        "[data-contact-title]",
        { letterSpacing: "0.06em", opacity: 0.35, y: 40 },
        {
          letterSpacing: "-0.06em",
          opacity: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "#contact",
            start: "top 90%",
            end: "top 35%",
            scrub: true,
          },
        },
      );

      // Architectural line & dimensional block reveals (bidirectional scrub/reveal)
      gsap.utils.toArray<HTMLElement>("[data-kinetic-block]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 44, opacity: 0, clipPath: "inset(0 0 14% 0)" },
          {
            y: 0,
            opacity: 1,
            clipPath: "inset(0 0 0% 0)",
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });

      // Magnetic button interaction
      const magneticCleanups = gsap.utils
        .toArray<HTMLElement>(".magnetic")
        .map((el) => {
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const r = el.getBoundingClientRect();
            gsap.to(el, {
              x: (e.clientX - r.left - r.width / 2) * 0.16,
              y: (e.clientY - r.top - r.height / 2) * 0.22,
              overwrite: "auto",
              duration: 0.28,
              ease: "power2.out",
            });
          };
          const reset = () =>
            gsap.to(el, { x: 0, y: 0, overwrite: "auto", duration: 0.45, ease: "elastic.out(1, 0.5)" });
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", reset);
          return () => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", reset);
          };
        });

      return () => {
        document.removeEventListener("click", onAnchorClick);
        magneticCleanups.forEach((fn) => fn());
        if (tickerFn) gsap.ticker.remove(tickerFn);
        lenis?.destroy();
        lenis = null;
      };
    });

    return () => {
      window.removeEventListener("pointermove", onPointer);
      media.revert();
    };
  }, []);

  return null;
}

export function Ambience() {
  const ctx = useRef<AudioContext | null>(null);
  const [playing, set] = useState(false);

  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );

  async function toggle() {
    if (!ctx.current) {
      const ac = new AudioContext();
      ctx.current = ac;
      const gain = ac.createGain();
      gain.gain.value = 0;
      gain.connect(ac.destination);
      for (const hz of [55, 82.41, 110, 110.17, 164.81, 220.3]) {
        const osc = ac.createOscillator();
        osc.frequency.value = hz;
        osc.connect(gain);
        osc.start();
      }
      gain.gain.linearRampToValueAtTime(0.023, ac.currentTime + 2.2);
    }
    if (playing) await ctx.current.suspend();
    else await ctx.current.resume();
    set(!playing);
  }

  return (
    <button
      className="sound mono"
      onClick={toggle}
      aria-pressed={playing}
      data-cursor="AUDIO"
    >
      <AudioLines size={18} /> Sound {playing ? "on" : "off"}
    </button>
  );
}

export function LocalTime() {
  const [time, set] = useState("");
  useEffect(() => {
    const tick = () =>
      set(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      );
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);
  return <span>{time} IST</span>;
}
