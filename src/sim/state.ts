import { createClock, type ClockState } from './clock';
import type { Command } from './commands';
import { createFarmer, type Farmer } from './farmer';
import type { Job } from './jobs';
import { doorTile, generateStartingLayout } from './layout';
import type { FarmMap } from './map';
import { createRng, type RngState } from './rng';

export interface GameState {
  /** Number of sim steps taken so far. */
  tick: number;
  clock: ClockState;
  map: FarmMap;
  rng: RngState;
  /** Commands waiting to be applied at the start of the next step. */
  commandQueue: Command[];
  /** Workers. Exactly one (the farmer) for now. */
  farmers: Farmer[];
  /** The global job queue, oldest first (FIFO = array order). */
  jobs: Job[];
  nextJobId: number;
  /** Bumped whenever jobs or the map change, so idle workers know to re-scan the queue. */
  revision: number;
}

export function createGame(seed = 1): GameState {
  const map = generateStartingLayout();
  const house = Object.values(map.structures).find((s) => s.kind === 'farmhouse')!;
  return {
    tick: 0,
    clock: createClock(),
    map,
    rng: createRng(seed),
    commandQueue: [],
    farmers: [createFarmer(doorTile(house))],
    jobs: [],
    nextJobId: 1,
    revision: 0,
  };
}

export function enqueue(state: GameState, command: Command): void {
  state.commandQueue.push(command);
}
