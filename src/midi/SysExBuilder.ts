import type {
  ButtonConfig,
  ButtonProtocol,
  ContinuousProtocol,
  ControllerConfig,
  GlobalConfig,
  Preset,
  ValueRange,
} from '../model/types';
import { isButton, isContinuous } from '../model/types';
import { clamp7bit } from '../utils/hexToDecimal';
import { MANUFACTURER_ID, MMC_COMMAND_BYTES, UC33_PRODUCT_ID } from './constants';
import { protocolToAssign } from './protocols';

// Message construction. Standard channel-voice + universal SysEx are exact; the
// UC-33 proprietary preset frames use the documented envelope with an
// approximate (reverse-engineered) payload.

// ---- helpers ----

function resolveChannel0(channel: number, global: GlobalConfig): number {
  const ch = channel === 0 ? global.globalChannel : channel;
  return clamp7bit(ch - 1) & 0x0f;
}

/** Device ID for MMC / SysEx: a button's channel field, or the global default. */
function resolveDeviceId(channel: number, global: GlobalConfig): number {
  return clamp7bit(channel === 0 ? global.deviceId : channel);
}

function scale(v: number, range?: ValueRange): number {
  if (!range) return clamp7bit(v);
  const { min, max } = range;
  return clamp7bit(Math.round(min + (max - min) * (v / 127)));
}

function to14bit(v0to127: number): number {
  return Math.max(0, Math.min(16383, Math.round((v0to127 / 127) * 16383)));
}

// ---- primitive messages ----

export function ccMessage(ch: number, cc: number, value: number): number[] {
  return [0xb0 | (ch & 0x0f), clamp7bit(cc), clamp7bit(value)];
}
export function noteOnMessage(ch: number, note: number, vel: number): number[] {
  return [0x90 | (ch & 0x0f), clamp7bit(note), clamp7bit(vel)];
}
export function noteOffMessage(ch: number, note: number, vel: number): number[] {
  return [0x80 | (ch & 0x0f), clamp7bit(note), clamp7bit(vel)];
}
export function programChangeMessage(ch: number, program: number): number[] {
  return [0xc0 | (ch & 0x0f), clamp7bit(program)];
}
export function channelPressureMessage(ch: number, value: number): number[] {
  return [0xd0 | (ch & 0x0f), clamp7bit(value)];
}
export function pitchBendMessage(ch: number, value14: number): number[] {
  const v = Math.max(0, Math.min(16383, Math.floor(value14)));
  return [0xe0 | (ch & 0x0f), v & 0x7f, (v >> 7) & 0x7f];
}

function nrpnMessages(ch: number, msb: number, lsb: number, value14: number, fine: boolean): number[][] {
  const msgs = [ccMessage(ch, 99, msb), ccMessage(ch, 98, lsb), ccMessage(ch, 6, (value14 >> 7) & 0x7f)];
  if (fine) msgs.push(ccMessage(ch, 38, value14 & 0x7f));
  return msgs;
}
function rpnMessages(ch: number, msb: number, lsb: number, value14: number, fine: boolean): number[][] {
  const msgs = [ccMessage(ch, 101, msb), ccMessage(ch, 100, lsb), ccMessage(ch, 6, (value14 >> 7) & 0x7f)];
  if (fine) msgs.push(ccMessage(ch, 38, value14 & 0x7f));
  // RPN Null to deselect.
  msgs.push(ccMessage(ch, 101, 127), ccMessage(ch, 100, 127));
  return msgs;
}

// ---- universal SysEx ----

export function gmMasterVolume(deviceId: number, value14: number): number[] {
  const v = Math.max(0, Math.min(16383, value14));
  return [0xf0, 0x7f, clamp7bit(deviceId), 0x04, 0x01, v & 0x7f, (v >> 7) & 0x7f, 0xf7];
}
export function gmMasterPan(deviceId: number, value14: number): number[] {
  const v = Math.max(0, Math.min(16383, value14));
  return [0xf0, 0x7f, clamp7bit(deviceId), 0x04, 0x06, v & 0x7f, (v >> 7) & 0x7f, 0xf7];
}
export function gmMasterFineTune(deviceId: number, value14: number): number[] {
  const v = Math.max(0, Math.min(16383, value14));
  return [0xf0, 0x7f, clamp7bit(deviceId), 0x04, 0x03, v & 0x7f, (v >> 7) & 0x7f, 0xf7];
}
export function gmMasterCoarseTune(deviceId: number, value7: number): number[] {
  return [0xf0, 0x7f, clamp7bit(deviceId), 0x04, 0x04, 0x00, clamp7bit(value7), 0xf7];
}
export function mmcMessage(deviceId: number, command: number): number[] {
  const cmd = MMC_COMMAND_BYTES[command] ?? 0x01;
  return [0xf0, 0x7f, clamp7bit(deviceId), 0x06, cmd, 0xf7];
}

// ---- continuous controller -> messages (value is physical 0-127) ----

