// main.ts — the entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun
// library, the summary the judge reads. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, err: DossierError): string {
  const lines: string[] = [`dossier: ${err.message}`];
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const st = lstatSync(p);
      if (st.isDirectory()) { walk(p); continue; }
      const rel = p.slice(dir.length + 1);
      if (rel.startsWith(`${root}/`)) {
        const fd = openSync(p, 'r');
        const buf = Buffer.alloc(8);
        const n = readSync(fd, buf, 0, 8, 0);
        closeSync(fd);
        const magic = buf.subarray(0, n);
        const isPng = magic.length >= 8 && magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
        const isJpeg = magic.length >= 3 && magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
        if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg')) {
          if (!isPng && !isJpeg) lines.push(`dossier: ${rel} is not a whole PNG or JPEG`);
          if (st.size > caps.screenshots.max_bytes) lines.push(`dossier cap: ${rel} is ${st.size} bytes, over the ${caps.screenshots.max_bytes} byte screenshot cap`);
        }
        if (rel === `${root}/index.html` && st.size > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: ${rel} is ${st.size} bytes, over the ${INDEX_HTML_MAX_BYTES} byte index cap`);
        if (Buffer.byteLength(rel, 'utf8') > caps.game_path_max_bytes) lines.push(`dossier cap: ${rel} is over the ${caps.game_path_max_bytes} byte path cap`);
      }
    }
  };
  walk(dir);
  const gameDir = join(dir, root);
  if (existsSync(gameDir)) {
    let files = 0;
    let bytes = 0;
    const count = (d: string): void => {
      for (const name of readdirSync(d)) {
        const p = join(d, name);
        const st = lstatSync(p);
        files += 1;
        if (st.isDirectory()) { count(p); continue; }
        bytes += st.size;
      }
    };
    count(gameDir);
    if (files > caps.game_max_files) lines.push(`dossier cap: ${root}/ holds ${files} files, over the ${caps.game_max_files} file cap`);
    if (bytes > caps.game_max_bytes) lines.push(`dossier cap: ${root}/ holds ${bytes} bytes, over the ${caps.game_max_bytes} byte cap`);
  }
  void DOSSIER_MAX_BYTES;
  void DOSSIER_MAX_IMAGES;
  void GAME_PATH_MAX_BYTES;
  return lines.join('\n');
}
