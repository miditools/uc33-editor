// Protocol model helpers: dropdown option lists, per-protocol default configs,
// protocol -> UC-33 assign mapping, live-only detection, and short/long labels.

import type {
  ButtonProtocol,
  ButtonProtocolId,
  ContinuousProtocol,
  ContinuousProtocolId,
} from '../model/types';
import { mmcLabel, noteName } from './constants';

// ---- Dropdown option lists ----

export const CONTINUOUS_PROTOCOLS: { value: ContinuousProtocolId; label: string }[] = [
  { value: 'cc', label: 'CC (Control Change)' },
  { value: 'cc14', label: 'CC 14-bit (high-res)' },
  { value: 'nrpn', label: 'NRPN' },
  { value: 'rpn', label: 'RPN' },
  { value: 'pgm', label: 'Program (sweep)' },
  { value: 'pitchbend', label: 'Pitch Bend' },
  { value: 'aftertouch', label: 'Aftertouch (Channel Pressure)' },
  { value: 'channel_mode', label: 'Channel Mode' },
  { value: 'gm_sysex', label: 'GM / GM2 SysEx' },
  { value: 'off', label: 'Off' },
];

export const BUTTON_PROTOCOLS: { value: ButtonProtocolId; label: string }[] = [
  { value: 'cc', label: 'CC (on/off)' },
  { value: 'note', label: 'Note' },
  { value: 'pgm', label: 'Program (PGM)' },
  { value: 'bank_pgm', label: 'Bank + Program' },
  { value: 'nrpn', label: 'NRPN' },
  { value: 'rpn', label: 'RPN' },
  { value: 'mmc', label: 'MMC (transport)' },
  { value: 'mute_solo', label: 'Mute / Solo' },
  { value: 'channel_mode', label: 'Channel Mode' },
  { value: 'gm_sysex', label: 'GM2 SysEx' },
  { value: 'off', label: 'Off' },
];

const FULL_RANGE = { min: 0, max: 127 } as const;

// ---- Default config factories (used when switching protocol) ----

export function defaultContinuousConfig(protocol: ContinuousProtocolId): ContinuousProtocol {
  switch (protocol) {
    case 'cc':
      return { protocol: 'cc', controlNo: 74, range: { ...FULL_RANGE } };
    case 'cc14':
      return { protocol: 'cc14', controlNoMsb: 1, range: { ...FULL_RANGE } };
    case 'nrpn':
      return { protocol: 'nrpn', msb: 0, lsb: 0, range: { ...FULL_RANGE }, resolution: 'coarse' };
    case 'rpn':
      return { protocol: 'rpn', msb: 0, lsb: 0, range: { ...FULL_RANGE }, resolution: 'coarse' };
    case 'pgm':
      return { protocol: 'pgm', range: { min: 0, max: 127 } };
    case 'pitchbend':
      return { protocol: 'pitchbend' };
    case 'aftertouch':
      return { protocol: 'aftertouch' };
    case 'channel_mode':
      return { protocol: 'channel_mode', controlNo: 123 };
    case 'gm_sysex':
      return { protocol: 'gm_sysex', target: 'master_volume' };
    case 'off':
      return { protocol: 'off' };
  }
}

export function defaultButtonConfig(protocol: ButtonProtocolId): ButtonProtocol {
  switch (protocol) {
    case 'cc':
      return { protocol: 'cc', controlNo: 64, pressValue: 127, releaseValue: 0, mode: 'momentary' };
    case 'note':
      return { protocol: 'note', note: 60, velocityOn: 127, velocityOff: 0, mode: 'momentary' };
    case 'pgm':
      return { protocol: 'pgm', program: 0 };
    case 'bank_pgm':
      return { protocol: 'bank_pgm', program: 0, bankMsb: 0, bankLsb: 0 };
    case 'nrpn':
      return { protocol: 'nrpn', msb: 0, lsb: 0, value: 0 };
    case 'rpn':
      return { protocol: 'rpn', msb: 0, lsb: 0, value: 0 };
    case 'mmc':
      return { protocol: 'mmc', command: 2 };
    case 'mute_solo':
      return { protocol: 'mute_solo', action: 'mute', track: 1, map: 'cc', mode: 'toggle', controlNo: 0 };
    case 'channel_mode':
      return { protocol: 'channel_mode', controlNo: 123 };
    case 'gm_sysex':
      return { protocol: 'gm_sysex', target: 'reverb_type', value: 0 };
    case 'off':
      return { protocol: 'off' };
  }
}

