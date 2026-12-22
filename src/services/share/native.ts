import { toBase64 } from '../../util/encoding/base64';
import type { ShareOutcome, ShareRequest, ShareService } from './types';

/**
 * What the game needs of the app's own plugin `TippyShare`
 * (`android/app/src/main/java/app/tippytreats/game/TippySharePlugin.java`).
 */
export interface SharePlugin {
  /** Opens the share sheet with a PNG (base64) and a text; resolves when the player is back from it. */
  shareImage(options: { png: string; text: string; title: string }): Promise<void>;
}

/**
 * The share sheet of Android, whose web view has no `navigator.share`. Android does not say
 * reliably whether the player sent the picture, so a sheet that opened counts as `shared`. The
 * answer comes when the player is back: until then the button of the results screen waits.
 */
export class NativeShare implements ShareService {
  constructor(private readonly plugin: SharePlugin) {}

  async shareImage({ image, text, title }: ShareRequest): Promise<ShareOutcome> {
    try {
      // Through a Response: web views before Chrome 76 have no `Blob.arrayBuffer`.
      const bytes = new Uint8Array(await new Response(image).arrayBuffer());
      await this.plugin.shareImage({ png: toBase64(bytes), text, title });
      return 'shared';
    } catch {
      return 'failed';
    }
  }
}
