import { describe, expect, it } from 'vitest';
import farmerJson from '../../assets/sprites/farmer.json';
import { directionalTags, FARMER_ACTIONS, parseSheet, REQUIRED_TAGS } from './sheet';

/** A synthetic sheet with every required farmer tag, two frames each, so tests do not depend on the art. */
function directionalSheet() {
  const names = directionalTags(FARMER_ACTIONS);
  return {
    frames: names.flatMap((_, i) =>
      [0, 1].map((k) => {
        const x = (i * 2 + k) * 32;
        return { frame: { x, y: 0, w: 32, h: 32 }, duration: 100 };
      }),
    ),
    meta: { frameTags: names.map((name, i) => ({ name, from: i * 2, to: i * 2 + 1, direction: 'forward' })) },
  };
}
const clone = () => directionalSheet();
const problems = (r: ReturnType<typeof parseSheet>) => (r.ok ? '' : r.problems.join('; '));

describe('parseSheet', () => {
  it('requires all twelve directional farmer tags', () => {
    expect(REQUIRED_TAGS.farmer).toHaveLength(12);
    expect(REQUIRED_TAGS.farmer).toContain('idle-down');
    expect(REQUIRED_TAGS.farmer).toContain('plant-side');
  });

  it('accepts a sheet with every directional tag', () => {
    const r = parseSheet(clone(), 'farmer');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.sheet.tags.map((t) => t.name)).toEqual(REQUIRED_TAGS.farmer);
  });

  it('accepts the real farmer sheet', () => {
    const r = parseSheet(farmerJson, 'farmer');
    expect(problems(r)).toBe('');
    if (r.ok) expect(r.sheet.tags.map((t) => t.name).sort()).toEqual([...REQUIRED_TAGS.farmer!].sort());
  });

  it('rejects the old undirected tags, naming the missing ones', () => {
    const j = clone();
    j.meta.frameTags = ['idle', 'walk', 'dig', 'plant'].map((name, i) => ({ name, from: i, to: i, direction: 'forward' }));
    expect(problems(parseSheet(j, 'farmer'))).toContain('"idle-down"');
  });

  it('rejects a missing tag, naming it', () => {
    const j = clone();
    j.meta.frameTags = j.meta.frameTags.filter((t: { name: string }) => t.name !== 'dig-up');
    expect(problems(parseSheet(j, 'farmer'))).toContain('"dig-up"');
  });

  it('rejects a tag outside the frames', () => {
    const j = clone();
    j.meta.frameTags[3]!.to = 99;
    expect(problems(parseSheet(j, 'farmer'))).toContain('"walk-down"');
  });

  it('rejects a reversed tag range', () => {
    const j = clone();
    j.meta.frameTags[3]!.from = 7;
    j.meta.frameTags[3]!.to = 2;
    expect(problems(parseSheet(j, 'farmer'))).toContain('reversed');
  });

  it('rejects frames of unequal size', () => {
    const j = clone();
    j.frames[3]!.frame.w = 16;
    expect(problems(parseSheet(j, 'farmer'))).toContain('same size');
  });

  it('rejects malformed JSON', () => {
    expect(problems(parseSheet('{ nope', 'farmer'))).toContain('malformed JSON');
  });
});
