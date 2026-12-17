import { describe, expect, it } from 'vitest';
import { placeBed } from '../sim/beds';
import { createGame, enqueue } from '../sim/state';
import { step } from '../sim/step';
import { lineTiles, newStroke, refusalNotice, strokeStep } from './stroke';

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
    bed.crops![0] = { crop: 'wheat' };
    bed.crops![1] = { crop: 'wheat' };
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
