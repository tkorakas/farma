import { speciesOf } from '../plants';
import { bedTileAt } from './beds';
import { addItems, roomFor } from './inventory';
import { createJob, type CareDetails, type Job, type JobType } from './jobs';
import { isRipe, isSpent, type Plant } from './lifecycle';
import type { Structure } from './map';
import type { GameState } from './state';

/** The three ways to care for a plant. Each is also a job type. */
export type CareKind = 'water' | 'harvest' | 'clear';

/** Why a tile cannot take a care order. */
export type CareRefusal =
  | 'notBed'
  | 'nothingPlanted'
  | 'dead'
  | 'spent'
  | 'notRipe' // harvest only
  | 'notClearable' // clear only: the plant is alive
  | 'alreadyOrdered'
  | 'packFull'; // harvest only

function bedAt(state: GameState, bedId: number): Structure | null {
  const s = state.map.structures[bedId];
  return s && s.kind === 'bed' ? s : null;
}

function plantAt(state: GameState, bedId: number, tile: number): Plant | null {
  return bedAt(state, bedId)?.crops?.[tile] ?? null;
}

/** The queued or in-progress care job of one type for a bed tile (`crops` index), if any. */
export function careJobFor(state: GameState, type: CareKind, bedId: number, tile: number): Job | null {
  return state.jobs.find((j) => j.type === type && j.target === bedId && (j.details as CareDetails).tile === tile) ?? null;
}

/** Room in the pack for one more harvest of this plant, counting yields queued harvest jobs have claimed. */
function packRoomFor(state: GameState, plant: Plant): boolean {
  const pack = state.farmers[0]?.pack;
  if (!pack) return false;
  const { item, qty } = speciesOf(plant).harvest;
  let reserved = 0;
  for (const j of state.jobs) {
    if (j.type !== 'harvest') continue;
    const other = plantAt(state, j.target, (j.details as CareDetails).tile);
    if (other && speciesOf(other).harvest.item === item) reserved += speciesOf(other).harvest.qty;
  }
  return roomFor(pack, item) - reserved >= qty;
}

/** Shared start of every refusal: a real bed tile with a plant on it. */
function plantOrRefusal(state: GameState, bedId: number, tile: number): Plant | CareRefusal {
  const bed = bedAt(state, bedId);
  if (!bed?.crops || !Number.isInteger(tile) || tile < 0 || tile >= bed.crops.length) return 'notBed';
  return bed.crops[tile] ?? 'nothingPlanted';
}

export function waterRefusal(state: GameState, bedId: number, tile: number): CareRefusal | null {
  const plant = plantOrRefusal(state, bedId, tile);
  if (typeof plant === 'string') return plant;
  if (plant.dead) return 'dead';
  if (isSpent(plant)) return 'spent';
  return careJobFor(state, 'water', bedId, tile) ? 'alreadyOrdered' : null;
}

export function harvestRefusal(state: GameState, bedId: number, tile: number): CareRefusal | null {
  const plant = plantOrRefusal(state, bedId, tile);
  if (typeof plant === 'string') return plant;
  if (plant.dead) return 'dead';
  if (isSpent(plant)) return 'spent';
  if (!isRipe(speciesOf(plant), plant)) return 'notRipe';
  if (careJobFor(state, 'harvest', bedId, tile)) return 'alreadyOrdered';
  return packRoomFor(state, plant) ? null : 'packFull';
}

export function clearRefusal(state: GameState, bedId: number, tile: number): CareRefusal | null {
  const plant = plantOrRefusal(state, bedId, tile);
  if (typeof plant === 'string') return plant;
  if (!plant.dead && !isSpent(plant)) return 'notClearable';
  return careJobFor(state, 'clear', bedId, tile) ? 'alreadyOrdered' : null;
}

const REFUSALS = { water: waterRefusal, harvest: harvestRefusal, clear: clearRefusal } as const;

/** The first reason a tile cannot take this care order, or null if it can. */
export function careRefusal(state: GameState, kind: CareKind, bedId: number, tile: number): CareRefusal | null {
  return REFUSALS[kind](state, bedId, tile);
}

/** Queues a care job if its refusal check allows it. */
export function orderCare(state: GameState, kind: CareKind, bedId: number, tile: number): Job | null {
  if (careRefusal(state, kind, bedId, tile)) return null;
  return createJob(state, kind as JobType, bedId, { tile });
}

export function careWorkSpots(state: GameState, job: Job) {
  const bed = bedAt(state, job.target);
  const d = job.details as CareDetails | undefined;
  return bed && d ? [bedTileAt(bed, d.tile)] : [];
}

/** The plant is still in a state the job can act on (a living plant to water, a ripe one to harvest...). */
export function careIsValid(state: GameState, job: Job, kind: CareKind): boolean {
  const d = job.details as CareDetails | undefined;
  const plant = d ? plantAt(state, job.target, d.tile) : null;
  if (!plant) return false;
  switch (kind) {
    case 'water':
      return !plant.dead && !isSpent(plant);
    case 'harvest':
      return isRipe(speciesOf(plant), plant);
    case 'clear':
      return plant.dead || isSpent(plant);
  }
}

/** Applies the job's effect. A harvest puts the yield in the pack first, all or nothing. */
export function careComplete(state: GameState, job: Job, kind: CareKind): void {
  if (!careIsValid(state, job, kind)) return;
  const bed = bedAt(state, job.target)!;
  const { tile } = job.details as CareDetails;
  const plant = bed.crops![tile]!;
  switch (kind) {
    case 'water':
      plant.wateredAt = state.tick;
      break;
    case 'clear':
      bed.crops![tile] = null;
      break;
    case 'harvest': {
      const { harvest } = speciesOf(plant);
      const pack = state.farmers[0]?.pack;
      if (!pack || !addItems(pack, harvest.item, harvest.qty)) return;
      plant.harvestsLeft--;
      if (plant.harvestsLeft > 0 && harvest.regrowTo !== null) plant.grown = harvest.regrowTo;
      else plant.harvestsLeft = 0;
      break;
    }
  }
}
