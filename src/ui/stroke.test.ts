import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { placeBed } from '../sim/beds';
import { newPlant } from '../sim/lifecycle';
import { createGame, enqueue } from '../sim/state';
import { step } from '../sim/step';
import { lineTiles, newCareStroke, newStroke, refusalNotice, strokeStep } from './stroke';

function setup(w = 5, qty = 20, dug = true) {
  const state = createGame();
  const bed = placeBed(state.map, 20, 3, w, 1)!;
  if (dug) bed.bed = 'dug';
  state.farmers[0]!.pack.slots[0] = { item: 'wheatSeeds', qty };
  return { state, bed };
}

describe('lineTiles', () => {
  it('visits every tile on a long jump and a diagonal', () => {
    expect(lineTiles({ x: 0, y: 0 }, { x: 5, y: 0 })).toHaveLength(6);
    expect(lineTiles({ x: 0, y: 0 }, { x: 3, y: 3 })).toEqual([
      { x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 },
    ]);
    expect(lineTiles({ x: 4, y: 2 }, { x: 1, y: 0 }).at(-1)).toEqual({ x: 1, y: 0 });
    expect(lineTiles({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([{ x: 2, y: 2 }]);
  });

  it('never skips a step between neighbours', () => {
    const t = lineTiles({ x: 0, y: 0 }, { x: 7, y: 3 });
    for (let i = 1; i < t.length; i++) {
      expect(Math.abs(t[i]!.x - t[i - 1]!.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(t[i]!.y - t[i - 1]!.y)).toBeLessThanOrEqual(1);
    }
  });
});

describe('strokeStep', () => {
  it('orders a plantable tile once and ignores a revisit', () => {
    const { state } = setup();
    const stroke = newStroke(state, 0);
    expect(strokeStep(state, stroke, { x: 20, y: 3 })).toMatchObject({ type: 'orderPlant', tile: 0, packSlot: 0 });
    expect(strokeStep(state, stroke, { x: 20, y: 3 })).toBeNull();
    expect(stroke.used).toBe(1);
    expect(stroke.firstRefusal).toBeNull();
  });

  it('ignores tiles that are not on a bed', () => {
    const { state } = setup();
    const stroke = newStroke(state, 0);
    expect(strokeStep(state, stroke, { x: 1, y: 1 })).toBeNull();
    expect(stroke.firstRefusal).toBeNull();
  });

  it('runs out after 3 of 5 tiles', () => {
    const { state } = setup(5, 3);
    const stroke = newStroke(state, 0);
    const orders = lineTiles({ x: 20, y: 3 }, { x: 24, y: 3 }).map((t) => strokeStep(state, stroke, t));
    expect(orders.filter(Boolean)).toHaveLength(3);
    expect(stroke.firstRefusal).toMatchObject({ reason: 'noSeeds', tile: { x: 23, y: 3 } });
    expect(refusalNotice(state, stroke)!.text).toBe('No more wheat seeds');
  });

  it('keeps the first refusal', () => {
    const { state, bed } = setup(3, 20);
    bed.crops![0] = newPlant(PLANTS.wheat, 0);
    bed.crops![1] = newPlant(PLANTS.wheat, 0);
    const stroke = newStroke(state, 0);
    for (const t of lineTiles({ x: 21, y: 3 }, { x: 22, y: 3 })) strokeStep(state, stroke, t);
    expect(stroke.firstRefusal).toMatchObject({ reason: 'alreadyPlanted', tile: { x: 21, y: 3 } });
  });

  it('offers Dig on an untilled bed, and no action once a dig is queued', () => {
    const { state, bed } = setup(2, 20, false);
    let stroke = newStroke(state, 0);
    strokeStep(state, stroke, { x: 20, y: 3 });
    const n = refusalNotice(state, stroke)!;
    expect(n.text).toBe('Dig this bed first');
    expect(n.action).toEqual({ label: 'Dig', command: { type: 'orderDig', bedId: bed.id } });

    enqueue(state, { type: 'orderDig', bedId: bed.id });
    step(state);
    stroke = newStroke(state, 0);
    strokeStep(state, stroke, { x: 20, y: 3 });
    const m = refusalNotice(state, stroke)!;
    expect(m.text).toBe('Waiting for this bed to be dug');
    expect(m.action).toBeUndefined();
  });

  it('gives no notice when nothing was skipped', () => {
    const { state } = setup();
    const stroke = newStroke(state, 0);
    strokeStep(state, stroke, { x: 20, y: 3 });
    expect(refusalNotice(state, stroke)).toBeNull();
  });
});

describe('care brushes', () => {
  function garden() {
    const state = createGame();
    const bed = placeBed(state.map, 20, 3, 4, 1)!;
    bed.bed = 'dug';
    bed.crops = [newPlant(PLANTS.wheat, 0), newPlant(PLANTS.wheat, 0), null, newPlant(PLANTS.wheat, 0)];
    return { state, bed };
  }

  it('waters each planted tile once and skips the empty one', () => {
    const { state, bed } = garden();
    const stroke = newCareStroke('water');
    const orders = [...lineTiles({ x: 20, y: 3 }, { x: 23, y: 3 }), { x: 20, y: 3 }, { x: 21, y: 3 }].map((t) => strokeStep(state, stroke, t));
    expect(orders.filter(Boolean)).toEqual([0, 1, 3].map((tile) => ({ type: 'orderWater', bedId: bed.id, tile })));
    expect(stroke.firstRefusal).toMatchObject({ reason: 'nothingPlanted', tile: { x: 22, y: 3 } });
    expect(refusalNotice(state, stroke)!.text).toBe('Nothing planted here');
  });

  it('ignores tiles off a bed and notices only the first refusal', () => {
    const { state, bed } = garden();
    const stroke = newCareStroke('harvest');
    expect(strokeStep(state, stroke, { x: 1, y: 1 })).toBeNull();
    expect(stroke.firstRefusal).toBeNull();
    for (const t of lineTiles({ x: 20, y: 3 }, { x: 23, y: 3 })) strokeStep(state, stroke, t);
    expect(stroke.firstRefusal).toMatchObject({ reason: 'notRipe', bedId: bed.id, tile: { x: 20, y: 3 } });
    expect(refusalNotice(state, stroke)!.text).toBe('Not ripe yet');
  });

  it('offers to clear a dead plant the brush refused to water', () => {
    const { state, bed } = garden();
    bed.crops![0]!.dead = true;
    const stroke = newCareStroke('water');
    strokeStep(state, stroke, { x: 20, y: 3 });
    expect(refusalNotice(state, stroke)).toMatchObject({
      text: 'This plant is dead',
      action: { label: 'Clear', command: { type: 'orderClear', bedId: bed.id, tile: 0 } },
    });
  });

  it('keeps "already ordered" separate from "already planted"', () => {
    const { state, bed } = garden();
    enqueue(state, { type: 'orderWater', bedId: bed.id, tile: 0 });
    step(state);
    const stroke = newCareStroke('water');
    strokeStep(state, stroke, { x: 20, y: 3 });
    expect(refusalNotice(state, stroke)!.text).toBe('Already ordered');
  });
});