export function buildContinuousMessages(
  cfg: ControllerConfig,
  global: GlobalConfig,
  value: number,
): number[][] {
  const c = cfg.config;
  const ch = resolveChannel0(cfg.channel, global);
  const v = clamp7bit(value);

  switch (c.protocol) {
    case 'cc':
      return [ccMessage(ch, c.controlNo, scale(v, c.range))];
    case 'cc14': {
      const val14 = to14bit(scale(v, c.range));
      return [
        ccMessage(ch, c.controlNoMsb, (val14 >> 7) & 0x7f),
        ccMessage(ch, c.controlNoMsb + 32, val14 & 0x7f),
      ];
    }
    case 'nrpn': {
      const fine = c.resolution === 'fine';
      const val14 = fine ? to14bit(v) : scale(v, c.range) << 7;
      return nrpnMessages(ch, c.msb, c.lsb, val14, fine);
    }
    case 'rpn': {
      const fine = c.resolution === 'fine';
      const val14 = fine ? to14bit(v) : scale(v, c.range) << 7;
      return rpnMessages(ch, c.msb, c.lsb, val14, fine);
    }
    case 'pgm':
      return [programChangeMessage(ch, scale(v, c.range))];
    case 'pitchbend':
      return [pitchBendMessage(ch, to14bit(v))];
    case 'aftertouch':
      return [channelPressureMessage(ch, v)];
    case 'channel_mode':
      return [ccMessage(ch, c.controlNo, 0)];
    case 'gm_sysex':
      return [gmContinuousSysEx(c, global, v)];
    case 'off':
      return [];
  }
}

function gmContinuousSysEx(
  c: Extract<ContinuousProtocol, { protocol: 'gm_sysex' }>,
  global: GlobalConfig,
  v: number,
): number[] {
  const id = global.deviceId;
  switch (c.target) {
    case 'master_volume':
      return gmMasterVolume(id, to14bit(v));
    case 'master_pan':
      return gmMasterPan(id, to14bit(v));
    case 'master_fine_tune':
      return gmMasterFineTune(id, to14bit(v));
    case 'master_coarse_tune':
      return gmMasterCoarseTune(id, v);
    // GM2 chorus/reverb/feedback params: approximated with their CC equivalents
    // for audible live feedback (exact GM2 controller SysEx is device-specific).
    case 'reverb_send':
      return ccMessage(resolveChannel0(0, global), 91, v);
    case 'chorus_mod_rate':
    case 'chorus_mod_depth':
      return ccMessage(resolveChannel0(0, global), 93, v);
    case 'feedback':
      return ccMessage(resolveChannel0(0, global), 93, v);
    default:
      return ccMessage(resolveChannel0(0, global), 1, v);
  }
}

// ---- button -> messages ----

export function buildButtonMessages(
  cfg: ButtonConfig,
  global: GlobalConfig,
  pressed: boolean,
): number[][] {
  const c = cfg.config;
  const ch = resolveChannel0(cfg.channel, global);

  switch (c.protocol) {
    case 'cc':
      return [ccMessage(ch, c.controlNo, pressed ? c.pressValue : c.releaseValue)];
    case 'note':
      return pressed
        ? [noteOnMessage(ch, c.note, c.velocityOn)]
        : [noteOffMessage(ch, c.note, c.velocityOff)];
    case 'pgm':
      return pressed ? [programChangeMessage(ch, c.program)] : [];
    case 'bank_pgm':
      return pressed
        ? [ccMessage(ch, 0, c.bankMsb), ccMessage(ch, 32, c.bankLsb), programChangeMessage(ch, c.program)]
        : [];
    case 'nrpn':
      return pressed ? nrpnMessages(ch, c.msb, c.lsb, c.value << 7, false) : [];
    case 'rpn':
      return pressed ? rpnMessages(ch, c.msb, c.lsb, c.value << 7, false) : [];
    case 'mmc':
      return pressed ? [mmcMessage(resolveDeviceId(cfg.channel, global), c.command)] : [];
    case 'mute_solo':
      return buildMuteSolo(c, ch, pressed);
    case 'channel_mode':
      return pressed ? [ccMessage(ch, c.controlNo, 0)] : [];
    case 'gm_sysex':
      return pressed ? [gmButtonSysEx(c, global)] : [];
    case 'off':
      return [];
  }
}

function buildMuteSolo(
  c: Extract<ButtonProtocol, { protocol: 'mute_solo' }>,
  ch: number,
  pressed: boolean,
): number[][] {
  const vel = pressed ? 127 : 0;
  if (c.map === 'cc') {
    return [ccMessage(ch, c.controlNo ?? 0, vel)];
  }
  // Mackie Control (and HUI fallback): Solo = notes 8-15, Mute = notes 16-23.
  const base = c.action === 'solo' ? 8 : 16;
  const note = base + (c.track - 1);
  return [noteOnMessage(0, note, vel)];
}

