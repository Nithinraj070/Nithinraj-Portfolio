import { Example } from "@/components/Example";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ArrowRight } from "lucide-react";
import { projects } from "@/data/projects";
import { Exhibit } from "@/components/Exhibit";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return { title: p?.title, description: p?.intro };
}
export default async function CaseStudy({ params }: Props) {
  const { slug } = await params,
    i = projects.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const p = projects[i],
    next = projects[(i + 1) % projects.length];
  return (
    <main className="study section">
      <Link className="back" href="/#projects">
        <ArrowLeft size={18} /> Selected projects
      </Link>
      <div className="spread">
        <div>
          <span className="eyebrow">
            0{i + 1} / {p.type}
          </span>
          <h1>{p.title}</h1>
          <p>{p.intro}</p>
          {p.repo && (
            <a className="pill" href={p.repo}>
              GitHub repository <ArrowUpRight size={18} />
            </a>
          )}
        </div>
        <div className="art">
          <Exhibit index={i} />
        </div>
      </div>
      <ol className="pipeline">
        {p.steps.map((s, j) => (
          <li key={s}>
            <small>0{j + 1}</small>
            {s}
          </li>
        ))}
      </ol>
      <Example slug={slug} />
      {[
        ["The problem", p.problem],
        ["Architecture", p.architecture],
        ["Engineering challenge", p.challenge],
        ["Implementation", p.detail],
        ["Technologies", p.tech.join("  ·  ")],
      ].map(([label, body]) => (
        <section className="row" key={label}>
          <h2>{label}</h2>
          <p>{body}</p>
        </section>
      ))}
      <Link className="next-case" href={"/projects/" + next.slug}>
        <span className="eyebrow">Next project</span>
        {next.title}
        <ArrowRight />
      </Link>
    </main>
  );
}
