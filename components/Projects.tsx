"use client";
import { useRef, useState } from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { projects } from "@/data/projects";
import { Exhibit, WorkTitle } from "./Exhibit";
export function Projects() {
  const [i, select] = useState(0),
    start = useRef(0),
    p = projects[i];
  const shift = (d: number) =>
    select((i + d + projects.length) % projects.length);
  return (
    <section className="section work" id="projects">
      <div className="work-top">
        <h2 className="eyebrow">Selected projects</h2>
        <div className="work-nav">
          <span className="mono">0{i + 1} / 04</span>
          <button aria-label="Previous project" onClick={() => shift(-1)}>
            <ArrowLeft />
          </button>
          <button aria-label="Next project" onClick={() => shift(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div
        className="slides"
        aria-live="polite"
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = start.current - e.changedTouches[0].clientX;
          if (Math.abs(d) > 65) shift(Math.sign(d));
        }}
      >
        <div className="spread" key={p.slug}>
          <div>
            <span className="mono">{p.type}</span>
            <h3>{p.title}</h3>
            <p>{p.intro}</p>
            <Link href={"/projects/" + p.slug} className="pill">
              View case study <ArrowUpRight size={18} />
            </Link>
          </div>
          <Link
            className="art"
            href={"/projects/" + p.slug}
            aria-label={"Explore " + p.title}
          >
            <Exhibit index={i} />
          </Link>
        </div>
      </div>
      <div className="project-tabs">
        {projects.map((project, j) => (
          <button
            key={project.slug}
            onClick={() => select(j)}
            aria-pressed={i === j}
          >
            <small>0{j + 1}</small>
            <WorkTitle project={project} />
          </button>
        ))}
      </div>
    </section>
  );
}
