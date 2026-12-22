import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../data/tower/balance';
import { lowestReach } from './piece-reach';

const piece = { y: 1000, vy: -500, gravity: 2600, leftMs: 1100, width: 700 };

describe('lowestReach', () => {
  it('is never above any point the piece passes in the rest of its life', () => {
    const reach = lowestReach(piece);
    let y = piece.y;
    let vy = piece.vy;
    for (let ms = 0; ms < piece.leftMs; ms += 10) {
      vy += piece.gravity * 0.01;
      y += vy * 0.01;
      expect(reach).toBeGreaterThan(y + BALANCE.layer.height / 2);
    }
  });

  it('counts the place it is in while it still rises to the end', () => {
    const rising = lowestReach({ ...piece, vy: -5000, leftMs: 100 });
    expect(rising).toBeGreaterThan(piece.y);
  });

  it('shrinks as the life runs out', () => {
    expect(lowestReach({ ...piece, leftMs: 200 })).toBeLessThan(lowestReach(piece));
  });
});
