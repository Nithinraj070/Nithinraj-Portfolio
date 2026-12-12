"use client";

import { useState } from "react";
import { skills } from "@/data/profile";
import { setSkillPulse } from "@/lib/scene-state";

const SKILL_CONNECTIONS: Record<string, string[]> = {
  Go: ["CTFProof"],
  Flutter: ["GameMetrics"],
  Dart: ["GameMetrics"],
  Firebase: ["GameMetrics"],
  React: ["GameChain"],
  Solidity: ["GameChain"],
  Python: ["Cricket Analytics"],
  JavaScript: ["GameChain", "Portfolio 3D"],
  TypeScript: ["Portfolio 3D"],
};

export function SkillsMatrix() {
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);

  const onEnter = (item: string) => {
    setHoveredSkill(item);
    setSkillPulse(1);
  };

  const onLeave = () => {
    setHoveredSkill(null);
    setSkillPulse(0);
  };

  const connectedProjects = hoveredSkill ? SKILL_CONNECTIONS[hoveredSkill] : null;

  return (
    <section className="section skills-matrix" id="skills">
      <div className="skills-head" data-kinetic-block>
        <div>
          <span className="eyebrow">05 / Technical identity</span>
          <h2 className="display-md">
            Tools I use<span className="slash">.</span>
          </h2>
        </div>

        <div className="skills-lead-wrap">
          <p className="skills-lead">
            I’m building independent programming skills. I use AI assistance
            during implementation and learn by testing the results.
          </p>
          <div className="skill-connection-readout mono" aria-live="polite">
            {hoveredSkill ? (
              connectedProjects ? (
                <span>
                  {hoveredSkill} → Applied in {connectedProjects.join(" · ")}
                </span>
              ) : (
                <span>{hoveredSkill} → Core engineering toolkit</span>
              )
            ) : (
              <span>Hover any technology node to inspect project links</span>
            )}
          </div>
        </div>
      </div>

      <div className="skills-grid">
        <div className="skill-cluster is-wide" data-kinetic-block>
          <div className="cluster-head">
            <h3>Project experience</h3>
            <span className="mono">Production &amp; prototype stack</span>
          </div>
          <p className="cluster-summary">
            Go for CTFProof · Flutter, Dart and Firebase for GameMetrics ·
            React and Solidity for GameChain · Python for cricket analytics
          </p>
        </div>

        {skills.map(([category, items], idx) => (
          <div className="skill-cluster" key={category} data-kinetic-block>
            <div className="cluster-head">
              <h3>{category}</h3>
              <span className="mono">0{idx + 1} {"//"} Used or explored</span>
            </div>
            <div className="skill-nodes">
              {items.map((item) => {
                const active = hoveredSkill === item;
                const linked = Boolean(SKILL_CONNECTIONS[item]);
                return (
                  <button
                    key={item}
                    type="button"
                    className={`skill-node ${active ? "is-active" : ""} ${linked ? "is-linked" : ""}`}
                    onMouseEnter={() => onEnter(item)}
                    onMouseLeave={onLeave}
                    onFocus={() => onEnter(item)}
                    onBlur={onLeave}
                    data-cursor="INSPECT"
                  >
                    <span>{item}</span>
                    {linked && <i className="node-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
