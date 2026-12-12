"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { sceneState, subscribeScene, type SceneId } from "@/lib/scene-state";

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

const SCENE_LABELS: Record<SceneId, string> = {
  hero: "01 // SINGULARITY",
  transform: "02 // FRACTURE & SHIFT",
  about: "03 // ENGINEERING JOURNEY",
  projects: "04 // PROJECT UNIVERSE",
  skills: "05 // TECHNICAL MATRIX",
  achievements: "06 // TRIVARNA CTF",
  contact: "07 // EVENT HORIZON",
};

export function World() {
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [sceneLabel, setSceneLabel] = useState(SCENE_LABELS.hero);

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

    const unsub = subscribeScene(() => {
      setSceneLabel(SCENE_LABELS[sceneState.scene] ?? SCENE_LABELS.hero);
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
        {/* Graceful fallback obsidian radial installation */}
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

        {/* Subtle cinematic vignette & atmospheric scan */}
        <div className="universe-vignette" />
      </div>

      {/* Persistent spatial telemetry indicator */}
      <div className="scene-hud mono" aria-hidden="true">
        <span className="hud-dot" />
        <span>{sceneLabel}</span>
      </div>
    </>
  );
}
