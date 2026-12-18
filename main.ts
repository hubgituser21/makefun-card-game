// Hands in Layang Duel (Node 22, standard library only).
// The game is game/: plain HTML, CSS and ES modules a desktop browser opens offline, with every
// card painting and sound made by code at run time. This program copies game/ and screenshots/
// into the output directory and writes dossier.json with the kit's buildDossier, unchanged.
//
//   node serve.ts                                 play it at http://localhost:8080
//   MAKEFUN_OUTPUT_DIR=out node main.ts           hand in to out/ instead of /output
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits: 4 screenshots of at most 256 KiB, a game/ of at most 993 entries
// and 48 MiB, paths up to 1000 bytes, and a 160 KiB source text for the judge.
const caps: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): void {
  const from = join(root, name);
  const to = join(out, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

/** A short list of what is over a cap, printed when buildDossier refuses the entry. */
function explain(): string[] {
  const notes: string[] = [];
  const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort() : [];
  if (shots.length < 3 || shots.length > 4) notes.push(`screenshots/ holds ${shots.length} images (3 or 4 wanted)`);
  for (const name of shots) {
    const bytes = lstatSync(join(out, 'screenshots', name)).size;
    if (bytes > 256 * 1024) notes.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  }
  let entries = 0;
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      entries++;
      if (e.isDirectory()) walk(join(dir, e.name));
    }
  };
  if (existsSync(join(out, 'game'))) walk(join(out, 'game'));
  if (entries > 993) notes.push(`game/ has ${entries} entries (max 993)`);
  if (!existsSync(join(out, 'game', 'index.html'))) notes.push('game/index.html is missing');
  return notes;
}

mkdirSync(out, { recursive: true });
copyInto('game');
copyInto('screenshots');

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const note of explain()) console.error(`  ${note}`);
  process.exitCode = 1;
}
