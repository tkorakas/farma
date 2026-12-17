import { describe, expect, it } from 'vitest';
import { PLANTS, SPECIES_IDS } from '.';
import { KNOWLEDGE } from './knowledge';

describe('knowledge entries', () => {
  it('has an entry for exactly the species in the game', () => {
    expect(Object.keys(KNOWLEDGE).sort()).toEqual([...SPECIES_IDS].sort());
  });

  it.each(SPECIES_IDS)('%s has a complete entry', (id) => {
    const e = KNOWLEDGE[id];
    const texts = [e.botanicalName, e.family, e.description, e.growing.sun, e.growing.soil, e.growing.water, e.harvestAndStorage];
    for (const t of texts) expect(t.trim(), `${PLANTS[id].name} has an empty field`).not.toBe('');
    expect(e.pestsAndDiseases.length, `${id} lists no pests or diseases`).toBeGreaterThan(0);
    for (const p of e.pestsAndDiseases) {
      expect(p.name.trim()).not.toBe('');
      expect(p.note.trim()).not.toBe('');
    }
    expect(e.companions.good.length + e.companions.avoid.length, `${id} has no companion note`).toBeGreaterThan(0);
  });

  it.each(SPECIES_IDS)('%s lists at least one valid source', (id) => {
    const { sources } = KNOWLEDGE[id];
    expect(sources.length, `${id} has no sources`).toBeGreaterThan(0);
    for (const s of sources) {
      expect(s.name.trim()).not.toBe('');
      expect(new URL(s.url).protocol).toBe('https:');
    }
  });
});
