import { describe, expect, it } from 'vitest';
import farmerJson from '../../assets/sprites/farmer.json';
import { parseSheet } from './sheet';

const clone = () => JSON.parse(JSON.stringify(farmerJson));
const problems = (r: ReturnType<typeof parseSheet>) => (r.ok ? [] : r.problems.join('; '));

describe('parseSheet', () => {
  it('accepts the real farmer sheet', () => {
    const r = parseSheet(farmerJson, 'farmer');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.sheet.frames).toHaveLength(17);
      expect(r.sheet.tags.map((t) => t.name)).toEqual(['idle', 'walk', 'dig', 'plant']);
    }
  });

  it('rejects a missing tag, naming it', () => {
    const j = clone();
    j.meta.frameTags = j.meta.frameTags.filter((t: { name: string }) => t.name !== 'dig');
    expect(problems(parseSheet(j, 'farmer'))).toContain('"dig"');
  });

  it('rejects a tag outside the frames', () => {
    const j = clone();
    j.meta.frameTags[1].to = 99;
    expect(problems(parseSheet(j, 'farmer'))).toContain('"walk"');
  });

  it('rejects a reversed tag range', () => {
    const j = clone();
    j.meta.frameTags[1].from = 7;
    j.meta.frameTags[1].to = 2;
    expect(problems(parseSheet(j, 'farmer'))).toContain('reversed');
  });

  it('rejects frames of unequal size', () => {
    const j = clone();
    j.frames[3].frame.w = 16;
    expect(problems(parseSheet(j, 'farmer'))).toContain('same size');
  });

  it('rejects malformed JSON', () => {
    expect(problems(parseSheet('{ nope', 'farmer'))).toContain('malformed JSON');
  });
});
