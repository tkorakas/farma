import { Terrain, type BedState, type Crop, type StructureKind } from '../sim/map';

export const BACKGROUND = 0x1d2a1f;

export const TERRAIN_COLORS: Record<Terrain, number> = {
  [Terrain.Grass]: 0x6fa84a,
  [Terrain.Path]: 0xb08a5a,
};

export const STRUCTURE_COLORS: Record<StructureKind, number> = {
  farmhouse: 0xb5483b,
  stand: 0xe0b23c,
  bed: 0xa89a5e,
};

export const BED_COLORS: Record<BedState, number> = {
  untilled: 0xa89a5e, // dry khaki: marked-out ground, not yet worked
  dug: 0x5e3d23, // dark turned soil
};
export const BED_OUTLINE = 0x3d2a16;
export const BED_FURROW = 0x452b17;

export const CROP_COLORS: Record<Crop, number> = {
  wheat: 0xf2c94c,
  tomato: 0xd9402f,
};
export const CROP_OUTLINE = 0x2b1d14;
export const PENDING_CROP = 0xf5e9c8;

export const FARMER_COLOR = 0x2f6fd6;
export const FARMER_OUTLINE = 0xffffff;
export const PROGRESS_BG = 0x1b1b12;
export const PROGRESS_FILL = 0x7ee07a;
export const PREVIEW_VALID = 0x7ee07a;
export const PREVIEW_INVALID = 0xe0523c;

export const STRUCTURE_OUTLINE = 0x2b1d14;
export const GRID_COLOR = 0x000000;
export const GRID_ALPHA = 0.12;
export const HOVER_COLOR = 0xffffff;
export const SELECT_COLOR = 0xfff27a;
