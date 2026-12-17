import { describe, expect, it } from 'vitest';
import { PLANTS, SPECIES_IDS } from '../plants';
import { PLANT_ART } from '../plants/art';
import { newPlant, frameFor } from '../sim/lifecycle';
import { loadPlants } from './assets';
import { parseSheet } from './sheet';

describe('plant art', () => {
  it.each(SPECIES_IDS)('%s: every stage, wilting and dead resolve to a frame of a valid sheet', (id) => {
    const art = PLANT_ART[id];
    const parsed = parseSheet(art.json, id);
    expect(parsed.ok).toBe(true);
    const frames = parsed.ok ? parsed.sheet.frames.length : 0;
    const species = PLANTS[id];
    for (const stage of species.stages) {
      const frame = art.stageFrames[stage.id];
      expect(frame, `${id} stage ${stage.id}`).toBeDefined();
      expect(frame).toBeLessThan(frames);
    }
    expect(art.wiltingFrame).toBeLessThan(frames);
    expect(art.deadFrame).toBeLessThan(frames);
    const plant = newPlant(species, 0);
    for (const s of species.stages) {
      plant.grown = s.from;
      expect(frameFor(species, art, plant)).toBe(art.stageFrames[s.id]);
    }
    expect(frameFor(species, art, { ...plant, dead: true })).toBe(art.deadFrame);
    expect(frameFor(species, art, { ...plant, stalled: species.grace })).toBe(art.wiltingFrame);
  });
});

describe('loadPlants', () => {
  it('a bad sheet leaves that species undefined and the others loaded', async () => {
    const calls: string[] = [];
    const plants = await loadPlants(PLANT_ART, async (role) => {
      calls.push(role);
      return role === 'tomato' ? undefined : [];
    });
    expect(calls.sort()).toEqual([...SPECIES_IDS].sort());
    expect(plants.tomato).toBeUndefined();
    expect(plants.wheat).toEqual([]);
  });
});
