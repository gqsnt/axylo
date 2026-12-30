/**
 * The licence of every published package, checked on the packed files and on the sources they are built from: MIT
 * throughout, nothing bundled from node_modules, and no copied code that carries a licence of its own.
 */
import { describe, expect, it } from 'vitest';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { NAMES, manifest, packedJson, repo, unpacked } from './paths';

/** Markers of a licence or copyright header copied in from elsewhere. */
const HEADER = /@license\b|@preserve\b|SPDX-License-Identifier|Copyright\s+(\(c\)|©|\d{4})|Licensed under|Permission is hereby granted|THE SOFTWARE IS PROVIDED/i;

describe.each(NAMES)('%s', name => {
  const { directory, files } = manifest().packages[name];
  const source = path.join(repo, directory, 'src');

  it('is MIT: the license field and the shipped LICENSE file', () => {
    expect(packedJson(name).license).toBe('MIT');
    const text = fs.readFileSync(unpacked(name, 'LICENSE'), 'utf8').replace(/\s+/g, ' ');
    expect(text.startsWith('MIT License')).toBe(true);
    expect(text).toContain('Permission is hereby granted, free of charge, to any person obtaining a copy');
    expect(text).toContain('THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND');
  });

  it('is built from its own source only', async () => {
    const entries = fs.readdirSync(source).filter(file => /^(index|client)\.ts$/.test(file));
    const { metafile } = await build({
      entryPoints: entries.map(file => path.join(source, file)), outdir: 'dist', bundle: true, write: false, metafile: true,
      format: 'esm', target: 'es2022', define: { __DEV__: 'false' }, packages: 'external', tsconfigRaw: {}, logLevel: 'silent', absWorkingDir: repo,
    });
    const inputs = Object.keys(metafile.inputs).map(file => path.resolve(repo, file));
    expect(inputs.length).toBeGreaterThan(0);
    expect(inputs.filter(file => !file.startsWith(source + path.sep))).toEqual([]);
  });

  it('carries no third-party licence or copyright header, in its source or in what ships', () => {
    const sources = fs.readdirSync(source, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts')).map(f => path.join(source, f));
    const shipped = files.filter(f => !/^(LICENSE|README\.md|package\.json)$/.test(f)).map(f => unpacked(name, f));
    expect([...sources, ...shipped].filter(file => HEADER.test(fs.readFileSync(file, 'utf8')))).toEqual([]);
  });
});
