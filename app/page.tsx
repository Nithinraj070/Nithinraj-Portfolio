import Link from "next/link";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Globe2,
  Plus,
} from "lucide-react";
import { profile, skills, principles, result } from "@/data/profile";
import { World } from "@/components/scene/World";
import { Ambience, LocalTime, Story } from "@/components/Story";
import { Projects } from "@/components/Projects";
function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-copy">
        <div className="eyebrow">
          Portfolio <span className="slash">/</span> 2026
        </div>
        <h1 aria-label="Nithinraj">
          {Array.from("NITHINRAJ").map((c, i) => (
            <span key={i} aria-hidden>
              {c}
            </span>
          ))}
          <span aria-hidden className="period" />
        </h1>
        <p>
          Software Engineering<span> / </span>Cybersecurity
          <br />& Creative Technology
        </p>
        <a href="#projects" className="pill magnetic">
          Explore projects <ArrowDownRight size={19} />
        </a>
      </div>
      <div className="hero-base">
        <a className="scroll mono" href="#about">
          <span>
            <ArrowDown size={16} />
          </span>
          Scroll to explore
        </a>
        <Ambience />
      </div>
    </section>
  );
}
function About() {
  return (
    <section id="about" className="about section">
      <div className="bio reveal">
        <h2 className="eyebrow">About me</h2>
        <p className="lead">
          I’m Nithinraj P., a Computer Science Engineering student at VIT
          Chennai.
        </p>
        <p>
          I build applications and developer tools, compete in CTFs and explore
          how systems work beneath the surface. I’m drawn to problems that bring
          software engineering and cybersecurity together.
        </p>
        <p>
          My goal is to build reliable software that solves a real problem, and
          to understand the decisions behind every layer of it.
        </p>
        <div className="education">
          {profile.education.map((s) => (
            <div key={s}>{s}</div>
          ))}
        </div>
      </div>
    </section>
  );
}
function Approach() {
  return (
    <section className="section thinking">
      <div className="reveal">
        <span className="eyebrow">Engineering philosophy</span>
        <h2 className="display">
          How I work<span>.</span>
        </h2>
      </div>
      <div>
        {principles.map(([title, body], i) => (
          <details
            key={title}
            className="reveal"
            name="approach"
            open={i === 0}
          >
            <summary>
              <small>0{i + 1}</small>
              {title}
              <Plus />
            </summary>
            <p>{body}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
function Skills() {
  return (
    <section className="section skills" id="skills">
      <div className="reveal">
        <div className="eyebrow">Technical arsenal</div>
        <h2 className="display">
          Tools I use<span>.</span>
        </h2>
        <p className="lead">
          I’m building independent programming skills. I use AI assistance
          during implementation and learn by testing the results.
        </p>
      </div>
      <div className="row reveal">
        <h3>Project experience</h3>
        <p>
          Go for CTFProof · Flutter, Dart and Firebase for GameMetrics · React
          and Solidity for GameChain · Python for cricket analytics
        </p>
      </div>
      {skills.map(([category, items]) => (
        <div className="row reveal" key={category}>
          <h3>
            {category}
            <small>Used or explored</small>
          </h3>
          <p>{items.join("  /  ")}</p>
        </div>
      ))}
    </section>
  );
}
function Results() {
  return (
    <section id="achievements" className="section results">
      <div className="eyebrow">Cybersecurity / Competition</div>
      <div className="ranking reveal">
        <div>
          <h2>{result.event}</h2>
          <p>Team {result.team}</p>
          <div className="score">
            <span>{result.points} points</span>
            <span>{result.solved} challenges solved</span>
          </div>
          <p>{result.areas.join(" · ")}</p>
        </div>
        <div className="rank">
          <span className="mono">Team rank</span>
          <strong>{result.rank}</strong>
          <span className="mono">of {result.teams} teams</span>
        </div>
      </div>
      <Link href="/certificates" className="cert-link">
        Certificate gallery <ArrowUpRight />
      </Link>
    </section>
  );
}
function Contact() {
  return (
    <footer className="section contact" id="contact">
      <div className="eyebrow">Contact</div>
      <h2 className="display reveal">
        Let’s talk<span>.</span>
      </h2>
      <a className="email" href={"mailto:" + profile.email}>
        {profile.email}
        <ArrowUpRight />
      </a>
      <div className="end">
        <div>
          <Globe2 size={18} /> Chennai, Tamil Nadu, India <LocalTime />
        </div>
        <a href={profile.github}>
          GitHub <ArrowUpRight />
        </a>
        <a href={profile.linkedin}>
          LinkedIn <ArrowUpRight />
        </a>
        <a href="#home" aria-label="Back to top">
          <ArrowUp />
        </a>
      </div>
    </footer>
  );
}
export default function Home() {
  return (
    <>
      <Story />
      <main>
        <div className="intro">
          <World />
          <Hero />
          <About />
        </div>
        <Approach />
        <Projects />
        <Skills />
        <Results />
        <section className="section static-certificates" aria-labelledby="certificates-heading">
          <p className="eyebrow">A growing collection</p>
          <div className="static-certificates-row">
            <h2 id="certificates-heading">Certificates &amp; credentials</h2>
            <Link href="/certificates/" className="pill">View collection <ArrowUpRight size={18} /></Link>
          </div>
          <p>Add new certificates to <code>data/certificates.ts</code> and place their files in <code>public/certificates/</code>. I can help update it when you receive one.</p>
        </section>
      </main>
      <Contact />
    </>
  );
}
