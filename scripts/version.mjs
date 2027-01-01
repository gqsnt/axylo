// Sets the version the nine packages share, and the ranges they and the examples accept them with.
//
//   node scripts/version.mjs 1.1.0 && npm install
import fs from 'node:fs';
import path from 'node:path';
import { PACKAGES } from './pack.mjs';

const root = path.resolve(import.meta.dirname, '..');
const version = process.argv[2] ?? '';
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  console.error('Usage: node scripts/version.mjs <version>, such as 1.1.0');
  process.exit(1);
}

function edit(relative, change) {
  const file = path.join(root, relative, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  change(manifest);
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

function accept(manifest) {
  for (const field of ['dependencies', 'peerDependencies']) {
    for (const name of Object.keys(manifest[field] ?? {})) if (name in PACKAGES) manifest[field][name] = `^${version}`;
  }
}

for (const directory of Object.values(PACKAGES)) {
  edit(directory, manifest => {
    manifest.version = version;
    accept(manifest);
  });
}
for (const example of fs.readdirSync(path.join(root, 'examples'))) {
  // The script-tag example is a page without a manifest.
  if (fs.existsSync(path.join(root, 'examples', example, 'package.json'))) edit(`examples/${example}`, accept);
}
// The packed tests install the tarballs by file name.
for (const fixture of fs.readdirSync(path.join(root, 'tests/packed/fixtures'))) {
  edit(`tests/packed/fixtures/${fixture}`, manifest => {
    for (const [name, spec] of Object.entries(manifest.dependencies)) manifest.dependencies[name] = spec.replace(/-\d+\.\d+\.\d+[^/]*\.tgz$/, `-${version}.tgz`);
  });
}
console.log(`${Object.keys(PACKAGES).length} packages are at ${version}`);
