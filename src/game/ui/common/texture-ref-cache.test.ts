import { describe, expect, it } from 'vitest';
import { TextureRefCache } from './texture-ref-cache';

function evicted(cache: TextureRefCache): string[] {
  const gone: string[] = [];
  cache.evict((key) => gone.push(key));
  return gone;
}

describe('TextureRefCache', () => {
  it('keeps a key while any of several users holds it', () => {
    const cache = new TextureRefCache(0);
    cache.acquire('a');
    cache.acquire('a');
    cache.release('a');
    expect(evicted(cache)).toEqual([]);
    expect(cache.isHeld('a')).toBe(true);
    cache.release('a');
    expect(evicted(cache)).toEqual(['a']);
  });

  it('takes a key again after it was shown with the same key (re-place)', () => {
    const cache = new TextureRefCache(0);
    cache.acquire('a');
    cache.acquire('a');
    cache.release('a');
    expect(cache.isHeld('a')).toBe(true);
  });

  it('ignores a release of an unknown key and a second release of a free one', () => {
    const cache = new TextureRefCache(0);
    cache.release('ghost');
    cache.acquire('a');
    cache.release('a');
    cache.release('a');
    cache.acquire('a');
    expect(cache.isHeld('a')).toBe(true);
    expect(evicted(cache)).toEqual([]);
  });

  it('evicts the oldest unused keys first and keeps `idleLimit` of them', () => {
    const cache = new TextureRefCache(2);
    for (const key of ['a', 'b', 'c', 'd']) {
      cache.acquire(key);
      cache.release(key);
    }
    expect(evicted(cache)).toEqual(['a', 'b']);
    expect(evicted(cache)).toEqual([]);
  });

  it('drops an unused key at once, but never a held or unknown one', () => {
    const cache = new TextureRefCache(16);
    cache.acquire('a');
    cache.acquire('b');
    cache.acquire('b');
    cache.release('a');
    cache.release('b');
    expect(cache.dropIfIdle('a')).toBe(true);
    expect(cache.dropIfIdle('a')).toBe(false);
    expect(cache.dropIfIdle('b')).toBe(false);
    expect(cache.isHeld('b')).toBe(true);
    expect(cache.dropIfIdle('ghost')).toBe(false);
    expect(evicted(cache)).toEqual([]);
  });

  it('does not drop a key made ahead until a user has taken it', () => {
    const cache = new TextureRefCache(16);
    cache.acquire('next');
    cache.reserve('next');
    cache.release('next');
    expect(cache.dropIfIdle('next')).toBe(false);
    // The user it was made for takes it and gives it back: now it may go.
    cache.acquire('next');
    cache.release('next');
    expect(cache.dropIfIdle('next')).toBe(true);
  });

  it('still evicts a key made ahead beyond the idle limit, and forgets that it waited', () => {
    const cache = new TextureRefCache(0);
    cache.acquire('next');
    cache.reserve('next');
    cache.release('next');
    expect(evicted(cache)).toEqual(['next']);
    cache.acquire('next');
    cache.release('next');
    expect(cache.dropIfIdle('next')).toBe(true);
  });

  it('counts a key used again as the newest', () => {
    const cache = new TextureRefCache(1);
    for (const key of ['a', 'b']) {
      cache.acquire(key);
      cache.release(key);
    }
    cache.acquire('a');
    cache.release('a');
    expect(evicted(cache)).toEqual(['b']);
  });

  it('removes nothing until evict is called, and never a held key', () => {
    const cache = new TextureRefCache(0);
    cache.acquire('held');
    cache.acquire('idle');
    cache.release('idle');
    expect(cache.isHeld('idle')).toBe(false);
    expect(evicted(cache)).toEqual(['idle']);
    expect(cache.isHeld('held')).toBe(true);
  });

  it('evicts every unused key for a limit of 0, held ones stay', () => {
    const cache = new TextureRefCache(5);
    for (const key of ['a', 'b', 'c']) cache.acquire(key);
    cache.release('a');
    cache.release('c');
    cache.reserve('c');
    const removed: string[] = [];
    cache.evict((key) => removed.push(key), 0);
    expect(removed).toEqual(['a', 'c']);
    expect(cache.isHeld('b')).toBe(true);
  });
});
