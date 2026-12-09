import { describe, expect, it } from 'vitest';
import { Admiration } from './admiration';

describe('Admiration', () => {
  it('lets the layers right below the master look, and only them', () => {
    const a = new Admiration();
    a.start(5, 2, 400);
    expect([2, 3, 4, 5, 6].map((i) => a.looks(i))).toEqual([false, true, true, false, false]);
  });

  it('is quiet before it starts and after it stops', () => {
    const a = new Admiration();
    expect(a.looks(0)).toBe(false);
    a.start(3, 2, 400);
    a.stop();
    expect(a.looks(2)).toBe(false);
    expect(a.takeJoy()).toBeNull();
  });

  it('stops looking after the look time and asks for the pleased face once', () => {
    const a = new Admiration();
    a.start(5, 2, 400);
    a.advance(399);
    expect(a.looks(4)).toBe(true);
    expect(a.takeJoy()).toBeNull();
    a.advance(2);
    expect(a.looks(4)).toBe(false);
    expect(a.takeJoy()).toEqual({ from: 3, to: 4 });
    expect(a.takeJoy()).toBeNull();
  });

  it('starts over when a new master lands', () => {
    const a = new Admiration();
    a.start(5, 2, 400);
    a.advance(500);
    a.start(9, 2, 400);
    expect(a.looks(8)).toBe(true);
  });
});
