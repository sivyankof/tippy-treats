import { describe, expect, it } from 'vitest';
import { APP_STORE_ID, APP_STORE_PROVIDER, PLAY_PACKAGE } from './site-content';
import { appStoreCampaignLink, outsideLinksMarkdown, playCampaignLink } from './store-links';

describe('store campaign links', () => {
  it('make the App Store link in the form App Store Connect gives', () => {
    expect(appStoreCampaignLink('telegram')).toBe(
      `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?pt=${APP_STORE_PROVIDER}&ct=telegram&mt=8`,
    );
  });

  it('put the UTM fields into the Google Play install referrer', () => {
    const url = new URL(playCampaignLink({ source: 'telegram', medium: 'social' }));
    expect(url.searchParams.get('id')).toBe(PLAY_PACKAGE);
    expect(url.searchParams.get('hl')).toBeNull();
    expect(url.searchParams.get('referrer')).toBe('utm_source=telegram&utm_medium=social');
    const site = new URL(
      playCampaignLink({ source: 'landing', medium: 'web', campaign: 'hero' }, 'ru'),
    );
    expect(site.searchParams.get('hl')).toBe('ru');
    expect(site.searchParams.get('referrer')).toBe(
      'utm_source=landing&utm_medium=web&utm_campaign=hero',
    );
  });

  it('list the Telegram links', () => {
    const md = outsideLinksMarkdown();
    expect(md).toContain(`App Store: ${appStoreCampaignLink('telegram')}`);
    expect(md).toContain(
      `Google Play: ${playCampaignLink({ source: 'telegram', medium: 'social' })}`,
    );
  });
});
