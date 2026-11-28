import { describe, expect, it } from 'vitest';
import { sameLook, type Look } from './text-look';

const look: Look = {
  content: '412',
  x: 1,
  y: 2,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  alpha: 1,
  visible: true,
  flipX: false,
  flipY: false,
  originX: 0.5,
  originY: 0.5,
};

describe('sameLook', () => {
  it('is true for equal looks', () => {
    expect(sameLook(look, { ...look })).toBe(true);
  });

  it('sees a change of any part of the look', () => {
    for (const change of [
      { content: '413' },
      { x: 2 },
      { scaleY: 1.1 },
      { alpha: 0.5 },
      { visible: false },
      { flipX: true },
      { originY: 0 },
    ]) {
      expect(sameLook(look, { ...look, ...change })).toBe(false);
    }
  });
});
