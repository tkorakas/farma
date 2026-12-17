import type { ClipDirection } from './clip';

export interface SheetFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Milliseconds. */
  duration: number;
}

export interface SheetTag {
  name: string;
  from: number;
  to: number;
  direction: ClipDirection;
}

export interface Sheet {
  frames: SheetFrame[];
  tags: SheetTag[];
}

export type ParseResult = { ok: true; sheet: Sheet } | { ok: false; problems: string[] };

/** Facings a character action is drawn in. `side` faces right; left is it mirrored. */
export const FACINGS = ['down', 'up', 'side'] as const;
export type Facing = (typeof FACINGS)[number];

export const FARMER_ACTIONS = ['idle', 'walk', 'dig', 'plant'] as const;

/** Directional tag names for a character's actions, `<action>-<facing>`. */
export const directionalTags = (actions: readonly string[]): string[] =>
  actions.flatMap((a) => FACINGS.map((f) => `${a}-${f}`));

/** Tags each role's sheet must provide. Adding a role is one line. */
export const REQUIRED_TAGS: Record<string, readonly string[]> = {
  farmer: directionalTags(FARMER_ACTIONS),
};

const DIRECTIONS: readonly string[] = ['forward', 'reverse', 'pingpong'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Validate Aseprite JSON (array format) for `role`. `json` may be a string or an already parsed value. */
export function parseSheet(json: unknown, role: string): ParseResult {
  let data = json;
  if (typeof json === 'string') {
    try {
      data = JSON.parse(json);
    } catch (e) {
      return { ok: false, problems: [`malformed JSON: ${(e as Error).message}`] };
    }
  }
  const problems: string[] = [];
  if (!isObj(data) || !Array.isArray(data.frames) || !isObj(data.meta)) {
    return { ok: false, problems: ['missing "frames" array or "meta" object'] };
  }

  const frames: SheetFrame[] = [];
  data.frames.forEach((f: unknown, i: number) => {
    const r = isObj(f) ? f.frame : undefined;
    if (!isObj(f) || !isObj(r) || !isNum(r.x) || !isNum(r.y) || !isNum(r.w) || !isNum(r.h) || !isNum(f.duration)) {
      problems.push(`frame ${i} is malformed`);
      return;
    }
    frames.push({ x: r.x, y: r.y, w: r.w, h: r.h, duration: f.duration });
  });
  if (data.frames.length === 0) problems.push('sheet has no frames');
  const first = frames[0];
  if (first && frames.some((f) => f.w !== first.w || f.h !== first.h)) {
    problems.push('frames are not all the same size');
  }

  const tags: SheetTag[] = [];
  const rawTags = data.meta.frameTags;
  if (!Array.isArray(rawTags)) problems.push('meta.frameTags is missing');
  else {
    for (const t of rawTags as unknown[]) {
      if (!isObj(t) || typeof t.name !== 'string' || !isNum(t.from) || !isNum(t.to)) {
        problems.push('a tag is malformed');
        continue;
      }
      const direction = typeof t.direction === 'string' ? t.direction : 'forward';
      if (!DIRECTIONS.includes(direction)) {
        problems.push(`tag "${t.name}" has unsupported direction "${direction}"`);
        continue;
      }
      if (t.from > t.to) problems.push(`tag "${t.name}" is reversed (from ${t.from} > to ${t.to})`);
      else if (t.from < 0 || t.to >= data.frames.length) {
        problems.push(`tag "${t.name}" range ${t.from}-${t.to} is outside the ${data.frames.length} frames`);
      } else tags.push({ name: t.name, from: t.from, to: t.to, direction: direction as ClipDirection });
    }
  }

  for (const name of REQUIRED_TAGS[role] ?? []) {
    if (!tags.some((t) => t.name === name)) problems.push(`missing required tag "${name}"`);
  }

  return problems.length > 0 ? { ok: false, problems } : { ok: true, sheet: { frames, tags } };
}
