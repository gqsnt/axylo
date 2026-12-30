import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Tests of the packages as published. The global setup packs packages/*/dist as `npm pack` would and installs the
// tarballs into tests/packed/fixtures, so build first. Browser tests are selected as in the root config.
export default defineConfig(({ mode }) => {
  const browser = mode === 'browser' || !!process.env.AXYLO_BROWSER;
  return {
    root: path.resolve(import.meta.dirname, '../..'),
    test: {
      env: browser ? { AXYLO_BROWSER: '1' } : {},
      include: [`tests/packed/*.${browser ? 'browser.test' : 'test'}.ts`],
      exclude: browser ? [] : ['**/*.browser.test.ts'],
      globalSetup: ['tests/packed/setup.ts'],
      testTimeout: browser ? 60_000 : 30_000,
      hookTimeout: 120_000,
      fileParallelism: !browser,
    },
  };
});
