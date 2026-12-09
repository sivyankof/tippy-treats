import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ Scenes: { Events: { SHUTDOWN: 'shutdown', UPDATE: 'update' } } }));

const duck = { held: false };
vi.mock('../audio/music-cues', () => ({ windowDuck: duck }));

const listeners = new Set<() => void>();
let decision: unknown = null;
const sync = {
  onStatus: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  homeDecision: () => decision,
};
vi.mock('./cloud-actions', () => ({ cloudSync: () => sync }));

const openFoundWindow = vi.fn();
vi.mock('../ui/menu/cloud/cloud-windows', () => ({
  openFoundWindow,
  openChoiceWindow: vi.fn(),
}));
vi.mock('../../state', () => ({ gameState: { data: {} } }));
vi.mock('../app/apply-settings', () => ({
  applySavedSettings: vi.fn(),
  notificationsAnyOn: vi.fn(),
}));
vi.mock('../app/ask-notif-permission', () => ({ askNotifPermission: vi.fn() }));
vi.mock('./cloud-summary', () => ({ summarize: () => ({}) }));

const { askLateCloud } = await import('./cloud-ask');

function scene(active = true) {
  const once = new Map<string, () => void>();
  const updates = new Set<() => void>();
  return {
    sys: { isActive: () => active },
    events: {
      once: (event: string, fn: () => void) => once.set(event, fn),
      on(_event: string, fn: () => void) {
        updates.add(fn);
        return this;
      },
      off(_event: string, fn: () => void) {
        updates.delete(fn);
        return this;
      },
    },
    shutdown: () => once.get('shutdown')?.(),
    frame: () => [...updates].forEach((fn) => fn()),
    watching: () => updates.size,
  };
}

function statusChanged(): void {
  for (const listener of [...listeners]) listener();
}

const found = { kind: 'found', copy: { save: {}, savedAt: 1 } };

describe('askLateCloud', () => {
  beforeEach(() => {
    listeners.clear();
    decision = null;
    duck.held = false;
    openFoundWindow.mockClear();
  });

  it('asks a decision that came later once, while Home is idle', () => {
    const home = scene();
    askLateCloud(home as never, () => true);
    statusChanged();
    expect(openFoundWindow).not.toHaveBeenCalled();
    decision = found;
    statusChanged();
    statusChanged();
    expect(openFoundWindow).toHaveBeenCalledTimes(1);
  });

  it('waits for the window that stands to close, then asks', () => {
    const home = scene();
    askLateCloud(home as never, () => true);
    decision = found;
    duck.held = true;
    statusChanged();
    home.frame();
    expect(openFoundWindow).not.toHaveBeenCalled();
    duck.held = false;
    home.frame();
    expect(openFoundWindow).toHaveBeenCalledTimes(1);
    expect(home.watching()).toBe(0);
  });

  it('does not ask while Home is leaving, nor a decision that is gone meanwhile', () => {
    let idle = false;
    const home = scene();
    askLateCloud(home as never, () => idle);
    decision = found;
    statusChanged();
    home.frame();
    idle = true;
    decision = null;
    home.frame();
    expect(openFoundWindow).not.toHaveBeenCalled();
    expect(home.watching()).toBe(0);
  });

  it('leaves a decision due at entry to the entry questions', () => {
    decision = found;
    const home = scene();
    askLateCloud(home as never, () => true);
    statusChanged();
    home.frame();
    expect(openFoundWindow).not.toHaveBeenCalled();
    expect(home.watching()).toBe(0);
  });

  it('stops listening when Home shuts down', () => {
    const home = scene();
    askLateCloud(home as never, () => true);
    decision = found;
    duck.held = true;
    statusChanged();
    home.shutdown();
    duck.held = false;
    statusChanged();
    home.frame();
    expect(openFoundWindow).not.toHaveBeenCalled();
    expect(listeners.size).toBe(0);
    expect(home.watching()).toBe(0);
  });
});
