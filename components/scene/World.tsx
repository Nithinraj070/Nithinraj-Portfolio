"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { STATIONS, subscribeWorld, worldState } from "@/lib/world-data";

const UniverseCanvas = dynamic(() => import("./UniverseCanvas"), { ssr: false });

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function World() {
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hudLabel, setHudLabel] = useState(STATIONS[0].label);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);

    const frame = requestAnimationFrame(() => {
      setReduced(mq.matches);
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (gl) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          setSupported(true);
        }
      } catch {
        setSupported(false);
      }
    });

    const unsub = subscribeWorld(() => {
      setHudLabel(worldState.activeLabel);
      setProgressPct(Math.round(worldState.progress * 100));
    });

    return () => {
      cancelAnimationFrame(frame);
      mq.removeEventListener("change", onChange);
      unsub();
    };
  }, []);

  return (
    <>
      <div className="universe-backdrop" aria-hidden="true">
        <div className={`universe-fallback ${ready ? "is-hidden" : ""}`}>
          <div className="fallback-orb" />
          <div className="fallback-ring ring-a" />
          <div className="fallback-ring ring-b" />
        </div>

        {supported && (
          <Guard>
            <UniverseCanvas reduced={reduced} onReady={setReady} />
          </Guard>
        )}

        <div className="universe-vignette" />
      </div>

      {/* Minimal Spatial Telemetry HUD */}
      <div className="scene-hud mono" aria-hidden="true">
        <span className="hud-dot" />
        <span>{hudLabel}</span>
        <span className="hud-pct">{String(progressPct).padStart(2, "0")}%</span>
      </div>
    </>
  );
}
