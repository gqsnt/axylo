import { expect, it } from 'vitest';
import * as axylo from '../../src/index';
import { defineFeatures } from '../../src/shell/index';

it('defineFeatures returns the list it was given, from the root and from the shell', () => {
  const features = [{ id: 'one', setup() {} }, { id: 'two', setup() {} }] as const;
  expect(defineFeatures(features)).toBe(features);
  expect(axylo.defineFeatures).toBe(defineFeatures);
});