// ---- protocol -> UC-33 assign (for hardware memory writes) ----

const GM_CONTINUOUS_ASSIGN: Record<string, number> = {
  master_volume: 136,
  master_pan: 137,
  master_coarse_tune: 138,
  master_fine_tune: 139,
  chorus_mod_rate: 140,
  chorus_mod_depth: 141,
  feedback: 142,
  reverb_send: 143,
};

const GM_BUTTON_ASSIGN: Record<string, number> = {
  reverb_type: 150,
  reverb_time: 151,
  chorus_type: 152,
};

/**
 * Convert a protocol config to the raw UC-33 assign value. Returns -1 for
 * configs that cannot be stored in hardware memory (live-only).
 */
export function protocolToAssign(config: ContinuousProtocol | ButtonProtocol): number {
  switch (config.protocol) {
    case 'cc':
      // Continuous cc uses the CC number directly; button cc (on/off) = 146.
      return 'pressValue' in config ? 146 : config.controlNo;
    case 'channel_mode':
      return config.controlNo;
    case 'aftertouch':
      return 131;
    case 'rpn':
      return 'resolution' in config && config.resolution === 'fine' ? 133 : 132;
    case 'nrpn':
      return 'resolution' in config && config.resolution === 'fine' ? 135 : 134;
    case 'gm_sysex':
      return 'value' in config
        ? (GM_BUTTON_ASSIGN[config.target] ?? 255)
        : (GM_CONTINUOUS_ASSIGN[config.target] ?? 255);
    case 'pitchbend':
      return 144;
    case 'pgm':
      // Button pgm -> stored as Program/Bank (145); continuous pgm sweep is live-only.
      return 'program' in config ? 145 : -1;
    case 'bank_pgm':
      return 145;
    case 'note':
      return config.mode === 'toggle' ? 148 : 147;
    case 'mmc':
      return 149;
    case 'mute_solo':
      return config.map === 'cc' ? 146 : config.mode === 'toggle' ? 148 : 147;
    case 'cc14':
      return -1; // UC-33 stores 7-bit only
    case 'off':
      return 255;
    default:
      return 255;
  }
}

/** Configs that can be sent live but not stored in UC-33 memory. */
export function isLiveOnly(config: ContinuousProtocol | ButtonProtocol): boolean {
  if (config.protocol === 'cc14') return true;
  if (config.protocol === 'pgm' && 'range' in config) return true; // continuous sweep
  return false;
}

// ---- Labels ----

const GM_SHORT: Record<string, string> = {
  master_volume: 'Volume',
  master_pan: 'Pan',
  master_coarse_tune: 'C.Tune',
  master_fine_tune: 'F.Tune',
  chorus_mod_rate: 'ChoRate',
  chorus_mod_depth: 'ChoDepth',
  feedback: 'Feedbk',
  reverb_send: 'RvbSend',
  reverb_type: 'RvbType',
  reverb_time: 'RvbTime',
  chorus_type: 'ChoType',
};

/** Compact label for the device map (e.g. "CC 7", "Note C4", "MMC Play"). */
export function describeConfig(config: ContinuousProtocol | ButtonProtocol): string {
  switch (config.protocol) {
    case 'cc':
      return `CC ${config.controlNo}`;
    case 'cc14':
      return `CC14 ${config.controlNoMsb}`;
    case 'nrpn':
      return `NRPN ${config.msb}:${config.lsb}`;
    case 'rpn':
      return `RPN ${config.msb}:${config.lsb}`;
    case 'pgm':
      return 'program' in config ? `PGM ${config.program}` : 'PGM sweep';
    case 'bank_pgm':
      return `Bank+PGM ${config.program}`;
    case 'pitchbend':
      return 'Bend';
    case 'aftertouch':
      return 'Aftertouch';
    case 'channel_mode':
      return `Mode ${config.controlNo}`;
    case 'gm_sysex':
      return GM_SHORT[config.target] ?? 'SysEx';
    case 'note':
      return `Note ${noteName(config.note)}`;
    case 'mmc':
      return `MMC ${mmcLabel(config.command)}`;
    case 'mute_solo':
      return `${config.action === 'mute' ? 'Mute' : 'Solo'} ${config.track}`;
    case 'off':
      return 'Off';
    default:
      return '—';
  }
}
