import { describe, expect, it } from 'vitest';
import { sameLook, textKey, type Look, type TextKeyParts } from './text-look';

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
  scrollFactorX: 1,
  scrollFactorY: 1,
  depth: 0,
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
      { scrollFactorY: 0 },
      { depth: 3 },
      { flipX: true },
      { originY: 0 },
    ]) {
      expect(sameLook(look, { ...look, ...change })).toBe(false);
    }
  });
});

describe('textKey', () => {
  const base: TextKeyParts = {
    text: 'Coins',
    fontFamily: 'Fredoka',
    fontSize: '32px',
    color: '#fff',
    stroke: '#000',
    strokeThickness: 4,
    shadow: '#000|0|2',
    layout: 'normal|left',
    canvasWidth: 100,
    canvasHeight: 40,
    ascent: 28,
    descent: 8,
  };

  it('is the same for the same drawing', () => {
    expect(textKey(base)).toBe(textKey({ ...base }));
  });

  it('differs for any change of words, style, canvas or metrics', () => {
    const changes: Array<Partial<TextKeyParts>> = [
      { text: 'Coin' },
      { fontFamily: 'Arial' },
      { fontSize: '30px' },
      { color: '#f00' },
      { stroke: '#111' },
      { strokeThickness: 6 },
      { shadow: '' },
      { layout: 'bold|left' },
      { canvasWidth: 101 },
      { canvasHeight: 41 },
      { ascent: 30 },
      { descent: 9 },
    ];
    for (const change of changes) {
      expect(textKey({ ...base, ...change })).not.toBe(textKey(base));
    }
  });
});
