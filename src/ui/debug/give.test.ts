import { describe, expect, it } from 'vitest';
import { addItems, createInventory } from '../../sim/inventory';
import { checkGive } from './give';

describe('checkGive', () => {
  const inv = createInventory(2);

  it('rejects empty, zero, negative and fractional quantities', () => {
    for (const text of ['', '  ', '0', '-3', '2.5', 'abc']) {
      const c = checkGive(inv, 'wheatSeeds', text);
      expect(c.valid, text).toBe(false);
      expect(c.fits, text).toBe(false);
    }
  });

  it('accepts a whole quantity that fits', () => {
    expect(checkGive(inv, 'wheatSeeds', '70')).toEqual({ qty: 70, valid: true, fits: true });
  });

  it('is valid but does not fit when storage is full', () => {
    const full = createInventory(1);
    addItems(full, 'wheatSeeds', 50);
    expect(checkGive(full, 'wheatSeeds', '1')).toEqual({ qty: 1, valid: true, fits: false });
    expect(checkGive(full, 'eggs', '1').fits).toBe(false);
  });
});
