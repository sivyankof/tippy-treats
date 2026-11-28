import type * as Phaser from 'phaser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bakeTexture, collectBakeSteps } from './bake-texture';

beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0 }) });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function fakeScene(): { scene: Phaser.Scene; keys: Set<string> } {
  const keys = new Set<string>();
  const graphics = {
    setVisible: () => graphics,
    generateTexture: () => undefined,
    destroy: () => undefined,
  };
  const scene = {
    textures: {
      exists: (key: string) => keys.has(key),
      addCanvas: (key: string) => keys.add(key),
    },
    add: { graphics: () => graphics },
  } as unknown as Phaser.Scene;
  return { scene, keys };
}

describe('collectBakeSteps', () => {
  it('records bakes instead of doing them, a drawing and an upload step per texture', () => {
    const { scene, keys } = fakeScene();
    const steps = collectBakeSteps(() => {
      bakeTexture(scene, 'a', 4, 4, () => undefined);
      bakeTexture(scene, 'b', 4, 4, () => undefined);
    });
    expect(steps).toHaveLength(4);
    expect(keys.size).toBe(0);
    steps[0]?.();
    expect(keys.size).toBe(0);
    steps[1]?.();
    expect([...keys]).toEqual(['a']);
    steps[2]?.();
    steps[3]?.();
    expect([...keys]).toEqual(['a', 'b']);
  });

  it('skips the recorded steps of a texture someone else baked meanwhile', () => {
    const { scene, keys } = fakeScene();
    const steps = collectBakeSteps(() => bakeTexture(scene, 'a', 4, 4, () => undefined));
    steps[0]?.();
    bakeTexture(scene, 'a', 4, 4, () => undefined);
    expect(() => steps[1]?.()).not.toThrow();
    expect([...keys]).toEqual(['a']);
  });

  it('bakes at once outside a collection and skips textures that exist', () => {
    const { scene, keys } = fakeScene();
    bakeTexture(scene, 'a', 4, 4, () => undefined);
    expect(keys.has('a')).toBe(true);
    expect(collectBakeSteps(() => bakeTexture(scene, 'a', 4, 4, () => undefined))).toHaveLength(0);
  });
});
