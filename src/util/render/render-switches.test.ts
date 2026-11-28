import { describe, expect, it } from 'vitest';
import {
  parseRenderSwitches,
  parseStoredSwitches,
  renderConfigOf,
  withoutRenderSwitches,
} from './render-switches';

describe('render switches', () => {
  it('reads the three parameters and drops unknown values', () => {
    expect(parseRenderSwitches('?perf=1&aa=0&stencil=0&power=high')).toEqual({
      antialias: false,
      stencil: false,
      power: 'high-performance',
    });
    expect(parseRenderSwitches('?aa=1&power=low')).toEqual({ antialias: true, power: 'low-power' });
    expect(parseRenderSwitches('?aa=2&stencil=x&power=max')).toEqual({});
    expect(parseRenderSwitches('?power=toString')).toEqual({});
  });

  it('keeps the Phaser defaults when nothing is chosen', () => {
    expect(renderConfigOf({})).toEqual({});
    expect(renderConfigOf({ antialias: false, power: 'low-power' })).toEqual({
      antialiasGL: false,
      powerPreference: 'low-power',
    });
  });

  it('reads the stored choice and ignores garbage', () => {
    expect(parseStoredSwitches('{"antialias":false,"power":"default"}')).toEqual({
      antialias: false,
      power: 'default',
    });
    expect(parseStoredSwitches('{"power":"fast","stencil":1}')).toEqual({});
    expect(parseStoredSwitches('nope')).toEqual({});
    expect(parseStoredSwitches(null)).toEqual({});
  });

  it('removes the switches from an address', () => {
    expect(withoutRenderSwitches('http://x/?perf=1&aa=0&power=low&only=calm')).toBe(
      'http://x/?perf=1&only=calm',
    );
  });
});
