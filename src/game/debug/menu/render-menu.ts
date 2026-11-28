import {
  readRenderSwitches,
  storeRenderSwitches,
  withoutRenderSwitches,
  type PowerPreference,
  type RenderSwitches,
} from '../../../util/render/render-switches';

/** One option of a canvas switch: its label and the value it sets (`undefined` is the Phaser default). */
export interface SwitchOption<T> {
  label: string;
  value: T | undefined;
}

const FLAG_OPTIONS: ReadonlyArray<SwitchOption<boolean>> = [
  { label: 'default', value: undefined },
  { label: 'on', value: true },
  { label: 'off', value: false },
];

const POWER_OPTIONS: ReadonlyArray<SwitchOption<PowerPreference>> = [
  { label: 'default', value: undefined },
  { label: 'high', value: 'high-performance' },
  { label: 'low', value: 'low-power' },
];

/** The three canvas switches of the menu: `field` of the stored choice, its heading and options. */
export const RENDER_MENU_SWITCHES = [
  { field: 'antialias', heading: 'Canvas antialiasing (reloads)', options: FLAG_OPTIONS },
  { field: 'stencil', heading: 'Stencil buffer (reloads)', options: FLAG_OPTIONS },
  { field: 'power', heading: 'Power preference (reloads)', options: POWER_OPTIONS },
] as const;

/** The stored switches with one field set; `undefined` takes the field out. */
export function withRenderSwitch(
  switches: RenderSwitches,
  field: keyof RenderSwitches,
  value: boolean | PowerPreference | undefined,
): RenderSwitches {
  const next: Record<string, unknown> = { ...switches };
  if (value === undefined) delete next[field];
  else next[field] = value;
  return next as RenderSwitches;
}

/** The canvas is made once: the menu keeps the choice and reloads the page without the address switches. */
export function pickRenderSwitch(
  field: keyof RenderSwitches,
  value: boolean | PowerPreference | undefined,
): void {
  storeRenderSwitches(withRenderSwitch(readRenderSwitches(), field, value));
  window.location.assign(withoutRenderSwitches(window.location.href));
}
