const fs = require("node:fs");
const path = require("node:path");
const { rolldown } = require("rolldown");

async function build() {
  const root = path.resolve(__dirname, "..");
  const out = path.join(root, "out");
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(root, "site"), out, { recursive: true });

  // Preserve bookmarks from the previous Next.js static export.
  const bookmarks = {
    "projects/ctfproof": "../../?project=ctfproof#work",
    "projects/gamemetrics": "../../?project=gamemetrics#work",
    "projects/gamechain": "../../?project=gamechain#work",
    "projects/cricket-analytics": "../../#work",
    certificates: "../#achievements",
  };
  for (const [route, target] of Object.entries(bookmarks)) {
    const dest = path.join(out, route);
    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(
      path.join(dest, "index.html"),
      `<!doctype html><html lang="en"><meta charset="utf-8"><title>Nithinraj P. — Sky Ocean</title><meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">Continue to the portfolio</a></html>`,
    );
  }
  const bundle = await rolldown({
    input: path.join(__dirname, "traveller.js"),
    onwarn(warning, warn) {
      if (warning.code === "UNRESOLVED_IMPORT") throw Error(warning.message);
      warn(warning);
    },
  });
  try {
    await bundle.write({
      file: path.join(out, "cinema.js"),
      format: "iife",
      minify: true,
    });
  } finally {
    await bundle.close();
  }

  const three = path.resolve(path.dirname(require.resolve("three")), "..");
  fs.copyFileSync(
    path.join(three, "LICENSE"),
    path.join(out, "THREE-LICENSE.txt"),
  );
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
