"use client";

import { useState } from "react";
import { principles, profile } from "@/data/profile";
import { setPrincipleIndex } from "@/lib/scene-state";

export function JourneySection() {
  const [activePrinciple, setActivePrinciple] = useState(0);

  const selectPrinciple = (idx: number) => {
    setActivePrinciple(idx);
    setPrincipleIndex(idx);
  };

  return (
    <section id="about" className="journey-section section">
      <div className="journey-grid">
        <div className="journey-spacer" aria-hidden="true" />

        <div className="journey-content">
          <div className="journey-card" data-kinetic-block>
            <span className="eyebrow">03 / Engineering journey</span>
            <h2 className="journey-lead">
              I’m Nithinraj P., a Computer Science Engineering student at{" "}
              <span>VIT Chennai</span>.
            </h2>
            <p className="journey-body">
              I build applications and developer tools, compete in CTFs and
              explore how systems work beneath the surface. I’m drawn to
              problems that bring software engineering and cybersecurity
              together.
            </p>
            <p className="journey-body">
              My goal is to build reliable software that solves a real problem,
              and to understand the decisions behind every layer of it.
            </p>

            <div className="education-stack">
              {profile.education.map((edu, i) => (
                <div className="edu-item" key={edu}>
                  <span className="mono edu-index">0{i + 1}</span>
                  <span>{edu}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="principles-panel" data-kinetic-block>
            <div className="principles-head">
              <span className="eyebrow">Engineering philosophy</span>
              <h3 className="principles-title">
                How I work<span className="slash">.</span>
              </h3>
            </div>

            <div className="principles-list" role="tablist" aria-label="Engineering principles">
              {principles.map(([title, body], i) => {
                const open = activePrinciple === i;
                return (
                  <button
                    key={title}
                    type="button"
                    role="tab"
                    aria-selected={open}
                    className={`principle-layer ${open ? "is-open" : ""}`}
                    onClick={() => selectPrinciple(i)}
                    onMouseEnter={() => selectPrinciple(i)}
                    data-cursor="INSPECT"
                  >
                    <div className="principle-row">
                      <span className="mono principle-num">0{i + 1}</span>
                      <span className="principle-name">{title}</span>
                      <span className="principle-indicator mono">
                        {open ? "ACTIVE" : "VIEW"}
                      </span>
                    </div>
                    <div className="principle-body-wrap">
                      <p className="principle-body">{body}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
