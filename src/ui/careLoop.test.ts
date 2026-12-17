import { describe, expect, it } from 'vitest';
import { placeBed } from '../sim/beds';
import { addItems } from '../sim/inventory';
import { SimLoop } from '../sim/loop';
import { createGame, enqueue, type GameState } from '../sim/state';
import { findStorage } from '../sim/transfers';
import { careActions } from './careActions';

const TILE = { x: 20, y: 3 };

interface Run {
  state: GameState;
  harvests: number;
  sawDead: boolean;
  cleared: boolean;
  replanted: boolean;
}

/**
 * A scripted player: fetch seeds, dig, plant, then do whatever the tile's hint calls for. It stops
 * watering after the second harvest so the plant dies, then clears it and plants again. The run
 * pauses the moment the replant lands, so every frame rate stops on the same tick.
 */
function play(fps: number): Run {
  const state = createGame(7);
  addItems(findStorage(state)!.inventory!, 'tomatoSeeds', 10);
  const bed = placeBed(state.map, TILE.x, TILE.y, 1, 1)!;
  const run: Run = { state, harvests: 0, sawDead: false, cleared: false, replanted: false };
  let lastHarvestsLeft = 3;
  let begun = false;

  const loop = new SimLoop(state, () => {}, (s) => {
    if (!begun) {
      begun = true;
      enqueue(s, { type: 'orderFetch', fromSlot: 0 });
      enqueue(s, { type: 'orderDig', bedId: bed.id });
      return;
    }
    const plant = bed.crops?.[0] ?? null;
    if (plant) {
      if (plant.harvestsLeft < lastHarvestsLeft && plant.harvestsLeft > 0) run.harvests++;
      lastHarvestsLeft = plant.harvestsLeft;
      if (plant.dead) run.sawDead = true;
      if (run.cleared && plant.grown < 5 && !plant.dead) {
        run.replanted = true;
        s.clock.paused = true;
        return;
      }
      const action = careActions(s, TILE);
      const neglect = plant.harvestsLeft === 1 && action?.label === 'Water';
      if (action && !neglect) enqueue(s, action.command);
    } else if (bed.bed === 'dug' && s.jobs.length === 0) {
      if (run.sawDead) run.cleared = true;
      const slot = s.farmers[0]!.pack.slots.findIndex((st) => st?.item === 'tomatoSeeds');
      if (slot >= 0) enqueue(s, { type: 'orderPlant', bedId: bed.id, tile: 0, packSlot: slot });
    }
  });

  enqueue(state, { type: 'setSpeed', speed: 4 });
  for (let i = 0; i < 60 * 60 * 60 && !run.replanted; i++) loop.frame(1000 / fps);
  return run;
}

describe('the whole care loop', () => {
  const slow = play(30);

  it('plants, waters, harvests twice, lets the plant die, clears it and replants', () => {
    expect(slow.replanted).toBe(true);
    expect(slow.harvests).toBe(2);
    expect(slow.sawDead).toBe(true);
    const pack = slow.state.farmers[0]!.pack;
    expect(pack.slots.find((s) => s?.item === 'tomatoes')!.qty).toBe(6);
    expect(pack.slots.find((s) => s?.item === 'tomatoSeeds')!.qty).toBe(8); // 10 fetched, 2 planted
  });

  it('two runs with the same seed at different frame rates match', () => {
    const fast = play(144);
    expect(fast.state.tick).toBe(slow.state.tick);
    expect(JSON.stringify(fast.state)).toBe(JSON.stringify(slow.state));
  });
});
