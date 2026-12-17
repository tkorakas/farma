/**
 * Art-style conformance checks (see docs/ART_STYLE.md). Pure functions: the caller decodes
 * the PNG and parses the sheet JSON, so this runs on in-memory images in tests.
 */

/** Every sprite frame must be a whole number of tiles. Matches `TILE_SIZE`. */
export const ART_TILE = 32;

/** Most stray colours reported per sheet, so one bad import does not flood the output. */
const MAX_STRAY_COLOURS = 8;

/** RGBA pixels, 4 bytes each, row-major (the layout pngjs decodes to). */
export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const hex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/** Parse a GIMP `.gpl` palette into a set of lowercase `#rrggbb` colours. */
export function parseGpl(text: string): Set<string> {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== 'GIMP Palette') throw new Error('not a GIMP palette (missing "GIMP Palette" header)');
  const colours = new Set<string>();
  for (const line of lines.slice(1)) {
    const m = /^\s*(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})(\s|$)/.exec(line);
    if (m) colours.add(hex(Number(m[1]), Number(m[2]), Number(m[3])));
  }
  return colours;
}

/** Problems with frame sizes: every frame must be a non-zero multiple of `ART_TILE` on both axes. */
export function checkFrameSizes(name: string, frames: readonly FrameRect[]): string[] {
  const bad = new Set<string>();
  for (const f of frames) {
    if (f.w <= 0 || f.h <= 0 || f.w % ART_TILE !== 0 || f.h % ART_TILE !== 0) bad.add(`${f.w}x${f.h}`);
  }
  return [...bad].map((s) => `${name}: frame size ${s} is not a multiple of ${ART_TILE}`);
}

/**
 * Problems with pixels: alpha must be 0 or 255, and every opaque pixel must be a palette colour.
 * Positions are given as frame index plus x,y inside that frame.
 */
export function checkPixels(
  name: string,
  image: RgbaImage,
  frames: readonly FrameRect[],
  palette: ReadonlySet<string>,
): string[] {
  const problems: string[] = [];
  const stray = new Map<string, string>();
  let partial: string | undefined;
  let partialCount = 0;

  frames.forEach((f, i) => {
    for (let y = f.y; y < f.y + f.h && y < image.height; y++) {
      for (let x = f.x; x < f.x + f.w && x < image.width; x++) {
        const o = (y * image.width + x) * 4;
        const a = image.data[o + 3] ?? 0;
        if (a === 0) continue;
        const where = `frame ${i} (${x - f.x},${y - f.y})`;
        if (a !== 255) {
          partialCount++;
          partial ??= `${where} alpha ${a}`;
          continue;
        }
        const c = hex(image.data[o] ?? 0, image.data[o + 1] ?? 0, image.data[o + 2] ?? 0);
        if (!palette.has(c) && !stray.has(c)) stray.set(c, where);
      }
    }
  });

  if (partial) problems.push(`${name}: ${partialCount} semi-transparent pixel(s), first at ${partial}`);
  let shown = 0;
  for (const [c, where] of stray) {
    if (shown++ === MAX_STRAY_COLOURS) {
      problems.push(`${name}: ... and ${stray.size - MAX_STRAY_COLOURS} more colour(s) not in the palette`);
      break;
    }
    problems.push(`${name}: colour ${c} is not in the palette, e.g. at ${where}`);
  }
  return problems;
}
