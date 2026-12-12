import type { projects } from "@/data/projects";
// Abstract prints generated from paths, with a distinct construction for each project.
export function Exhibit({ index }: { index: number }) {
  const ink = ["#ff693b", "#c0c8ff", "#a3ead8", "#e8cd86"][index];
  return (
    <svg
      viewBox="0 0 600 460"
      className="print"
      aria-hidden="true"
      fill="none"
      stroke={ink}
    >
      {Array.from({ length: 54 }, (_, i) => {
        const s = i / 54;
        if (index === 0)
          return (
            <rect
              key={i}
              x={140 + s * 142}
              y={70 + s * 142}
              width={320 - 284 * s}
              height={320 - 284 * s}
              transform={"rotate(" + (45 + s * s * 95) + " 300 230)"}
              strokeOpacity={0.3 + s * 0.7}
              rx={4}
            />
          );
        if (index === 1)
          return (
            <path
              key={i}
              d={
                "M65 " +
                (160 + s * 150) +
                "C210 " +
                (-320 + s * 800) +
                " 375 " +
                (750 - s * 820) +
                " 535 " +
                (150 + s * 160)
              }
              strokeOpacity={0.4 + 0.6 * s}
            />
          );
        if (index === 2)
          return (
            <ellipse
              key={i}
              cx={300}
              cy={230}
              rx={90 + 85 * s}
              ry={178 - 140 * s}
              transform={"rotate(" + s * 175 + " 300 230)"}
              strokeOpacity={0.6}
            />
          );
        return (
          <path
            key={i}
            d={
              "M300 405 Q" +
              (205 + 340 * s) +
              " " +
              (-110 + s * 160) +
              " " +
              (100 + 405 * s) +
              " " +
              (200 + 85 * Math.sin(s * 9))
            }
            strokeOpacity={0.65}
          />
        );
      })}
    </svg>
  );
}
export function WorkTitle({ project }: { project: (typeof projects)[number] }) {
  return (
    <>
      {project.slug === "cricket-analytics"
        ? "Cricket Analytics"
        : project.title}
    </>
  );
}
