import { bedTileAt } from './beds';
import { removeFromSlot } from './inventory';
import { PLANTS } from '../plants';
import { ITEMS } from './items';
import { newPlant } from './lifecycle';
import type { Job, PlantDetails } from './jobs';
import type { Structure } from './map';
import type { GameState } from './state';
import { createJob, jobForTarget } from './jobs';
import { pendingPackSlots } from './transfers';

/** Why a tile cannot be planted from a pack slot. */
export type PlantRefusal =
  | 'notBed' // not a bed, or the tile is outside it
  | 'notDug'
  | 'digOrdered' // not dug yet, but a dig job is queued
  | 'alreadyPlanted'
  | 'alreadyOrdered'
  | 'notSeeds' // the pack slot does not hold seeds
  | 'pendingStore' // a store is queued for the pack slot
  | 'noSeeds'; // every seed in the slot is already reserved

export function plantJobs(state: GameState): { job: Job; d: PlantDetails }[] {
  return state.jobs.filter((j) => j.type === 'plant').map((job) => ({ job, d: job.details as PlantDetails }));
}

/** The queued or in-progress plant job for one bed tile (by `crops` index), if any. */
export function plantJobFor(state: GameState, bedId: number, tile: number): Job | null {
  return plantJobs(state).find(({ job, d }) => job.target === bedId && d.tile === tile)?.job ?? null;
}

// Seed reservations are derived from the queue, like fetch and store, so they vanish with their job.

/** Seeds in a pack slot reserved by plant jobs (one each). */
export function reservedInPackSlot(state: GameState, slot: number): number {
  return plantJobs(state).filter(({ d }) => d.packSlot === slot).length;
}

/** Seeds in a pack slot that no plant job has claimed. */
export function freeSeeds(state: GameState, slot: number): number {
  const stack = state.farmers[0]?.pack.slots[slot];
  return stack ? Math.max(0, stack.qty - reservedInPackSlot(state, slot)) : 0;
}

function bedAt(state: GameState, bedId: number): Structure | null {
  const s = state.map.structures[bedId];
  return s && s.kind === 'bed' ? s : null;
}

/** The first reason a tile (`crops` index of a bed) cannot be planted from a pack slot, or null if it can. */
export function plantRefusal(state: GameState, bedId: number, tile: number, packSlot: number): PlantRefusal | null {
  const bed = bedAt(state, bedId);
  if (!bed?.crops || !Number.isInteger(tile) || tile < 0 || tile >= bed.crops.length) return 'notBed';
  if (bed.bed !== 'dug') return jobForTarget(state, 'dig', bed.id) ? 'digOrdered' : 'notDug';
  if (bed.crops[tile]) return 'alreadyPlanted';
  if (plantJobFor(state, bed.id, tile)) return 'alreadyOrdered';
  const stack = state.farmers[0]?.pack.slots[packSlot];
  if (!stack || !ITEMS[stack.item].seedSpecies) return 'notSeeds';
  if (pendingPackSlots(state).has(packSlot)) return 'pendingStore';
  if (freeSeeds(state, packSlot) <= 0) return 'noSeeds';
  return null;
}

export function plantWorkSpots(state: GameState, job: Job) {
  const bed = bedAt(state, job.target);
  const d = job.details as PlantDetails | undefined;
  return bed && d ? [bedTileAt(bed, d.tile)] : [];
}

/** Bed is dug, tile is empty and the pack slot still holds the seed. */
export function plantIsValid(state: GameState, job: Job): boolean {
  const bed = bedAt(state, job.target);
  const d = job.details as PlantDetails | undefined;
  if (!bed?.crops || !d || bed.bed !== 'dug' || bed.crops[d.tile] !== null) return false;
  const stack = state.farmers[0]?.pack.slots[d.packSlot];
  return !!stack && stack.item === d.item && stack.qty >= 1 && !!ITEMS[d.item].seedSpecies;
}

/** Uses one seed and plants the tile, both or neither. */
export function plantComplete(state: GameState, job: Job): void {
  if (!plantIsValid(state, job)) return;
  const bed = bedAt(state, job.target)!;
  const d = job.details as PlantDetails;
  if (!removeFromSlot(state.farmers[0]!.pack, d.packSlot, 1)) return;
  bed.crops![d.tile] = newPlant(PLANTS[ITEMS[d.item].seedSpecies!], state.tick);
}

/** Queues a plant job if `plantRefusal` allows it. */
export function orderPlant(state: GameState, bedId: number, tile: number, packSlot: number): Job | null {
  if (plantRefusal(state, bedId, tile, packSlot)) return null;
  const item = state.farmers[0]!.pack.slots[packSlot]!.item;
  return createJob(state, 'plant', bedId, { tile, item, packSlot });
}
