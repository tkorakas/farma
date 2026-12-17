import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLANTS, SPECIES_IDS } from '../plants';
import { newPlant, ripeAt, stageAt, type Plant } from './lifecycle';
import { lifecycleSystem, plantNeeds } from './lifecycleSystem';
import { placeBed } from './beds';
import { createGame, enqueue, type GameState } from './state';
import { step } from './step';
import { DAY_MINUTES, PLANT_TUNING } from './tuning';

/** A game with one 2×1 dug bed holding a wheat and a tomato plant, planted at tick 0. */
function garden(): { state: GameState; wheat: Plant; tomato: Plant } {
  const state = createGame();
  const bed = placeBed(state.map, 20, 3, 2, 1)!;
  bed.bed = 'dug';
  const wheat = newPlant(PLANTS.wheat, 0);
  const tomato = newPlant(PLANTS.tomato, 0);
  bed.crops = [wheat, tomato];
  return { state, wheat, tomato };
}

/** Runs the lifecycle for `minutes`, watering every `waterEvery` minutes (0 = never). */
function live(state: GameState, plant: Plant, minutes: number, waterEvery = 0): void {
  for (let i = 0; i < minutes; i++) {
    state.tick++;
    if (waterEvery > 0 && i % waterEvery === 0) plant.wateredAt = state.tick;
    lifecycleSystem(state);
  }
}

describe('species', () => {
  it('writes balance in days and derives minutes', () => {
    expect(ripeAt(PLANTS.wheat)).toBe(PLANT_TUNING.wheat.growDays * DAY_MINUTES);
    expect(ripeAt(PLANTS.tomato)).toBe(PLANT_TUNING.tomato.growDays * DAY_MINUTES);
    expect(PLANTS.tomato.waterEvery).toBeLessThan(PLANTS.wheat.waterEvery);
  });

  it('every species starts at zero and ends ripe', () => {
    for (const id of SPECIES_IDS) {
      const stages = PLANTS[id].stages;
      expect(stages[0]!.from).toBe(0);
      expect(stages.length).toBeGreaterThan(1);
      stages.forEach((s, i) => i > 0 && expect(s.from).toBeGreaterThan(stages[i - 1]!.from));
    }
  });

  it('stage follows growth at each threshold', () => {
    for (const id of SPECIES_IDS) {
      const sp = PLANTS[id];
      for (const [i, stage] of sp.stages.entries()) {
        expect(stageAt(sp, stage.from)).toBe(stage);
        if (stage.from > 0) expect(stageAt(sp, stage.from - 1)).toBe(sp.stages[i - 1]);
      }
      expect(stageAt(sp, 10 * ripeAt(sp))).toBe(sp.stages.at(-1));
    }
  });

  it('each species reaches ripe after its own growth time when kept watered', () => {
    for (const id of SPECIES_IDS) {
      const { state, wheat, tomato } = garden();
      let plant = id === 'wheat' ? wheat : tomato;
      if (id !== 'wheat' && id !== 'tomato') {
        plant = newPlant(PLANTS[id], 0);
        placeBed(state.map, 20, 6, 1, 1)!.crops = [plant];
      }
      const ripe = ripeAt(PLANTS[id]);
      live(state, plant, ripe - 1, 60);
      expect(stageAt(PLANTS[id], plant.grown).id).not.toBe('ripe');
      live(state, plant, 1, 60);
      expect(plant.grown).toBe(ripe);
      expect(stageAt(PLANTS[id], plant.grown).id).toBe('ripe');
      live(state, plant, 500, 60);
      expect(plant.grown).toBe(ripe); // ripe plants stop growing
    }
  });

  it('tomato gets thirsty before wheat', () => {
    const { state, wheat, tomato } = garden();
    live(state, tomato, PLANTS.tomato.waterEvery);
    expect(plantNeeds(tomato, state.tick)[0]?.overdue).toBe(true);
    expect(plantNeeds(wheat, state.tick)[0]?.overdue ?? false).toBe(false);
  });
});

