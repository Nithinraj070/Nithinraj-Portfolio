"use client";
import Image from "next/image";
import { useState } from "react";
import { assetPath } from "@/lib/assets";
const exitCodes = [
  [
    "0",
    "Coverage complete. No blocker found. Warnings may remain. Check release eligibility separately.",
  ],
  [
    "1",
    "Coverage complete. A blocker needs review before the handout goes to players.",
  ],
  [
    "2",
    "The command failed or coverage is incomplete. A partial inspection can’t clear the package.",
  ],
] as const;
// A. Badoni, IPL 2026 held-out innings. Values from the academic project’s predictions export.
const innings = [
  ["01 Apr · Delhi Capitals", 18.67, 0],
  ["05 Apr · Sunrisers Hyderabad", 24.21, 12],
  ["09 Apr · Kolkata Knight Riders", 26.61, 54],
  ["12 Apr · Gujarat Titans", 23.59, 9],
] as const;
export function Example({ slug }: { slug: string }) {
  const [choice, choose] = useState(0);
  const [, estimate, runs] = innings[choice];
  if (slug === "ctfproof")
    return (
      <section className="example">
        <h2 className="eyebrow">V1 CLI / Reading the result</h2>
        <code>ctfproof validate --policy release-policy.yml challenge</code>
        <div className="choices">
          {exitCodes.map(([code], i) => (
            <button
              key={code}
              onClick={() => choose(i)}
              aria-pressed={choice === i}
            >
              Exit {code}
            </button>
          ))}
        </div>
        <p aria-live="polite">{exitCodes[choice][1]}</p>
      </section>
    );
  if (slug === "cricket-analytics")
    return (
      <section className="example">
        <h2 className="eyebrow">IPL 2026 / A. Badoni</h2>
        <p>Four innings from the test set</p>
        <label>
          Match{" "}
          <select value={choice} onChange={(e) => choose(+e.target.value)}>
            {innings.map(([label], i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div aria-live="polite">
          {[estimate, runs].map((v, i) => (
            <p key={i}>
              {i ? "Actual" : "Predicted"} · {v} runs
              <span
                className="measure"
                style={{ width: (100 * v) / 60 + "%" }}
              />
            </p>
          ))}
        </div>
      </section>
    );
  const game = slug === "gamemetrics";
  return (
    <figure className="example">
      <figcaption className="eyebrow">
        {game
          ? "GameMetrics / Library summary"
          : "GameChain / Registry interface"}
      </figcaption>
      <a href={assetPath("/" + slug + ".jpg")} target="_blank" rel="noreferrer">
        <Image
          unoptimized
          width={game ? 610 : 1200}
          height={game ? 397 : 552}
          src={assetPath("/" + slug + ".jpg")}
          alt={
            game
              ? "GameMetrics statistics panel with games, playtime, completions and average progress"
              : "GameChain workspace with wallet connection, asset registration and token verification controls"
          }
        />
      </a>
      <p>
        {game
          ? "A detail from the Flutter app’s home screen."
          : "The frontend shown with Sepolia selected. The development workflow also runs on a local Hardhat network."}
      </p>
    </figure>
  );
}
