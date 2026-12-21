#!/usr/bin/env node
// Build gate. Run by `npm run build:prod` and `npm run build:preprod` after the
// build. It fails when the output would break a deployment: a required setting
// is missing, an address that must never ship is present, or the output was
// built for the other target (wrong API or wrong base path).
//   node scripts/check-build.mjs prod | preprod [output folder]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnv } from 'vite';

const TARGETS = {
  prod: { mode: 'production', out: 'dist', base: '/geospatial/', api: 'https://dicra.nabard.org/api/v2/' },
  preprod: { mode: 'preprod', out: 'dist-preprod', base: '/', api: 'https://api.dicra-pre-prod.dev2prod.co/api/v2/' },
};
// Settings the app cannot run without. Keys live in .env.local, which is not committed.
const REQUIRED = ['VITE_REACT_API_URL', 'VITE_REACT_DATA_URL', 'VITE_REACT_INDIA_BOUNDARY_URL', 'VITE_REACT_JOSE_KEY', 'VITE_REACT_DOCS_URL', 'VITE_REACT_STAC_URL'];
// Addresses the output has to contain, whatever the target.
const MUST_CONTAIN = ['https://d3jnlkrsl22dlr.cloudfront.net/dicra-dev/parameters-v3/boundary/india_state_boundary.pmtiles'];

// Addresses of the retired Azure hosting. Nothing served from AWS may point there.
const FORBIDDEN = ['blob.core.windows.net', 'cloudapp.azure.com', 'azurewebsites.net'];

const name = process.argv[2];
const target = TARGETS[name];
if (!target) {
  console.error(`usage: node scripts/check-build.mjs ${Object.keys(TARGETS).join(' | ')}`);
  process.exit(2);
}
const out = process.argv[3] || target.out;
const problems = [];

// 1. settings: every required one is filled in (values are never printed)
const env = loadEnv(target.mode, process.cwd(), 'VITE_');
for (const key of REQUIRED) if (!env[key]) problems.push(`setting ${key} is missing for mode "${target.mode}"`);
for (const [key, value] of Object.entries(env))
  for (const host of FORBIDDEN) if (value.includes(host)) problems.push(`setting ${key} points at ${host}`);

// 2. output: right base path, right API, no forbidden address
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name)) : /\.(js|mjs|css|html|json)$/.test(e.name) ? [join(dir, e.name)] : []);
if (!existsSync(join(out, 'index.html'))) {
  problems.push(`${out}/index.html not found, build first`);
} else {
  const index = readFileSync(join(out, 'index.html'), 'utf8');
  const entry = (index.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/) || [])[1] || '';
  if (!entry.startsWith(`${target.base}assets/`))
    problems.push(`entry script is "${entry}", expected it under "${target.base}assets/" (built with the wrong base?)`);
  const text = walk(out).map((file) => [file, readFileSync(file, 'utf8')]);
  const all = text.map(([, body]) => body).join('\n');
  for (const [file, body] of text)
    for (const host of FORBIDDEN) if (body.includes(host)) problems.push(`${file} contains ${host}`);
  if (!all.includes(target.api)) problems.push(`the output does not call ${target.api}`);
  for (const [other, t] of Object.entries(TARGETS))
    if (other !== name && all.includes(t.api)) problems.push(`the output calls ${t.api}, which belongs to "${other}"`);
  for (const needed of MUST_CONTAIN) if (!all.includes(needed)) problems.push(`the output lacks ${needed}`);
}

if (problems.length) {
  console.error(`\nBUILD CHECK FAILED for "${name}" (${out}):`);
  for (const p of [...new Set(problems)]) console.error(`  - ${p}`);
  console.error('Do not publish this build.\n');
  process.exit(1);
}
console.log(`build check passed for "${name}": ${out} is safe to publish`);
