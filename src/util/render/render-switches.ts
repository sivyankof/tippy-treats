import { PERF } from '../../data/debug/perf';
import { DEBUG_TOOLS } from '../build-kind';

export type PowerPreference = 'default' | 'high-performance' | 'low-power';

/** The switches of the canvas context; a missing field keeps the Phaser default. */
export interface RenderSwitches {
  /** Canvas antialiasing (`antialiasGL`). */
  antialias?: boolean;
  /** The stencil buffer (`stencil`). */
  stencil?: boolean;
  /** The power hint of the browser (`powerPreference`). */
  power?: PowerPreference;
}

/** What `render` of the Phaser game config takes. */
export interface RenderConfig {
  antialiasGL?: boolean;
  stencil?: boolean;
  powerPreference?: PowerPreference;
}

const POWER_BY_NAME: Readonly<Record<string, PowerPreference>> = PERF.render.powerNames;

function pickFlag(raw: string | null | undefined): boolean | undefined {
  if (raw === '1') return true;
  if (raw === '0') return false;
  return undefined;
}

function pickPower(raw: string | null | undefined): PowerPreference | undefined {
  return raw && Object.hasOwn(POWER_BY_NAME, raw) ? POWER_BY_NAME[raw] : undefined;
}

function pack(
  antialias: boolean | undefined,
  stencil: boolean | undefined,
  power: PowerPreference | undefined,
): RenderSwitches {
  const result: RenderSwitches = {};
  if (antialias !== undefined) result.antialias = antialias;
  if (stencil !== undefined) result.stencil = stencil;
  if (power !== undefined) result.power = power;
  return result;
}

/** Reads `&aa=0|1`, `&stencil=0|1` and `&power=default|high|low` of a query; unknown values are dropped. */
export function parseRenderSwitches(search: string): RenderSwitches {
  const params = new URLSearchParams(search);
  return pack(
    pickFlag(params.get('aa')),
    pickFlag(params.get('stencil')),
    pickPower(params.get('power')),
  );
}

/** The switches the menu stored (JSON of the same shape); anything unreadable is no choice. */
export function parseStoredSwitches(raw: string | null): RenderSwitches {
  if (raw === null) return {};
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const power = Object.values(POWER_BY_NAME).find((name) => name === value.power);
    return pack(
      typeof value.antialias === 'boolean' ? value.antialias : undefined,
      typeof value.stencil === 'boolean' ? value.stencil : undefined,
      power,
    );
  } catch {
    return {};
  }
}

/** The Phaser `render` block for these switches: only the chosen fields are set. */
export function renderConfigOf(switches: RenderSwitches): RenderConfig {
  const config: RenderConfig = {};
  if (switches.antialias !== undefined) config.antialiasGL = switches.antialias;
  if (switches.stencil !== undefined) config.stencil = switches.stencil;
  if (switches.power !== undefined) config.powerPreference = switches.power;
  return config;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The switches stored by the debug menu. */
export function readStoredRenderSwitches(): RenderSwitches {
  if (!DEBUG_TOOLS) return {};
  try {
    return parseStoredSwitches(storage()?.getItem(PERF.render.storageKey) ?? null);
  } catch {
    return {};
  }
}

export function storeRenderSwitches(switches: RenderSwitches): void {
  try {
    const store = storage();
    if (Object.keys(switches).length === 0) store?.removeItem(PERF.render.storageKey);
    else store?.setItem(PERF.render.storageKey, JSON.stringify(switches));
  } catch {
    // No storage: the choice is simply not kept.
  }
}

/**
 * The switches in force: the address over the stored choice of the menu. Only the dev server and the
 * internal build read them; the store build always has the Phaser defaults.
 */
export function readRenderSwitches(): RenderSwitches {
  if (!DEBUG_TOOLS) return {};
  return { ...readStoredRenderSwitches(), ...parseRenderSwitches(window.location.search) };
}

/** The address without the switches, so the stored choice of the menu is not overridden after the reload. */
export function withoutRenderSwitches(href: string): string {
  const url = new URL(href);
  for (const name of ['aa', 'stencil', 'power']) url.searchParams.delete(name);
  return url.toString();
}
