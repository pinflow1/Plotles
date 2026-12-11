// Runs `next build` with two safeguards against a Google Fonts hiccup that fails
// builds at random in apps with many next/font/google fonts on Next 14.2.
//
// 1. Google's font CSS sometimes links a font file without a ".woff2" ending
//    (https://fonts.gstatic.com/l/font?kit=...). Next 14.2's font loader reads
//    the file type from that ending, finds none, and the build stops with
//    "TypeError: Cannot read properties of null (reading '1')".
//    Newer Next versions handle it (vercel/next.js#99114); 14.2 does not. The
//    file is a normal woff2, so this teaches the loader to assume woff2 when
//    there is no ending. If Next is upgraded and the line it looks for is gone,
//    the patch finds nothing to change and does nothing.
// 2. If the build still fails (a font download timing out, say), it runs again,
//    up to three tries in all. A real mistake in the code fails all three, and
//    the last failure is what Vercel shows.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const TRIES = 3;

function patchFontLoader() {
  try {
    const nextDir = path.dirname(require.resolve("next/package.json"));
    const file = path.join(nextDir, "dist/compiled/@next/font/dist/google/loader.js");
    const source = fs.readFileSync(file, "utf8");
    const original = ".exec(googleFontFileUrl)[1]";
    const patched = '.exec(googleFontFileUrl)?.[1] ?? "woff2"';
    if (source.includes(patched)) {
      console.log("[build] next/font patch: already in place");
      return;
    }
    const places = source.split(original).length - 1;
    if (places !== 1) {
      console.log(`[build] next/font patch: not needed or not recognised (${places} matching places); leaving Next as it is`);
      return;
    }
    fs.writeFileSync(file, source.replace(original, () => patched));
    console.log("[build] next/font patch: applied");
  } catch (error) {
    console.log(`[build] next/font patch: skipped (${error && error.message ? error.message : error})`);
  }
}

patchFontLoader();

let command = process.execPath;
let args;
try {
  args = [require.resolve("next/dist/bin/next"), "build"];
} catch {
  command = "npx";
  args = ["next", "build"];
}

for (let attempt = 1; attempt <= TRIES; attempt++) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status === 0) process.exit(0);
  if (attempt === TRIES) process.exit(result.status ?? 1);
  console.log(`\n[build] next build failed (try ${attempt} of ${TRIES}); trying again\n`);
}
