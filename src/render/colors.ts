import type { SpeciesId } from '../plants';
import { Terrain, type BedState, type StructureKind } from '../sim/map';

/** Every colour here is an Endesga 32 palette colour (see docs/ART_STYLE.md). */
export const BACKGROUND = 0x193c3e;

export const TERRAIN_COLORS: Record<Terrain, number> = {
  [Terrain.Grass]: 0x3e8948,
  [Terrain.Path]: 0xe4a672,
  [Terrain.Yard]: 0x63c74d,
};
/** Wild grass of the border outside the farm (fallback colour). */
export const WILD_COLOR = 0x265c42;

export const STRUCTURE_COLORS: Record<StructureKind, number> = {
  farmhouse: 0xbe4a2f,
  stand: 0xfeae34,
  bed: 0xc28569,
  fence: 0xb86f50,
  gate: 0x733e39,
};

export const BED_COLORS: Record<BedState, number> = {
  untilled: 0xc28569, // skin shadow: marked-out ground, not yet worked
  dug: 0x733e39, // dark turned soil
};
export const BED_OUTLINE = 0x3e2731;
export const BED_FURROW = 0x3e2731;

export const CROP_COLORS: Record<SpeciesId, number> = {
  wheat: 0xfee761,
  tomato: 0xe43b44,
  radish: 0xf6757a,
  lettuce: 0x63c74d,
  peas: 0x265c42,
  carrot: 0xf77622,
  cucumber: 0x3e8948,
  beetroot: 0xb55088,
  onion: 0xe8b796,
  cabbage: 0x2ce8f5,
  potato: 0xb86f50,
  pumpkin: 0xfeae34,
};
export const CROP_OUTLINE = 0x181425;
export const PENDING_CROP = 0xead4aa;

export const FARMER_COLOR = 0x124e89;
export const FARMER_OUTLINE = 0xffffff;
export const PROGRESS_BG = 0x262b44;
export const PROGRESS_FILL = 0x63c74d;
export const PREVIEW_VALID = 0x63c74d;
export const PREVIEW_INVALID = 0xe43b44;
/** Faint shading of the walkway ring around beds, where the Bed tool may not start a new bed. */
export const KEEP_OUT_COLOR = 0xe43b44;

export const STRUCTURE_OUTLINE = 0x181425;
export const GRID_COLOR = 0x181425;
export const GRID_ALPHA = 0.12;
export const HOVER_COLOR = 0xffffff;
export const SELECT_COLOR = 0xfee761;
