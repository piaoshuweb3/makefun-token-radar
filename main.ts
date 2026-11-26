// Token Radar 01 - Main Entry Point (Custom Author Implementation)
// Node 22 standard library only, zero external dependencies.
// Reads the snapshot, scores pre-token protocols by implied token value per rules,
// builds the ranked board, writes board.json and data.js, copies dashboard assets and screenshots,
// and packages the final dossier using vendor/makefun-board.ts.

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

const outputDir = parseCliArg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const rawSnapshotText = readFileSync(snapshotPath, 'utf8');
const parsedSnapshot = parseSnapshot(rawSnapshotText);
const { board, radar } = buildRadar(parsedSnapshot);

const validationError = boardIssue(board, parsedSnapshot);
if (validationError !== null) {
  process.stderr.write(`token radar error: board failed validation: ${validationError}\n`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outputDir, 'data.js'), dataScript(radar));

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

writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: TEXT_BYTE_LIMIT,
    screenshots: IMAGE_LIMITS,
    dashboard: { max_files: 400, max_bytes: 4_194_304 },
  })
);

process.stdout.write(
  `token radar: processed ${parsedSnapshot.protocols.length} protocols, ${parsedSnapshot.watchlist.length} watchlist, ${board.length} board rows (${radar.early_size} early, ${radar.live_size} live)\n` +
    `token radar: output successfully generated in ${outputDir}\n`
);
