import { describe, expect, it } from 'vitest';
import { withRenderSwitch } from './render-menu';

describe('withRenderSwitch', () => {
  it('sets and clears one field and keeps the others', () => {
    const on = withRenderSwitch({ stencil: false }, 'antialias', false);
    expect(on).toEqual({ stencil: false, antialias: false });
    expect(withRenderSwitch(on, 'stencil', undefined)).toEqual({ antialias: false });
    expect(withRenderSwitch({}, 'power', 'high-performance')).toEqual({
      power: 'high-performance',
    });
  });
});
