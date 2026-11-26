// Token Radar 01 - Main Entry Point
// Node 22 standard library only, zero external dependencies.
//
// Valuation & Scoring Formula:
//   base       = tvl_usd * 0.25
//   growth     = clamp(change_7d, -60, 120) percent
//   growthMult = 1 + (growth / 100) * 0.5
//   maturity   = 0.6 + min(age_days, 1095) / 1095 * 0.4 (unknown age: 365 days)
//   implied    = max(1, round(base * growthMult * maturity))
//
// Stable Ranking & Tie-Break Rule:
//   Protocols are sorted and ranked by:
//     1. implied_value_usd (descending)
//     2. tvl_usd (descending)
//     3. slug (alphabetical ascending, code-unit order)

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

const TEXT_BYTE_LIMIT = 65_536;
const IMAGE_LIMITS = { max: 4, max_bytes: 524_288 };
const VALID_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function parseCliArg(key: string, defaultVal: string): string {
  const flag = `--${key}`;
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  return eq === undefined ? defaultVal : eq.slice(key.length + 3);
}

const inputSource = parseCliArg('input', '/input');
const snapshotPath = inputSource.endsWith('.json') ? inputSource : join(inputSource, 'snapshot.json');

if (!existsSync(snapshotPath)) {
  process.stderr.write(`token radar error: snapshot file not found at ${snapshotPath}\n`);
  process.exit(2);
}

let parsedSnapshot: any;
try {
  const rawSnapshotText = readFileSync(snapshotPath, 'utf8');
  parsedSnapshot = parseSnapshot(rawSnapshotText);
} catch (err) {
  process.stderr.write(`token radar error: failed to read or parse snapshot at ${snapshotPath}: ${String(err)}\n`);
  process.exit(1);
}

const outputDir = parseCliArg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const { board, radar } = buildRadar(parsedSnapshot);

const validationError = boardIssue(board, parsedSnapshot);
if (validationError !== null) {
  process.stderr.write(`token radar error: board failed validation: ${validationError}\n`);
  process.exit(1);
}

try {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
  writeFileSync(join(outputDir, 'data.js'), dataScript(radar));
} catch (err) {
  process.stderr.write(`token radar error: failed to write board outputs: ${String(err)}\n`);
  process.exit(1);
}

function mirrorDirectory(src: string, dest: string): string[] {
  if (!existsSync(src)) return [];
  mkdirSync(dest, { recursive: true });
  const copiedFiles: string[] = [];
  for (const filename of readdirSync(src)) {
    if (filename.startsWith('.')) continue;
    const sourceFilePath = join(src, filename);
    if (!statSync(sourceFilePath).isFile()) continue;
    copyFileSync(sourceFilePath, join(dest, filename));
    copiedFiles.push(filename);
  }
  return copiedFiles;
}

mirrorDirectory(join(rootDir, 'dashboard'), join(outputDir, 'dashboard'));
const screenshotFiles = mirrorDirectory(join(rootDir, 'screenshots'), join(outputDir, 'screenshots'));

if (screenshotFiles.length < 3) {
  process.stderr.write(`token radar error: at least 3 screenshots required (board, detail, filtered)\n`);
  process.exit(1);
}

for (const name of screenshotFiles) {
  if (!VALID_NAME.test(name)) {
    process.stderr.write(`token radar error: screenshot name '${name}' is invalid\n`);
    process.exit(1);
  }
}

try {
  writeFileSync(
    join(outputDir, 'dossier.json'),
    buildDossier(outputDir, {
      text_max_bytes: TEXT_BYTE_LIMIT,
      screenshots: IMAGE_LIMITS,
      dashboard: { max_files: 400, max_bytes: 4_194_304 },
    })
  );
} catch (err) {
  process.stderr.write(`token radar error: failed to build dossier: ${String(err)}\n`);
  process.exit(1);
}

process.stdout.write(
  `token radar: processed ${parsedSnapshot.protocols.length} protocols, ${parsedSnapshot.watchlist.length} watchlist, ${board.length} board rows (${radar.early_size} early, ${radar.live_size} live)\n` +
    `token radar: output successfully generated in ${outputDir}\n`
);
