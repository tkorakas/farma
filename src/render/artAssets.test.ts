import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { checkFrameSizes, checkPixels, parseGpl, type FrameRect } from './artConformance';

const ROOT = join(import.meta.dirname, '..', '..');
const SPRITES = join(ROOT, 'assets', 'sprites');
const PALETTE = join(ROOT, 'assets', 'palette', 'endesga-32.gpl');

/**
 * Sheets made before the art standard, skipped for palette and alpha checks only.
 * Each entry names the change that migrates the sheet and removes the entry.
 */
const EXEMPT: Record<string, string> = {
  farmer: 'refine-farmer-sprite',
};

const sheets = readdirSync(SPRITES)
  .filter((f) => f.endsWith('.png') && existsSync(join(SPRITES, f.replace(/\.png$/, '.json'))))
  .map((f) => f.replace(/\.png$/, ''))
  .sort();

function framesOf(name: string): FrameRect[] {
  const json = JSON.parse(readFileSync(join(SPRITES, `${name}.json`), 'utf8')) as {
    frames: { frame: FrameRect }[];
  };
  return json.frames.map((f) => f.frame);
}

describe('art conformance', () => {
  const palette = parseGpl(readFileSync(PALETTE, 'utf8'));

  it('loads the 32-colour master palette', () => {
    expect(palette.size).toBe(32);
  });

  it('finds the exported sheets', () => {
    expect(sheets.length).toBeGreaterThan(0);
  });

  it('lists only sheets that exist as exempt', () => {
    for (const name of Object.keys(EXEMPT)) expect(sheets).toContain(name);
  });

  it.each(sheets)('%s has tile-sized frames', (name) => {
    expect(checkFrameSizes(name, framesOf(name))).toEqual([]);
  });

  for (const name of sheets) {
    const migratedBy = EXEMPT[name];
    if (migratedBy) {
      // Reported as a skipped test so the exemption shows in every run's summary.
      it.skip(`${name} is EXEMPT from palette checks until ${migratedBy}`, () => {});
      continue;
    }
    it(`${name} uses only palette colours and no partial transparency`, () => {
      const png = PNG.sync.read(readFileSync(join(SPRITES, `${name}.png`)));
      expect(checkPixels(name, png, framesOf(name), palette)).toEqual([]);
    });
  }
});
