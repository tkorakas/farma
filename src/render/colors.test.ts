import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPECIES_IDS } from '../plants';
import * as colors from './colors';

const GPL = join(import.meta.dirname, '..', '..', 'assets', 'palette', 'endesga-32.gpl');

const palette = new Set(
  [...readFileSync(GPL, 'utf8').matchAll(/#([0-9a-f]{6})\b/gi)].map((m) => parseInt(m[1]!, 16)),
);

/** Every number in a (possibly nested) object or record, with its path. */
function numbers(value: unknown, path: string): [string, number][] {
  if (typeof value === 'number') return [[path, value]];
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([k, v]) => numbers(v, `${path}.${k}`));
  }
  return [];
}

describe('crop colours', () => {
  it('every species has its own colour', () => {
    const values = SPECIES_IDS.map((id) => colors.CROP_COLORS[id]);
    expect(new Set(values).size).toBe(SPECIES_IDS.length);
  });
});

describe('render colours', () => {
  it('loads the master palette', () => expect(palette.size).toBe(32));

  const entries = Object.entries(colors)
    .filter(([name]) => name !== 'GRID_ALPHA')
    .flatMap(([name, v]) => numbers(v, name));

  it.each(entries)('%s is a palette colour', (_path, value) => {
    expect(palette.has(value)).toBe(true);
  });
});
