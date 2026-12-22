import { describe, expect, it, vi } from 'vitest';
import { NativeShare, type SharePlugin } from './native';
import { pickShare } from './pick';
import type { ShareRequest } from './types';
import { WebShare } from './web';

const request: ShareRequest = {
  image: new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }),
  fileName: 'tower.png',
  text: 'My tower',
  title: 'Tippy Treats',
};

function plugin(shareImage: SharePlugin['shareImage'] = () => Promise.resolve()) {
  return { shareImage: vi.fn(shareImage) };
}

describe('NativeShare', () => {
  it('hands the picture, the text and the title to the plugin', async () => {
    const p = plugin();
    expect(await new NativeShare(p).shareImage(request)).toBe('shared');
    expect(p.shareImage).toHaveBeenCalledExactlyOnceWith({
      png: 'iVBORw==',
      text: 'My tower',
      title: 'Tippy Treats',
    });
  });

  it('fails without an exception when the plugin rejects, throws or is missing', async () => {
    const rejects = plugin(() => Promise.reject(new Error('"TippyShare" is not implemented')));
    expect(await new NativeShare(rejects).shareImage(request)).toBe('failed');
    const throws = plugin(() => {
      throw new Error('no bridge');
    });
    expect(await new NativeShare(throws).shareImage(request)).toBe('failed');
  });

  it('answers only when the player is back from the sheet, so a second tap opens nothing', async () => {
    let close: () => void = () => undefined;
    const p = plugin(() => new Promise<void>((resolve) => (close = resolve)));
    const answered = vi.fn();
    const sharing = new NativeShare(p).shareImage(request).then(answered);
    await vi.waitFor(() => expect(p.shareImage).toHaveBeenCalledTimes(1));
    expect(answered).not.toHaveBeenCalled();
    close();
    await sharing;
    expect(answered).toHaveBeenCalledExactlyOnceWith('shared');
  });
});

describe('pickShare', () => {
  it('takes the plugin on Android only', () => {
    const make = vi.fn(() => plugin());
    expect(pickShare('android', make)).toBeInstanceOf(NativeShare);
    expect(make).toHaveBeenCalledTimes(1);
    expect(pickShare('ios', make)).toBeInstanceOf(WebShare);
    expect(pickShare('web', make)).toBeInstanceOf(WebShare);
    expect(make).toHaveBeenCalledTimes(1);
  });
});
