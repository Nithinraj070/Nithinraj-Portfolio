"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AudioLines } from "lucide-react";
export function Story() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = gsap.timeline();
      intro
        .from(".hero h1 span", {
          yPercent: 105,
          stagger: 0.035,
          duration: 0.86,
          ease: "power4.out",
        })
        .from(
          ".hero-copy > :not(h1)",
          { opacity: 0, y: 15, duration: 0.65, stagger: 0.08 },
          0.14,
        );
      gsap.to(".hero-copy", {
        yPercent: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "#home",
          start: "top top",
          end: "80% top",
          scrub: true,
        },
      });
      gsap.to(".terrain", {
        scale: 1.16,
        opacity: 0.18,
        ease: "none",
        scrollTrigger: {
          trigger: "#home",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
      const desktop = matchMedia("(min-width: 761px)");
      gsap.to(".sculpture", {
        x: () => (desktop.matches ? "-45vw" : "0"),
        y: () => (desktop.matches ? "0" : "8vh"),
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: "#home",
          start: "10% top",
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) =>
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 94%", once: true },
        }),
      );
      const listeners = gsap.utils
        .toArray<HTMLElement>(".magnetic")
        .map((el) => {
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const r = el.getBoundingClientRect();
            gsap.to(el, {
              x: (e.clientX - r.left - r.width / 2) * 0.11,
              y: (e.clientY - r.top - r.height / 2) * 0.18,
              overwrite: "auto",
              duration: 0.25,
            });
          };
          const reset = () => gsap.to(el, { x: 0, y: 0, overwrite: "auto" });
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", reset);
          return () => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", reset);
          };
        });
      return () => listeners.forEach((fn) => fn());
    });
    return () => media.revert();
  }, []);
  return null;
}
export function Ambience() {
  const ctx = useRef<AudioContext | null>(null),
    [playing, set] = useState(false);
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
    <button className="sound mono" onClick={toggle} aria-pressed={playing}>
      <AudioLines size={20} /> Sound {playing ? "on" : "off"}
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
