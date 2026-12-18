// TRILANE — Sable's Gambit, handed in for the make.fun card-game bounty.
//
// The playable game lives in game/ as plain static files (open game/index.html in a
// desktop browser; no network, no build step). This program is only the courier:
// it mirrors game/ and screenshots/ into the output directory and asks the vendored
// kit library to summarise that tree as dossier.json for the judge.
//
// Run it locally with:  MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader the output directory is /output, which is the default below.

import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror one folder tree file by file, in sorted name order, so two runs over the
// same repository produce byte-identical output trees.
function mirrorTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let copied = 0;
  const entries = readdirSync(fromDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const source = join(fromDir, entry.name);
    const target = join(toDir, entry.name);
    if (entry.isDirectory()) {
      copied += mirrorTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    }
  }
  return copied;
}

if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  throw new Error('trilane: game/index.html is missing beside main.ts, nothing to hand in');
}
mkdirSync(outputDir, { recursive: true });
const gameFiles = mirrorTree(join(repoRoot, 'game'), join(outputDir, 'game'));
const shotDir = join(repoRoot, 'screenshots');
const shotFiles = existsSync(shotDir)
  ? mirrorTree(shotDir, join(outputDir, 'screenshots'))
  : 0;

// The caps the scorer enforces: at most four screenshots of 256 KiB each, a bounded
// game tree, and a dossier text budget. Passing them here means a local run refuses
// exactly what the grader would refuse.
const dossierBytes = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
console.log(`trilane: copied ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossierBytes.length} bytes`);
