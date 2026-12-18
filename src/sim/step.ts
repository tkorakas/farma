import { placeBed, removeBed } from './beds';
import { advanceMinute } from './clock';
import type { Command } from './commands';
import { updateFarmers } from './farmer';
import { createJob, findJob, jobForTarget, removeJob } from './jobs';
import { addItems } from './inventory';
import { ITEMS } from './items';
import type { GameState } from './state';
import { orderPlant } from './planting';
import { orderCare } from './care';
import { allPlants, lifecycleSystem } from './lifecycleSystem';
import { DAY_MINUTES } from './tuning';
import { findStorage, orderFetch, orderStore } from './transfers';

export type SimEvent =
  | { type: 'newDay'; day: number }
  /** Structures were added, changed or removed (e.g. bed placed, dug or removed): redraw the structure layer. */
  | { type: 'structuresChanged' };

function applyCommand(state: GameState, command: Command, events: SimEvent[]): void {
  switch (command.type) {
    case 'setSpeed':
      state.clock.speed = command.speed;
      state.clock.paused = false;
      break;
    case 'togglePause':
      state.clock.paused = !state.clock.paused;
      break;
    case 'placeBed':
      if (placeBed(state.map, command.x, command.y, command.w, command.h)) {
        state.revision++;
        events.push({ type: 'structuresChanged' });
      }
      break;
    case 'removeBed':
      if (removeBed(state, command.bedId)) events.push({ type: 'structuresChanged' });
      break;
    case 'orderDig': {
      const bed = state.map.structures[command.bedId];
      if (bed?.kind === 'bed' && bed.bed === 'untilled' && !jobForTarget(state, 'dig', bed.id)) {
        createJob(state, 'dig', bed.id);
      }
      break;
    }
    case 'orderFetch':
      orderFetch(state, command.fromSlot);
      break;
    case 'orderStore':
      orderStore(state, command.packSlot);
      break;
    case 'orderPlant':
      orderPlant(state, command.bedId, command.tile, command.packSlot);
      break;
    case 'orderWater':
      orderCare(state, 'water', command.bedId, command.tile);
      break;
    case 'orderHarvest':
      orderCare(state, 'harvest', command.bedId, command.tile);
      break;
    case 'orderClear':
      orderCare(state, 'clear', command.bedId, command.tile);
      break;
    case 'debugGive':
      if (import.meta.env.DEV && Number.isInteger(command.qty) && command.qty > 0 && command.item in ITEMS) {
        const inv = findStorage(state)?.inventory;
        if (inv) addItems(inv, command.item, command.qty);
      }
      break;
    case 'debugClearStorage':
      // Fetch jobs from the emptied slots become invalid and are dropped by updateFarmers.
      if (import.meta.env.DEV) {
        const inv = findStorage(state)?.inventory;
        if (inv) inv.slots.fill(null);
      }
      break;
    case 'debugWaterAll':
      if (import.meta.env.DEV) for (const plant of allPlants(state)) if (!plant.dead) plant.wateredAt = state.tick;
      break;
    case 'debugGrowDay':
      if (import.meta.env.DEV) for (const plant of allPlants(state)) if (!plant.dead) plant.grown += DAY_MINUTES;
      break;
    case 'cancelJob':
      if (findJob(state, command.jobId)) removeJob(state, command.jobId);
      break;
  }
}

/** Applies all queued commands in the order they were queued. Runs while paused too. */
export function applyCommands(state: GameState): SimEvent[] {
  const queue = state.commandQueue;
  state.commandQueue = [];
  const events: SimEvent[] = [];
  for (const command of queue) applyCommand(state, command, events);
  return events;
}

/**
 * One fixed sim step = one in-game minute.
 * Queued commands are applied first; if the game is (still) paused, time does not move.
 */
export function step(state: GameState): SimEvent[] {
  const events = applyCommands(state);
  if (state.clock.paused) return events;

  state.tick += 1;
  const newDay = advanceMinute(state.clock);
  if (newDay !== null) events.push({ type: 'newDay', day: newDay });
  events.push(...updateFarmers(state));
  lifecycleSystem(state);
  return events;
}
