import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants';
import { newPlant, ripeAt } from '../sim/lifecycle';
import { plantInfo } from './plantInfo';

const tomato = PLANTS.tomato;

describe('plantInfo', () => {
  it('growing', () => {
    const p = { ...newPlant(tomato, 0), grown: Math.floor(ripeAt(tomato) / 2) };
    expect(plantInfo(p, 10)).toEqual({ species: 'Tomato', stage: 'Sprout', progress: 50, status: 'Growing' });
  });
  it('approaching and overdue water', () => {
    const p = newPlant(tomato, 0);
    expect(plantInfo(p, Math.ceil(tomato.waterEvery * 0.8)).status).toBe('Needs water soon');
    expect(plantInfo(p, tomato.waterEvery).status).toBe('Thirsty: needs water');
  });
  it('wilting', () => {
    const p = { ...newPlant(tomato, 0), stalled: tomato.grace * 0.6 };
    expect(plantInfo(p, tomato.waterEvery + 10).status).toBe('Wilting: needs water now');
  });
  it('ripe', () => {
    const p = { ...newPlant(tomato, 0), grown: ripeAt(tomato) };
    expect(plantInfo(p, 5)).toMatchObject({ stage: 'Ripe', progress: 100, status: 'Ripe' });
  });
  it('dead', () => {
    const p = { ...newPlant(tomato, 0), dead: true };
    expect(plantInfo(p, 5)).toMatchObject({ stage: 'Dead', status: 'Dead' });
  });
  it('spent', () => {
    const p = { ...newPlant(tomato, 0), grown: ripeAt(tomato), harvestsLeft: 0 };
    expect(plantInfo(p, 999999)).toMatchObject({ stage: 'Spent', status: 'Spent: ready to clear' });
  });
});