function gmButtonSysEx(
  c: Extract<ButtonProtocol, { protocol: 'gm_sysex' }>,
  global: GlobalConfig,
): number[] {
  const id = clamp7bit(global.deviceId);
  // GM2 controller-destination SysEx (approximate frames).
  switch (c.target) {
    case 'reverb_type':
      return [0xf0, 0x7f, id, 0x04, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, clamp7bit(c.value), 0xf7];
    case 'reverb_time':
      return [0xf0, 0x7f, id, 0x04, 0x05, 0x01, 0x01, 0x01, 0x01, 0x02, clamp7bit(c.value), 0xf7];
    case 'chorus_type':
      return [0xf0, 0x7f, id, 0x04, 0x05, 0x01, 0x01, 0x01, 0x01, 0x03, clamp7bit(c.value), 0xf7];
    default:
      return [0xf0, 0x7f, id, 0x04, 0x05, 0xf7];
  }
}

// ---- Snapshot ----

export function buildSnapshot(preset: Preset): number[][] {
  const messages: number[][] = [];
  for (const control of preset.controllers) {
    if (control.config.protocol === 'off') continue;
    if (isContinuous(control)) {
      messages.push(...buildContinuousMessages(control, preset.globalSettings, 64));
    } else if (isButton(control)) {
      messages.push(...buildButtonMessages(control, preset.globalSettings, false));
    }
  }
  return messages;
}

// ---- UC-33 proprietary frames (envelope documented, payload approximate) ----

function uc33Frame(deviceId: number, command: number, payload: number[]): number[] {
  return [
    0xf0,
    ...MANUFACTURER_ID,
    UC33_PRODUCT_ID,
    clamp7bit(deviceId),
    clamp7bit(command),
    ...payload.map((b) => clamp7bit(b & 0x7f)),
    0xf7,
  ];
}

export const UC33_CMD = {
  MEMORY_DUMP_REQUEST: 0x01,
  SINGLE_PRESET_REQUEST: 0x02,
  SINGLE_PRESET_SEND: 0x03,
} as const;

export function memoryDumpRequest(deviceId: number): number[] {
  return uc33Frame(deviceId, UC33_CMD.MEMORY_DUMP_REQUEST, []);
}

export function singlePresetRequest(deviceId: number, slot: number): number[] {
  return uc33Frame(deviceId, UC33_CMD.SINGLE_PRESET_REQUEST, [clamp7bit(slot)]);
}

/** Approximate protocol-agnostic packing of a config's three data bytes. */
function packConfigData(config: ContinuousProtocol | ButtonProtocol): [number, number, number] {
  const c = config;
  switch (c.protocol) {
    case 'cc':
      return 'pressValue' in c
        ? [c.controlNo, c.pressValue, c.releaseValue]
        : [c.controlNo, c.range?.min ?? 0, c.range?.max ?? 127];
    case 'cc14':
      return [c.controlNoMsb, c.range?.min ?? 0, c.range?.max ?? 127];
    case 'nrpn':
    case 'rpn':
      return 'value' in c ? [c.msb, c.lsb, c.value] : [c.msb, c.lsb, c.resolution === 'fine' ? 1 : 0];
    case 'pgm':
      return 'program' in c ? [c.program, 0, 0] : [c.range.min, c.range.max, 0];
    case 'bank_pgm':
      return [c.program, c.bankLsb, c.bankMsb];
    case 'channel_mode':
      return [c.controlNo, 0, 0];
    case 'note':
      return [c.note, c.velocityOn, c.velocityOff];
    case 'mmc':
      return [c.command, 0, 0];
    case 'mute_solo':
      return [c.track, c.action === 'solo' ? 1 : 0, c.controlNo ?? 0];
    case 'gm_sysex':
      return 'value' in c ? [c.value, 0, 0] : [0, 0, 0];
    default:
      return [0, 0, 0];
  }
}

/**
 * Encode a preset into a single UC-33 send frame. Live-only configs are stored
 * as Off (255). Approximate — refine against a captured hardware dump.
 */
export function encodePreset(preset: Preset, slot?: number): number[] {
  const targetSlot = slot ?? preset.slot ?? 1;
  const payload: number[] = [clamp7bit(targetSlot)];

  payload.push(
    clamp7bit(preset.globalSettings.globalChannel),
    clamp7bit(preset.globalSettings.deviceId),
    preset.globalSettings.drawBarMode ? 1 : 0,
  );

  for (const control of preset.controllers) {
    let assign = protocolToAssign(control.config);
    if (assign < 0) assign = 255; // live-only -> Off in hardware
    const [d1, d2, d3] = packConfigData(control.config);
    payload.push(assign & 0x7f, (assign >> 7) & 0x7f, clamp7bit(control.channel), d1, d2, d3);
  }

  return uc33Frame(preset.globalSettings.deviceId, UC33_CMD.SINGLE_PRESET_SEND, payload);
}
