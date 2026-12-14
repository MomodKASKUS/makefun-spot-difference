// Twin Scenes — spot-the-difference entry for make.fun (Node 22, stdlib only).
//
// The game itself is the static site under game/: index.html plus three ES
// modules (src/main.js the game shell, src/scenes.js the three procedurally
// drawn scenes and their eight differences each, src/audio.js a tiny WebAudio
// synth). No libraries, no assets, no network requests — a desktop browser
// opens it offline and plays with mouse and keyboard.
//
// This program hands the entry in: it copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there
// with buildDossier from the vendored make.fun library, under the same caps
// the scorer applies, so a refusal here is a refusal there.
//
//   node serve.ts                                  play it locally
//   MAKEFUN_OUTPUT_DIR=out node main.ts            dry-run the hand-in
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The run is
// deterministic: the same repository writes the same bytes twice.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse
// an entry the scorer would refuse (over 4 screenshots or one over 256 KiB,
// over 993 entries in game/, over 48 MiB of game files, a path over 1000
// bytes). Passing them all makes this dry run fail exactly where grading
// would, while there is still time to fix it.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Pre-flight summary, printed before anything is copied: what is about to be
// handed in, so a missing screenshot or a stray oversized file is visible in
// this run's output rather than discovered by the grader. The caps above are
// still the authority — buildDossier refuses, this only reports.
function treeStats(dir: string): { files: number; bytes: number } {
  let files = 0, bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = treeStats(path);
      files += sub.files; bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1; bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

const gameStats = treeStats(join(here, 'game'));
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
console.log(
  `main.ts: game/ ${gameStats.files} files, ${(gameStats.bytes / 1024).toFixed(1)} KiB; ` +
  `screenshots/ ${shotNames.length} (${shotNames.join(', ') || 'none'})`,
);
for (const name of shotNames) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  if (bytes > caps.screenshots.max_bytes) {
    console.error(`main.ts: warning: screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
