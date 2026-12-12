"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Terminal, Layers } from "lucide-react";
import { projects } from "@/data/projects";
import { assetPath } from "@/lib/assets";
import { setActiveProject } from "@/lib/scene-state";
import { Exhibit, WorkTitle } from "./Exhibit";

const PROJECT_ACCENTS = ["#ff6332", "#7c9cff", "#5ce1b8", "#eab85d"] as const;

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

function ProjectEnvironmentPreview({ index, slug }: { index: number; slug: string }) {
  const [exitIdx, setExitIdx] = useState(0);
  const [inningIdx, setInningIdx] = useState(2);

  if (slug === "ctfproof") {
    const exit = CTF_EXIT_PREVIEW[exitIdx];
    return (
      <div className="env-card env-ctf">
        <div className="env-header mono">
          <span className="env-dot" />
          <span>OFFLINE RELEASE INSPECTOR // V1 CLI</span>
        </div>
        <div className="env-exhibit-bg">
          <Exhibit index={0} />
        </div>
        <div className="env-terminal">
          <code className="env-cmd">
            <Terminal size={14} /> ctfproof validate --policy release-policy.yml challenge
          </code>
          <div className="env-switches">
            {CTF_EXIT_PREVIEW.map((item, j) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={exitIdx === j}
                onClick={() => setExitIdx(j)}
                data-cursor="TEST EXIT"
              >
                Exit {item.code}
              </button>
            ))}
          </div>
          <div className="env-readout" aria-live="polite">
            <span className="mono env-badge">{exit.status}</span>
            <span>{exit.note}</span>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "gamemetrics") {
    return (
      <div className="env-card env-metrics">
        <div className="env-header mono">
          <span className="env-dot" />
          <span>FLUTTER TELEMETRY // LIBRARY SUMMARY</span>
        </div>
        <div className="env-exhibit-bg">
          <Exhibit index={1} />
        </div>
        <div className="env-shot">
          <Image
            unoptimized
            src={assetPath("/gamemetrics.jpg")}
            width={610}
            height={397}
            alt="GameMetrics Flutter home screen showing games, playtime, completions and progress"
          />
        </div>
      </div>
    );
  }

  if (slug === "gamechain") {
    return (
      <div className="env-card env-chain">
        <div className="env-header mono">
          <span className="env-dot" />
          <span>ERC-721 PROVENANCE // REGISTRY WORKSPACE</span>
        </div>
        <div className="env-exhibit-bg">
          <Exhibit index={2} />
        </div>
        <div className="env-shot">
          <Image
            unoptimized
            src={assetPath("/gamechain.jpg")}
            width={1200}
            height={552}
            alt="GameChain registry workspace with wallet connection, registration and token verification"
          />
        </div>
      </div>
    );
  }

  const inning = CRICKET_INNINGS[inningIdx];
  return (
    <div className="env-card env-cricket">
      <div className="env-header mono">
        <span className="env-dot" />
        <span>RANDOM FOREST (300 TREES) // IPL 2026 HELD-OUT</span>
      </div>
      <div className="env-exhibit-bg">
        <Exhibit index={index} />
      </div>
      <div className="env-cricket-panel">
        <div className="env-switches">
          {CRICKET_INNINGS.map((item, j) => (
            <button
              key={item.match}
              type="button"
              aria-pressed={inningIdx === j}
              onClick={() => setInningIdx(j)}
              data-cursor="SELECT MATCH"
            >
              {item.match}
            </button>
          ))}
        </div>
        <div className="cricket-bars" aria-live="polite">
          <div>
            <div className="bar-label mono">
              <span>Predicted</span>
              <span>{inning.predicted} runs</span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill is-accent"
                style={{ width: `${Math.min(100, (inning.predicted / 60) * 100)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="bar-label mono">
              <span>Actual observed</span>
              <span>{inning.actual} runs</span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill is-paper"
                style={{ width: `${Math.min(100, (inning.actual / 60) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProjectUniverse() {
  const [active, setActive] = useState(0);
  const touchStart = useRef(0);

  const selectProject = (nextIdx: number) => {
    const normalized = (nextIdx + projects.length) % projects.length;
    setActive(normalized);
    setActiveProject(normalized);
  };

  const p = projects[active];
  const accent = PROJECT_ACCENTS[active];

  return (
    <section
      className="section universe-projects"
      id="projects"
      style={{ ["--proj-accent" as string]: accent }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") selectProject(active + 1);
        else if (e.key === "ArrowLeft") selectProject(active - 1);
      }}
    >
      <div className="projects-header" data-kinetic-block>
        <div>
          <span className="eyebrow">04 / Project universe</span>
          <h2 className="display-md">
            Four environments<span className="slash">.</span>
          </h2>
        </div>

        <div className="work-nav">
          <span className="mono">
            0{active + 1} / 0{projects.length}
          </span>
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => selectProject(active - 1)}
            data-cursor="PREV"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => selectProject(active + 1)}
            data-cursor="NEXT"
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      {/* Interactive Portal Tabs */}
      <div className="portal-tabs" role="tablist" aria-label="Select project world">
        {projects.map((proj, j) => (
          <button
            key={proj.slug}
            type="button"
            role="tab"
            aria-selected={active === j}
            className={`portal-tab ${active === j ? "is-active" : ""}`}
            style={{ ["--tab-accent" as string]: PROJECT_ACCENTS[j] }}
            onClick={() => selectProject(j)}
            data-cursor={`ENTER 0${j + 1}`}
          >
            <span className="mono tab-idx">0{j + 1}</span>
            <span className="tab-title">
              <WorkTitle project={proj} />
            </span>
            <span className="mono tab-type">{proj.type}</span>
          </button>
        ))}
      </div>

      {/* Active Project Digital Stage */}
      <div
        className="project-stage"
        key={p.slug}
        aria-live="polite"
        onTouchStart={(e) => {
          touchStart.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const delta = touchStart.current - e.changedTouches[0].clientX;
          if (Math.abs(delta) > 60) selectProject(active + Math.sign(delta));
        }}
      >
        <div className="project-info">
          <div className="project-meta-line mono">
            <span>
              <Layers size={13} /> 0{active + 1} {"//"} {p.type}
            </span>
          </div>

          <h3 className="project-title">{p.title}</h3>
          <p className="project-intro">{p.intro}</p>

          <ol className="project-steps" aria-label="Pipeline steps">
            {p.steps.map((step, sIdx) => (
              <li key={step}>
                <span className="mono">0{sIdx + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="project-tech-list">
            {p.tech.map((t) => (
              <span key={t} className="tech-chip mono">
                {t}
              </span>
            ))}
          </div>

          <div className="project-actions">
            <Link
              href={`/projects/${p.slug}`}
              className="pill magnetic"
              data-cursor="CASE STUDY"
            >
              View case study <ArrowUpRight size={18} />
            </Link>
            {p.repo && (
              <a
                href={p.repo}
                target="_blank"
                rel="noreferrer"
                className="ghost-pill magnetic"
                data-cursor="GITHUB"
              >
                GitHub repository <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </div>

        <div className="project-visual">
          <ProjectEnvironmentPreview index={active} slug={p.slug} />
        </div>
      </div>
    </section>
  );
}
