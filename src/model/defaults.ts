import type {
  AnyControl,
  ButtonConfig,
  ButtonProtocol,
  ContinuousProtocol,
  ControllerConfig,
  GlobalConfig,
  Preset,
} from './types';
import {
  BUTTON_ID_START,
  FADER_ID_START,
  ROTARY_ID_START,
} from '../midi/constants';

export function makeId(): string {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).toUpperCase();
}

export const DEFAULT_GLOBAL: GlobalConfig = {
  globalChannel: 1,
  deviceId: 127,
  drawBarMode: false,
};

// Terse protocol helpers (mirroring the spec examples).
const cc = (controlNo: number): ContinuousProtocol => ({ protocol: 'cc', controlNo });
const mmc = (command: number): ButtonProtocol => ({ protocol: 'mmc', command });

const TRANSPORT_NAMES = ['Rewind', 'Fast Forward', 'Stop', 'Play'];

/**
 * Build a full, blank set of 47 controls: 24 rotaries + 9 faders + 14 buttons.
 * Everything defaults to protocol `off` so the user assigns freely.
 */
export function makeEmptyControls(): AnyControl[] {
  const controls: AnyControl[] = [];

  for (let i = 0; i < 24; i++) {
    const id = ROTARY_ID_START + i;
    controls.push({
      id,
      type: 'rotary',
      name: `Rotary ${id}`,
      channel: 0,
      config: { protocol: 'off' },
    } satisfies ControllerConfig);
  }

  for (let i = 0; i < 9; i++) {
    const id = FADER_ID_START + i;
    const isMaster = i === 8;
    controls.push({
      id,
      type: 'fader',
      name: isMaster ? 'Master' : `Fader ${i + 1}`,
      channel: 0,
      config: { protocol: 'off' },
    } satisfies ControllerConfig);
  }

  for (let i = 0; i < 14; i++) {
    const id = BUTTON_ID_START + i;
    const name = i < 4 ? TRANSPORT_NAMES[i] : `Button ${i + 1}`;
    controls.push({
      id,
      type: 'button',
      name,
      channel: i < 4 ? 127 : 0,
      config: { protocol: 'off' },
    } satisfies ButtonConfig);
  }

  return controls;
}

export function createEmptyPreset(name = 'New Preset', description = 'Empty — customize freely'): Preset {
  return {
    id: makeId(),
    name,
    description,
    tags: ['User'],
    globalSettings: { ...DEFAULT_GLOBAL },
    controllers: makeEmptyControls(),
    updatedAt: Date.now(),
  };
}

// Overlay a list of defined controls onto a blank 47-control set (matched by id).
function withControls(defined: AnyControl[]): AnyControl[] {
  const byId = new Map<number, AnyControl>(makeEmptyControls().map((c) => [c.id, c]));
  for (const d of defined) byId.set(d.id, d);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

function fader(id: number, name: string, channel: number, config: ContinuousProtocol): ControllerConfig {
  return { id, type: 'fader', name, channel, config };
}
function rotary(id: number, name: string, channel: number, config: ContinuousProtocol): ControllerConfig {
  return { id, type: 'rotary', name, channel, config };
}
function button(id: number, name: string, channel: number, config: ButtonProtocol): ButtonConfig {
  return { id, type: 'button', name, channel, config };
}

const TRANSPORT: ButtonConfig[] = [
  button(34, 'Rewind', 127, mmc(5)),
  button(35, 'Fast Forward', 127, mmc(4)),
  button(36, 'Stop', 127, mmc(1)),
  button(37, 'Play', 127, mmc(2)),
];

// ── Ableton Live ──────────────────────────────────────────────────────────
const ABLETON: AnyControl[] = [
  // Rotaries top row (1-8): track pan (CC10)
  ...Array.from({ length: 8 }, (_, i) => rotary(1 + i, `Track ${i + 1} Pan`, i + 1, cc(10))),
  // Middle row (9-16): Send A (CC11)
  ...Array.from({ length: 8 }, (_, i) => rotary(9 + i, `Track ${i + 1} Send A`, i + 1, cc(11))),
  // Bottom row (17-24): free macros (CC12-19) on global channel
  ...Array.from({ length: 8 }, (_, i) => rotary(17 + i, `Macro ${i + 1}`, 0, cc(12 + i))),
  // Faders (25-33): track volume (CC7) on ch 1-8 + master on ch 9
  ...Array.from({ length: 8 }, (_, i) => fader(25 + i, `Track ${i + 1} Vol`, i + 1, cc(7))),
  fader(33, 'Master Vol', 9, cc(7)),
  ...TRANSPORT,
];

// ── Novation Circuit Tracks ───────────────────────────────────────────────
const CIRCUIT: AnyControl[] = [
  // Top row (1-8): Synth 1 macros 1-8, ch1, CC12-19
  ...Array.from({ length: 8 }, (_, i) => rotary(1 + i, `S1 Macro ${i + 1}`, 1, cc(12 + i))),
  // Middle row (9-16): Synth 2 macros 1-8, ch2, CC12-19
  ...Array.from({ length: 8 }, (_, i) => rotary(9 + i, `S2 Macro ${i + 1}`, 2, cc(12 + i))),
  // Bottom row (17-24): filter/resonance/attack/release
  rotary(17, 'S1 Filter', 1, cc(74)),
  rotary(18, 'S1 Resonance', 1, cc(71)),
  rotary(19, 'S2 Filter', 2, cc(74)),
  rotary(20, 'S2 Resonance', 2, cc(71)),
  rotary(21, 'S1 Attack', 1, cc(73)),
  rotary(22, 'S1 Release', 1, cc(72)),
  rotary(23, 'S2 Attack', 2, cc(73)),
  rotary(24, 'S2 Release', 2, cc(72)),
  // Faders (25-33)
  fader(25, 'Synth 1 Vol', 1, cc(7)),
  fader(26, 'Synth 2 Vol', 2, cc(7)),
  fader(27, 'S1 Mod', 1, cc(1)),
  fader(28, 'S2 Mod', 2, cc(1)),
  fader(29, 'S1 Expr', 1, cc(11)),
  fader(30, 'S2 Expr', 2, cc(11)),
  fader(31, 'Reverb Send', 1, cc(91)),
  fader(32, 'Delay Send', 1, cc(93)),
  fader(33, 'Master Vol', 0, cc(7)),
  ...TRANSPORT,
];

export function makeStarterPresets(): Preset[] {
  const now = Date.now();
  return [
    {
      id: makeId(),
      name: 'Ableton Live',
      description:
        'Mixer & device control. 9 faders = track volumes 1-8 + master; rotaries = pan, sends and macros; transport = MMC.',
      tags: ['DAW', 'Mixing'],
      globalSettings: { globalChannel: 1, deviceId: 127, drawBarMode: false },
      controllers: withControls(ABLETON),
      updatedAt: now,
    },
    {
      id: makeId(),
      name: 'Novation Circuit Tracks',
      description:
        'Control two Circuit Tracks synths over MIDI. Top/middle rotaries = 8 macros for Synth 1 (ch1) and Synth 2 (ch2). Bottom = filter/res/env. Faders = levels & sends.',
      tags: ['Synth', 'Hardware'],
      globalSettings: { globalChannel: 1, deviceId: 127, drawBarMode: false },
      controllers: withControls(CIRCUIT),
      updatedAt: now,
    },
    createEmptyPreset('User Preset 1'),
    createEmptyPreset('User Preset 2'),
    createEmptyPreset('User Preset 3'),
  ];
}
