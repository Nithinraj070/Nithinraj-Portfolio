"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Shield } from "lucide-react";
import { result } from "@/data/profile";

export function AchievementsSection() {
  const [activeArea, setActiveArea] = useState(0);

  return (
    <section id="achievements" className="section achievements-stage">
      <div className="achievements-header" data-kinetic-block>
        <span className="eyebrow">06 / Cybersecurity &amp; competition</span>
      </div>

      <div className="ctf-monument" data-kinetic-block>
        <div className="ctf-details">
          <div className="ctf-team mono">
            <Shield size={14} /> Team {result.team}
          </div>
          <h2 className="ctf-event">{result.event}</h2>

          <div className="ctf-metrics">
            <div className="ctf-stat">
              <span className="stat-val">{result.points}</span>
              <span className="mono stat-lbl">Total points</span>
            </div>
            <div className="ctf-stat">
              <span className="stat-val">{result.solved}</span>
              <span className="mono stat-lbl">Challenges solved</span>
            </div>
          </div>

          <div className="ctf-areas" role="group" aria-label="CTF competition domains">
            {result.areas.map((area, i) => (
              <button
                key={area}
                type="button"
                className={`area-pill mono ${activeArea === i ? "is-active" : ""}`}
                onClick={() => setActiveArea(i)}
                data-cursor="FOCUS"
              >
                0{i + 1} · {area}
              </button>
            ))}
          </div>
        </div>

        <div className="ctf-rank-orb">
          <svg
            viewBox="0 0 280 280"
            className="ctf-radar"
            data-ctf-ring
            aria-hidden="true"
          >
            <circle cx="140" cy="140" r="126" stroke="currentColor" strokeDasharray="4 8" />
            <circle cx="140" cy="140" r="98" stroke="currentColor" strokeOpacity="0.35" />
            <path d="M140 8 V32 M140 248 V272 M8 140 H32 M248 140 H272" stroke="var(--accent)" strokeWidth="2" />
          </svg>
          <div className="ctf-rank-inner">
            <span className="mono">Team rank</span>
            <strong>#{result.rank}</strong>
            <span className="mono">of {result.teams} teams</span>
          </div>
        </div>
      </div>

      <div className="credentials-portal" data-kinetic-block>
        <div>
          <span className="eyebrow">Curated archive</span>
          <h3>Certificates &amp; credentials</h3>
          <p>
            A static archive of course certificates and competition credentials
            maintained alongside this portfolio.
          </p>
        </div>
        <Link href="/certificates/" className="pill magnetic" data-cursor="OPEN GALLERY">
          Certificate gallery <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  );
}
