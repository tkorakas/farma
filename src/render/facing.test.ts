import { describe, expect, it } from 'vitest';
import { facingFor, INITIAL_FACING } from './facing';

describe('facingFor', () => {
  it('faces down for +y', () => expect(facingFor(0, 1, INITIAL_FACING).facing).toBe('down'));
  it('faces up for -y', () => expect(facingFor(0, -1, INITIAL_FACING).facing).toBe('up'));
  it('faces side for +x, not mirrored', () => {
    expect(facingFor(1, 0, INITIAL_FACING)).toEqual({ facing: 'side', left: false });
  });
  it('faces side for -x, mirrored', () => {
    expect(facingFor(-1, 0, INITIAL_FACING)).toEqual({ facing: 'side', left: true });
  });
  it('lets the larger axis win', () => {
    expect(facingFor(1, 3, INITIAL_FACING).facing).toBe('down');
    expect(facingFor(-3, 1, INITIAL_FACING)).toEqual({ facing: 'side', left: true });
  });
  it('picks the horizontal side on a tie', () => {
    expect(facingFor(1, 1, INITIAL_FACING).facing).toBe('side');
    expect(facingFor(-1, -1, INITIAL_FACING)).toEqual({ facing: 'side', left: true });
  });
  it('keeps the previous facing for a zero vector', () => {
    const prev = { facing: 'up', left: false } as const;
    expect(facingFor(0, 0, prev)).toBe(prev);
  });
  it('remembers left across a vertical turn', () => {
    const left = facingFor(-1, 0, INITIAL_FACING);
    const up = facingFor(0, -1, left);
    expect(up.left).toBe(true);
    expect(facingFor(0, 0, up)).toBe(up);
  });
});
