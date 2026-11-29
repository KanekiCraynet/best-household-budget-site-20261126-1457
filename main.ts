// Hearth & Ledger — a household budget site for the make.fun best-household bounty.
//
// This file is the entrypoint, and it does two jobs for the same site:
//
//   1. Hand the site in. `node main.ts` copies the static site in app/ and the
//      screenshots/ beside this file into the output directory, then writes
//      dossier.json there with the vendored make.fun frontend library. The
//      dossier is the summary the judge reads, so it is built with the
//      library's own function and the scorer's caps, nothing hand-rolled.
//   2. Serve the site for a person. `node main.ts --serve` stages the same
//      output first, then serves app/ on http://localhost:8080 (another port
//      with --port <n>), so the dashboard, transactions, budgets and planner
//      pages can be opened in a browser with no build step.
//
// The site itself is plain static files: app/index.html plus its ES modules,
// CSS and data. Nothing it runs, styles or shows loads over the network.
//
// Run it the way the grader does:
//   node main.ts
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve it locally:
//   node main.ts --serve

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
} from './vendor/makefun-frontend.ts';
import type { DossierCaps } from './vendor/makefun-frontend.ts';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes of dossier.json; the others refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; more than 993 entries in app/
// or 16 MiB of app files, beside /output's own 1000-entry cap).
function dossierCaps(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  };
}

function entryDir(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

function outputDir(argv: string[]): string {
  const at = argv.indexOf('--out');
  if (at !== -1 && argv[at + 1] !== undefined) return resolve(argv[at + 1]);
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

function wantedPort(argv: string[]): number {
  const at = argv.indexOf('--port');
  const wanted = at === -1 ? Number.NaN : Number(argv[at + 1]);
  if (Number.isInteger(wanted) && wanted > 0 && wanted < 65536) return wanted;
  return 8080;
}

// Copy app/ and screenshots/ beside this file into the output directory.
function stageSite(root: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(join(root, 'app'), join(dest, 'app'), { recursive: true });
  const shots = join(root, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(dest, 'screenshots'), { recursive: true });
}

// A short, plain-English read of what the staged output holds, for the error
// report when the dossier library refuses it: the index page, how many files
// app/ holds and how big they are, and whether each screenshot is a real
// PNG or JPEG. This only runs on refusal, never on the happy path.
function describeStaged(dest: string): string[] {
  const notes: string[] = [];
  const appDir = join(dest, 'app');
  const index = join(appDir, 'index.html');
  if (!existsSync(index)) {
    notes.push('app/index.html is missing');
  } else {
    notes.push(`app/index.html is ${statSync(index).size} bytes`);
  }
  let files = 0;
  let total = 0;
  const visit = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const child = join(dir, entry.name);
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile()) {
        files += 1;
        total += statSync(child).size;
      }
    }
  };
  try {
    visit(appDir);
    notes.push(`app/ holds ${files} files, ${total} bytes in all`);
  } catch {
    notes.push('app/ cannot be walked');
  }
  const shotsDir = join(dest, 'screenshots');
  try {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    notes.push(`screenshots/ holds ${shots.length} image(s): ${shots.join(', ') || 'none'}`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) notes.push(`${name} is neither a PNG nor a JPEG`);
    }
  } catch {
    notes.push('screenshots/ cannot be read');
  }
  return notes;
}

function mediaType(path: string): string {
  switch (extname(path).toLowerCase()) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
      return 'text/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.ico':
      return 'image/x-icon';
    default:
      return 'application/octet-stream';
  }
}

// A tiny static server for app/ (development convenience, not a web server
// for the internet): it sends the MIME types a browser needs, refuses any
// path outside app/, and otherwise does nothing clever.
function serveSite(root: string, port: number): void {
  const server = createServer((request, response) => {
    let pathname = '/';
    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    } catch {
      response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('bad request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const target = resolve(join(root, normalize(pathname)));
    if (target !== root && !target.startsWith(root + sep)) {
      response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('forbidden');
      return;
    }
    let body: Buffer;
    try {
      if (!statSync(target).isFile()) throw new Error('not a file');
      body = readFileSync(target);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('not found');
      return;
    }
    response.writeHead(200, {
      'content-type': mediaType(target),
      'content-length': body.length,
      'cache-control': 'no-store',
    });
    response.end(body);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Hearth & Ledger is on http://localhost:${port}`);
  });
}

function main(): void {
  const argv = process.argv.slice(2);
  const root = entryDir();
  const out = outputDir(argv);
  const caps = dossierCaps();
  stageSite(root, out);
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    // buildDossier stops at its first refusal; print every problem the staged
    // output has, each with the path and the cap it is over, and exit 1. The
    // grader keeps a run's output from you, so a local run is where you read
    // this before you submit.
    console.error(`main.ts: no dossier.json written: ${error.message}`);
    for (const note of describeStaged(out)) console.error(`  ${note}`);
    process.exitCode = 1;
    return;
  }
  console.log(`Hearth & Ledger staged in ${out} (dossier.json written)`);
  if (argv.includes('--serve')) serveSite(join(root, 'app'), wantedPort(argv));
}

main();