describe('water need', () => {
  it('a plant just watered reports no need', () => {
    const { state, wheat } = garden();
    expect(plantNeeds(wheat, state.tick)).toEqual([]);
  });

  it('reports urgency rising, critical while wilting', () => {
    const { state, tomato } = garden();
    const sp = PLANTS.tomato;
    state.tick = Math.ceil(sp.waterEvery * 0.8);
    const soon = plantNeeds(tomato, state.tick)[0]!;
    expect(soon).toMatchObject({ kind: 'water', overdue: false, critical: false });
    live(state, tomato, sp.waterEvery - state.tick + 1);
    const late = plantNeeds(tomato, state.tick)[0]!;
    expect(late.overdue).toBe(true);
    expect(late.urgency).toBeGreaterThan(soon.urgency);
    live(state, tomato, Math.ceil(sp.grace * 0.5));
    expect(plantNeeds(tomato, state.tick)[0]!.critical).toBe(true);
  });

  it('100 watered minutes grow 100', () => {
    const { state, wheat } = garden();
    live(state, wheat, 100);
    expect(wheat.grown).toBe(100);
  });

  it('30 overdue minutes grow 0', () => {
    const { state, tomato } = garden();
    live(state, tomato, PLANTS.tomato.waterEvery - 1);
    const before = tomato.grown;
    live(state, tomato, 30);
    expect(tomato.grown).toBe(before);
    expect(tomato.stalled).toBe(30);
  });

  it('wilting recovers if watered in time and keeps growth', () => {
    const { state, tomato } = garden();
    const sp = PLANTS.tomato;
    live(state, tomato, sp.waterEvery + Math.ceil(sp.grace * 0.7));
    const grown = tomato.grown;
    expect(plantNeeds(tomato, state.tick)[0]!.critical).toBe(true);
    tomato.wateredAt = state.tick;
    live(state, tomato, 10);
    expect(tomato.dead).toBe(false);
    expect(tomato.stalled).toBe(0);
    expect(tomato.grown).toBe(grown + 10);
  });

  it('neglect for the whole grace period kills, and a dead plant never grows', () => {
    const { state, tomato } = garden();
    const sp = PLANTS.tomato;
    live(state, tomato, sp.waterEvery + sp.grace);
    expect(tomato.dead).toBe(true);
    const grown = tomato.grown;
    tomato.wateredAt = state.tick; // watering cannot revive it
    live(state, tomato, 500);
    expect(tomato.grown).toBe(grown);
    expect(plantNeeds(tomato, state.tick)).toEqual([]);
  });
});

describe('debug commands', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('debugWaterAll waters, debugGrowDay adds a day', () => {
    const { state, wheat, tomato } = garden();
    state.tick = 700;
    enqueue(state, { type: 'setSpeed', speed: 1 });
    enqueue(state, { type: 'debugWaterAll' });
    enqueue(state, { type: 'debugGrowDay' });
    step(state);
    expect(wheat.wateredAt).toBe(700);
    expect(wheat.grown).toBe(DAY_MINUTES + 1); // the day, plus this step's own minute
    expect(tomato.grown).toBe(DAY_MINUTES + 1);
  });

  it('neither command applies in a production build', () => {
    vi.stubEnv('DEV', false);
    const { state, wheat } = garden();
    state.tick = 700;
    enqueue(state, { type: 'setSpeed', speed: 1 });
    enqueue(state, { type: 'debugWaterAll' });
    enqueue(state, { type: 'debugGrowDay' });
    step(state);
    expect(wheat.wateredAt).toBe(0);
    expect(wheat.grown).toBe(1);
  });

  it('does nothing to dead plants', () => {
    const { state, wheat } = garden();
    wheat.dead = true;
    enqueue(state, { type: 'debugGrowDay' });
    enqueue(state, { type: 'debugWaterAll' });
    step(state);
    expect(wheat.grown).toBe(0);
    expect(wheat.wateredAt).toBe(0);
  });
});
