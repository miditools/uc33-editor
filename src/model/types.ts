// Core data model for the UC-33 editor (v1.01 — protocol-oriented).
//
// Each control stores a `config` discriminated union keyed by `protocol`, not a
// raw `assign` number. The raw UC-33 `assign` (0-152, 255) is derived only when
// writing to hardware memory — see midi/protocols.ts `protocolToAssign`.

export type ControllerType = 'fader' | 'rotary' | 'button';

/** Scale a control's physical 0-127 travel into a user range. */
export interface ValueRange {
  min: number; // output at the low end (0-127)
  max: number; // output at the high end (0-127)
}

export type ButtonMode = 'momentary' | 'toggle';

/** GM / GM2 SysEx targets for continuous controllers. */
export type GmContinuousTarget =
  | 'master_volume'
  | 'master_pan'
  | 'master_coarse_tune'
  | 'master_fine_tune'
  | 'chorus_mod_rate'
  | 'chorus_mod_depth'
  | 'feedback'
  | 'reverb_send';

/** GM2 SysEx targets for buttons (fixed value on press). */
export type GmButtonTarget = 'reverb_type' | 'reverb_time' | 'chorus_type';

export type Resolution = 'coarse' | 'fine';

// ---- Continuous controllers (faders & rotaries) ----

export type ContinuousProtocol =
  | { protocol: 'cc'; controlNo: number; range?: ValueRange }
  | { protocol: 'cc14'; controlNoMsb: number; range?: ValueRange }
  | { protocol: 'nrpn'; msb: number; lsb: number; range: ValueRange; resolution: Resolution }
  | { protocol: 'rpn'; msb: number; lsb: number; range: ValueRange; resolution: Resolution }
  | { protocol: 'pgm'; range: ValueRange }
  | { protocol: 'pitchbend' }
  | { protocol: 'aftertouch' }
  | { protocol: 'channel_mode'; controlNo: number }
  | { protocol: 'gm_sysex'; target: GmContinuousTarget }
  | { protocol: 'off' };

export type ContinuousProtocolId = ContinuousProtocol['protocol'];

export interface ControllerConfig {
  id: number; // 1-33 (rotaries 1-24, faders 25-33)
  type: 'fader' | 'rotary';
  name: string;
  channel: number; // 0 = Global, 1-16
  config: ContinuousProtocol;
}

// ---- Buttons ----

export type ButtonProtocol =
  | { protocol: 'cc'; controlNo: number; pressValue: number; releaseValue: number; mode: ButtonMode }
  | { protocol: 'note'; note: number; velocityOn: number; velocityOff: number; mode: ButtonMode }
  | { protocol: 'pgm'; program: number }
  | { protocol: 'bank_pgm'; program: number; bankMsb: number; bankLsb: number }
  | { protocol: 'nrpn'; msb: number; lsb: number; value: number }
  | { protocol: 'rpn'; msb: number; lsb: number; value: number }
  | { protocol: 'mmc'; command: number } // 1-13
  | {
      protocol: 'mute_solo';
      action: 'mute' | 'solo';
      track: number; // 1-8
      map: 'cc' | 'mackie' | 'hui';
      mode: ButtonMode;
      controlNo?: number; // used when map === 'cc'
    }
  | { protocol: 'channel_mode'; controlNo: number }
  | { protocol: 'gm_sysex'; target: GmButtonTarget; value: number }
  | { protocol: 'off' };

export type ButtonProtocolId = ButtonProtocol['protocol'];

export interface ButtonConfig {
  id: number; // 34-47 (14 buttons)
  type: 'button';
  name: string;
  channel: number; // 0 = Global, 1-16; or Device ID (0-127) for MMC/SysEx
  config: ButtonProtocol;
}

export type AnyControl = ControllerConfig | ButtonConfig;

export function isButton(c: AnyControl): c is ButtonConfig {
  return c.type === 'button';
}
export function isContinuous(c: AnyControl): c is ControllerConfig {
  return c.type === 'fader' || c.type === 'rotary';
}

// ---- Preset & global ----

export interface GlobalConfig {
  globalChannel: number; // 1-16
  deviceId: number; // 0-127 (127 = broadcast)
  drawBarMode: boolean;
}

export interface Preset {
  id: string;
  name: string;
  description: string;
  tags: string[];
  globalSettings: GlobalConfig;
  controllers: AnyControl[]; // 33 continuous + 14 buttons = 47
  slot?: number; // last hardware slot (1-33) this preset was stored to
  updatedAt: number;
}

export interface PresetBank {
  version: 2;
  kind: 'uc33-bank';
  exportedAt: number;
  presets: Preset[];
}

export interface PresetFile {
  version: 2;
  kind: 'uc33-preset';
  exportedAt: number;
  preset: Preset;
}

// ---- MIDI monitor ----

export type MidiDirection = 'in' | 'out';

export interface MidiLogEntry {
  id: number;
  timestamp: number;
  direction: MidiDirection;
  kind: string;
  summary: string;
  data: number[];
}

export type ConnectionStatus = 'searching' | 'connected' | 'disconnected';

export interface MidiPort {
  id: string;
  name: string;
}
