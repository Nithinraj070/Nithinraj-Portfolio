"use client";

import { useState } from "react";
import { ArrowDown, ArrowDownRight, Sparkles } from "lucide-react";
import { Ambience } from "./Story";
import { setInspected } from "@/lib/scene-state";

export function HeroSection() {
  const [expanded, setExpanded] = useState(false);

  const toggleInspect = () => {
    const next = !expanded;
    setExpanded(next);
    setInspected(next);
  };

  return (
    <>
      <section className="hero-stage" id="home">
        <div className="hero-top-meta mono" data-hero-meta>
          <span>PORTFOLIO / 2026</span>
          <span>13.0827° N · CHENNAI</span>
        </div>

        {/* Interactive Core Inspection Portal over the 3D Sculpture */}
        <button
          type="button"
          className="core-inspect-hit"
          aria-label={expanded ? "Reassemble 3D singularity" : "Fracture and inspect 3D singularity"}
          aria-pressed={expanded}
          onClick={toggleInspect}
          data-cursor={expanded ? "CLOSE CORE" : "FRACTURE"}
        >
          <span className="inspect-badge mono" data-hero-meta>
            <Sparkles size={13} />
            {expanded ? "Core fractured · click to seal" : "Click core to fracture"}
          </span>
        </button>

        <div className="hero-composition">
          <div className="eyebrow" data-hero-meta>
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

          <div className="hero-lower" data-hero-fade>
            <p className="hero-tagline" data-hero-meta>
              Computer Science Engineering at <strong>VIT Chennai</strong>.
              <br />
              Building tools, applications &amp; systems beneath the surface.
            </p>

            <div className="hero-cta-row" data-hero-meta>
              <a
                href="#projects"
                className="pill magnetic"
                data-cursor="EXPLORE"
              >
                Explore universe <ArrowDownRight size={18} />
              </a>
              <button
                type="button"
                className="ghost-pill magnetic"
                onClick={toggleInspect}
                aria-pressed={expanded}
                data-cursor={expanded ? "SEAL" : "FRACTURE"}
              >
                {expanded ? "Seal singularity" : "Fracture core"}
              </button>
            </div>
          </div>
        </div>

        <div className="hero-base" data-hero-fade>
          <a className="scroll mono" href="#transform" data-cursor="SCROLL">
            <span>
              <ArrowDown size={15} />
            </span>
            Scroll to enter
          </a>
          <Ambience />
        </div>
      </section>

      {/* Scene 02 — The Transformation: dedicated scroll-scrubbed transition window */}
      <section
        id="transform"
        className="transform-bridge"
        aria-label="Sculpture transformation sequence"
      >
        <div className="transform-streams" aria-hidden="true">
          <div className="stream-line mono" data-stream-left>
            <span>01 // TRACE INPUTS</span>
            <span>·</span>
            <span>DESIGN FOR FAILURE</span>
            <span>·</span>
            <span>SYSTEMS BENEATH THE SURFACE</span>
            <span>·</span>
            <span>SECURITY BY INSPECTION</span>
          </div>
          <div className="stream-line stream-accent" data-stream-right>
            <span>ARCHITECTURE</span>
            <span className="slash">/</span>
            <span>CRYPTOGRAPHY</span>
            <span className="slash">/</span>
            <span>COMPUTATION</span>
          </div>
        </div>
      </section>
    </>
  );
}
