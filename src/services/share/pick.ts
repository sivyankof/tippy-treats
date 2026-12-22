import { NativeShare, type SharePlugin } from './native';
import type { ShareService } from './types';
import { WebShare } from './web';

/**
 * Android shares through the app's own plugin: its web view has no `navigator.share`. The web view
 * of iOS and the browsers share through the page.
 */
export function pickShare(platform: string, plugin: () => SharePlugin): ShareService {
  return platform === 'android' ? new NativeShare(plugin()) : new WebShare();
}
