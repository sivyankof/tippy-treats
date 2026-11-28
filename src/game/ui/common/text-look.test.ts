import { describe, expect, it } from 'vitest';
import { freezeStep, sameLook, textKey, type Look, type TextKeyParts } from './text-look';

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

describe('freezeStep', () => {
  const base = { waiting: 3, settled: 3, waitedLong: false, unbaked: 0 };

  it('waits while nothing has settled', () => {
    expect(freezeStep({ ...base, settled: 0 })).toBe('none');
    expect(freezeStep({ ...base, settled: 0, waitedLong: true })).toBe('none');
  });

  it('waits for every waiting object unless it has waited long', () => {
    expect(freezeStep({ ...base, settled: 2 })).toBe('none');
    expect(freezeStep({ ...base, settled: 2, waitedLong: true })).toBe('freeze');
  });

  it('builds the sheet when everything has settled and every picture is drawn', () => {
    expect(freezeStep(base)).toBe('freeze');
  });

  it('draws the pictures first, the sheet on a later look', () => {
    expect(freezeStep({ ...base, unbaked: 2 })).toBe('bake');
    expect(freezeStep({ ...base, settled: 1, waitedLong: true, unbaked: 1 })).toBe('bake');
    expect(freezeStep({ ...base, settled: 0, unbaked: 1 })).toBe('none');
  });
});
