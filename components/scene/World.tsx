"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
const Sculpture = dynamic(() => import("./Sculpture"), { ssr: false });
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
  const [ready, setReady] = useState(false),
    [supported, setSupported] = useState(false),
    [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (gl) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          setSupported(true);
        }
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="stage">
      <div className="terrain" />
      <div className="sculpture">
        <div className={"standin " + (ready ? "hidden" : "")} aria-hidden>
          <div />
          <div />
          <div />
        </div>
        {supported && (
          <Guard>
            <Sculpture expanded={expanded} onReady={setReady} />
          </Guard>
        )}
        {ready && (
          <button
            className="inspect"
            aria-label="Separate monolith layers"
            aria-pressed={expanded}
            onClick={() => setExpanded(!expanded)}
          />
        )}
      </div>
    </div>
  );
}
