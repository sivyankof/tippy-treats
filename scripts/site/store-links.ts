/**
 * Store links with campaigns: the App Store (App Analytics `pt`/`ct`) and Google Play (the install
 * referrer with UTM). The site buttons and the links for other places (`npm run store:links`) are
 * made here, so every link has one format.
 *
 *   npm run store:links -- [--out <file>]   the links for other places, Markdown (stdout by default)
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_STORE_ID, APP_STORE_PROVIDER, PLAY_PACKAGE, type SiteLang } from './site-content';

/** The store page itself, without a campaign (structured data). */
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
export const PLAY_URL = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;

/** An App Store link that App Analytics counts as campaign `campaign` (the form App Store Connect gives). */
export function appStoreCampaignLink(campaign: string): string {
  const query = `pt=${APP_STORE_PROVIDER}&ct=${encodeURIComponent(campaign)}&mt=8`;
  return `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?${query}`;
}

/** UTM fields of a Google Play install referrer (Play Console, acquisition by UTM). */
export interface PlayUtm {
  source: string;
  medium: string;
  campaign?: string;
}

/** A Google Play link whose install referrer carries `utm`; `lang` opens the page in that language. */
export function playCampaignLink(utm: PlayUtm, lang?: SiteLang): string {
  const fields: Array<[string, string | undefined]> = [
    ['utm_source', utm.source],
    ['utm_medium', utm.medium],
    ['utm_campaign', utm.campaign],
  ];
  const referrer = fields
    .filter((f): f is [string, string] => f[1] !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  const hl = lang ? `&hl=${lang}` : '';
  return `${PLAY_URL}${hl}&referrer=${encodeURIComponent(referrer)}`;
}

/** Links for places other than the site: a name, the App Store campaign and the Google Play UTM. */
export const OUTSIDE_LINKS: ReadonlyArray<{ name: string; appStore: string; play: PlayUtm }> = [
  { name: 'Telegram', appStore: 'telegram', play: { source: 'telegram', medium: 'social' } },
];

/** The Markdown list of `OUTSIDE_LINKS`. */
export function outsideLinksMarkdown(): string {
  const lines = [
    '# Tippy Treats: store links with campaigns',
    '',
    'Made by `npm run store:links` (scripts/site/store-links.ts). App Store: App Analytics → Campaigns; Google Play: Play Console → acquisition by UTM.',
  ];
  for (const link of OUTSIDE_LINKS) {
    lines.push(
      '',
      `## ${link.name}`,
      '',
      `App Store: ${appStoreCampaignLink(link.appStore)}`,
      '',
      `Google Play: ${playCampaignLink(link.play)}`,
    );
  }
  return `${lines.join('\n')}\n`;
}

function main(): void {
  const at = process.argv.indexOf('--out');
  const text = outsideLinksMarkdown();
  if (at < 0) {
    process.stdout.write(text);
    return;
  }
  const out = process.argv[at + 1];
  if (!out) throw new Error('--out needs a file');
  writeFileSync(resolve(out), text);
  console.log(`store:links: ${resolve(out)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
