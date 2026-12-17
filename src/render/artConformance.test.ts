import { describe, expect, it } from 'vitest';
import { checkFrameSizes, checkPixels, parseGpl, type FrameRect, type RgbaImage } from './artConformance';

const GPL = `GIMP Palette
Name: Test
# comment
#
 24  20  37\t#181425
254 231  97\tyellow
`;
const palette = parseGpl(GPL);

/** A w x h image filled with one RGBA colour. */
function image(w: number, h: number, rgba: [number, number, number, number]): RgbaImage {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { width: w, height: h, data };
}
const setPixel = (img: RgbaImage, x: number, y: number, rgba: [number, number, number, number]) =>
  img.data.set(rgba, (y * img.width + x) * 4);

const twoFrames: FrameRect[] = [
  { x: 0, y: 0, w: 32, h: 32 },
  { x: 32, y: 0, w: 32, h: 32 },
];

describe('parseGpl', () => {
  it('reads colours and skips header and comments', () => {
    expect([...palette]).toEqual(['#181425', '#fee761']);
  });

  it('rejects a file without the GIMP header', () => {
    expect(() => parseGpl('24 20 37\n')).toThrow(/GIMP Palette/);
  });
});

describe('checkPixels', () => {
  it('passes palette colours and full transparency', () => {
    const img = image(64, 32, [0, 0, 0, 0]);
    setPixel(img, 3, 4, [24, 20, 37, 255]);
    setPixel(img, 40, 4, [254, 231, 97, 255]);
    expect(checkPixels('t', img, twoFrames, palette)).toEqual([]);
  });

  it('names a stray colour with its frame and position', () => {
    const img = image(64, 32, [0, 0, 0, 0]);
    setPixel(img, 35, 7, [26, 17, 10, 255]);
    expect(checkPixels('farmer', img, twoFrames, palette)).toEqual([
      'farmer: colour #1a110a is not in the palette, e.g. at frame 1 (3,7)',
    ]);
  });

  it('fails a semi-transparent pixel even in a palette colour', () => {
    const img = image(64, 32, [0, 0, 0, 0]);
    setPixel(img, 2, 5, [24, 20, 37, 128]);
    const p = checkPixels('t', img, twoFrames, palette);
    expect(p).toHaveLength(1);
    expect(p[0]).toContain('semi-transparent');
    expect(p[0]).toContain('frame 0 (2,5) alpha 128');
  });

  it('caps the number of stray colours listed', () => {
    const img = image(32, 32, [0, 0, 0, 0]);
    for (let i = 0; i < 12; i++) setPixel(img, i, 0, [100 + i, 0, 0, 255]);
    const p = checkPixels('t', img, [twoFrames[0]!], palette);
    expect(p).toHaveLength(9);
    expect(p[8]).toContain('4 more colour(s)');
  });
});

describe('checkFrameSizes', () => {
  it('passes whole tiles', () => {
    expect(checkFrameSizes('t', [...twoFrames, { x: 64, y: 0, w: 64, h: 96 }])).toEqual([]);
  });

  it('fails a 24x32 frame, naming the size once', () => {
    const frames = [
      { x: 0, y: 0, w: 24, h: 32 },
      { x: 24, y: 0, w: 24, h: 32 },
    ];
    expect(checkFrameSizes('crate', frames)).toEqual(['crate: frame size 24x32 is not a multiple of 32']);
  });
});
