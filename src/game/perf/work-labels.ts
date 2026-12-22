import * as Phaser from 'phaser';
import type { FrameWork, WorkLabel } from './slow-frames';

type AnyFunction = (this: unknown, ...args: unknown[]) => unknown;
type Methods = Record<string, unknown>;

/** Calls of the WebGL context by the work they are. */
const GL_CALLS: Readonly<Record<string, WorkLabel>> = {
  texImage2D: 'upload',
  texSubImage2D: 'upload',
  compileShader: 'shader',
  linkProgram: 'shader',
  getShaderParameter: 'shader',
  getProgramParameter: 'shader',
};

/**
 * Tells the costly kinds of work of a frame apart while `?perf=1` is on: each one is wrapped where
 * it happens, so the game itself carries no timers. Time spent in a labelled call inside another
 * one (the upload of a text) counts for the inner one only. Returns the work of the frame that has
 * just been drawn; to be called once per frame.
 */
export function labelWork(game: Phaser.Game): () => FrameWork {
  let labels: Partial<Record<WorkLabel, number>> = {};
  let stepEndMs = 0;
  /** Time the labelled calls inside the running one took. */
  let innerMs = 0;

  const wrap = (owner: Methods, name: string, label: WorkLabel): void => {
    const original = owner[name];
    if (typeof original !== 'function') return;
    owner[name] = function (this: unknown, ...args: unknown[]): unknown {
      const outerInnerMs = innerMs;
      innerMs = 0;
      const startMs = performance.now();
      try {
        return (original as AnyFunction).apply(this, args);
      } finally {
        const tookMs = performance.now() - startMs;
        labels[label] = (labels[label] ?? 0) + tookMs - innerMs;
        innerMs = outerInnerMs + tookMs;
      }
    };
  };

  const gl = (game.renderer as unknown as { gl?: Methods }).gl;
  if (gl) for (const [name, label] of Object.entries(GL_CALLS)) wrap(gl, name, label);
  wrap(Phaser.GameObjects.Graphics.prototype as unknown as Methods, 'generateTexture', 'bake');
  wrap(Phaser.GameObjects.Text.prototype as unknown as Methods, 'updateText', 'text');
  wrap(Phaser.Textures.DynamicTexture.prototype as unknown as Methods, 'render', 'still');
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => {
    stepEndMs = performance.now();
  });

  return () => {
    const work: FrameWork = { renderMs: performance.now() - stepEndMs, labels };
    labels = {};
    return work;
  };
}
