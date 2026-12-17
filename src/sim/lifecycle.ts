import type { ItemType } from './items';
import type { SpeciesId } from '../plants';
import { DAY_MINUTES, NEED_SHOWN_AT, WILT_AT } from './tuning';

/** A living crop on one bed tile. Plain data: species behaviour is looked up by `species`. */
export interface Plant {
  species: SpeciesId;
  /** Game minutes of growth. The stage is derived from it. */
  grown: number;
  /** Sim tick of the last watering. Planting counts. */
  wateredAt: number;
  harvestsLeft: number;
  /** Game minutes spent with a need overdue. Drives wilting and death. */
  stalled: number;
  dead: boolean;
}

/** Kinds of need a living thing can report. Later: 'fertilizer', animal needs. */
export type NeedKind = 'water';

export interface NeedReport {
  kind: NeedKind;
  /** 0 (just met) to 1 (about to die). */
  urgency: number;
  /** Past its deadline: growth is stalled. */
  overdue: boolean;
  /** Wilting: about to be lost. */
  critical: boolean;
}

export interface PlantStage {
  id: string;
  /** Growth minutes at which the stage starts. The last stage is ripe. */
  from: number;
}

export interface PlantHarvest {
  item: ItemType;
  qty: number;
  /** Growth the plant drops back to after a harvest, or null if it is finished. */
  regrowTo: number | null;
  harvests: number;
}

/** Where a species' sheet is and which frame shows which stage. Free of Pixi. */
export interface SpeciesArt {
  url: string;
  json: unknown;
  /** Frame index per stage id. */
  stageFrames: Record<string, number>;
  wiltingFrame: number;
  deadFrame: number;
}

/** A kind of plant. Stateless: everything that changes lives in `Plant`. */
export interface PlantSpecies {
  id: SpeciesId;
  name: string;
  seedItem: ItemType;
  stages: PlantStage[];
  /** Game minutes between waterings, and how long past that it survives. */
  waterEvery: number;
  grace: number;
  harvest: PlantHarvest;
  /** What the plant needs right now, and how urgently. */
  needs(plant: Plant, now: number): NeedReport[];
  /** One game minute of life. */
  advance(plant: Plant, now: number): void;
}

type Staged = Pick<PlantSpecies, 'stages'>;
type Watered = Pick<PlantSpecies, 'waterEvery' | 'grace' | 'stages'>;

/** Growth minutes at which a plant is ripe. */
export function ripeAt(species: Staged): number {
  return species.stages[species.stages.length - 1]!.from;
}

/** Index of the stage a plant is in, from its growth. */
export function stageIndexAt(species: Staged, grown: number): number {
  let index = 0;
  species.stages.forEach((s, i) => {
    if (grown >= s.from) index = i;
  });
  return index;
}

export function stageAt(species: Staged, grown: number): PlantStage {
  return species.stages[stageIndexAt(species, grown)]!;
}

/** A plant whose last harvest is done. It stays on the tile until cleared and needs nothing. */
export function isSpent(plant: Plant): boolean {
  return !plant.dead && plant.harvestsLeft <= 0;
}

export function isRipe(species: Staged, plant: Plant): boolean {
  return !plant.dead && !isSpent(plant) && plant.grown >= ripeAt(species);
}

export function isWilting(species: Pick<PlantSpecies, 'grace'>, plant: Plant): boolean {
  return !plant.dead && plant.stalled >= species.grace * WILT_AT;
}

/** A freshly planted plant of a species. */
export function newPlant(species: PlantSpecies, now: number): Plant {
  return { species: species.id, grown: 0, wateredAt: now, harvestsLeft: species.harvest.harvests, stalled: 0, dead: false };
}

/** The shared water rules: species supply the interval and grace, everything else is the same. */
export function waterNeeds(species: Watered, plant: Plant, now: number): NeedReport[] {
  if (plant.dead || isSpent(plant)) return [];
  const since = now - plant.wateredAt;
  if (since < species.waterEvery * NEED_SHOWN_AT) return [];
  const overdue = since >= species.waterEvery;
  const urgency = overdue ? 0.5 + 0.5 * Math.min(1, plant.stalled / species.grace) : 0.5 * (since / species.waterEvery);
  return [{ kind: 'water', urgency, overdue, critical: isWilting(species, plant) }];
}

/** One minute of life for a plant that only needs water. */
export function advanceWater(species: Watered, plant: Plant, now: number): void {
  if (plant.dead || isSpent(plant)) return;
  if (now - plant.wateredAt >= species.waterEvery) {
    plant.stalled++;
    if (plant.stalled >= species.grace) plant.dead = true;
  } else {
    plant.stalled = 0;
    if (plant.grown < ripeAt(species)) plant.grown++;
  }
}

/** What a water-only species must say. Stage starts are shares of the full growth time. */
export interface WaterSpeciesConfig {
  id: SpeciesId;
  name: string;
  seedItem: ItemType;
  growDays: number;
  /** Stage ids with the share (0..1) of growth at which each starts. First is 0, last is 1 (ripe). */
  stages: [string, number][];
  waterEveryDays: number;
  graceDays: number;
  harvest: { item: ItemType; qty: number; harvests: number; regrowDays: number | null };
}

/** Builds a species whose only need is water. A species with more needs writes its own `needs`/`advance`. */
export function defineWaterSpecies(c: WaterSpeciesConfig): PlantSpecies {
  const grow = c.growDays * DAY_MINUTES;
  const base = {
    id: c.id,
    name: c.name,
    seedItem: c.seedItem,
    stages: c.stages.map(([id, share]) => ({ id, from: Math.round(grow * share) })),
    waterEvery: Math.round(c.waterEveryDays * DAY_MINUTES),
    grace: Math.round(c.graceDays * DAY_MINUTES),
    harvest: {
      item: c.harvest.item,
      qty: c.harvest.qty,
      harvests: c.harvest.harvests,
      regrowTo: c.harvest.regrowDays === null ? null : Math.round((c.growDays - c.harvest.regrowDays) * DAY_MINUTES),
    },
  };
  return {
    ...base,
    needs: (plant, now) => waterNeeds(base, plant, now),
    advance: (plant, now) => advanceWater(base, plant, now),
  };
}

/** The frame of a species' sheet that shows this plant: dead, wilting or its stage. */
export function frameFor(species: Staged & Pick<PlantSpecies, 'grace'>, art: SpeciesArt, plant: Plant): number | undefined {
  if (plant.dead) return art.deadFrame;
  if (isSpent(plant) || isWilting(species, plant)) return art.wiltingFrame; // a spent plant looks withered
  return art.stageFrames[stageAt(species, plant.grown).id];
}
