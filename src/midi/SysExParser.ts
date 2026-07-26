import { bytesToHex } from '../utils/hexToDecimal';
import { ccName, MANUFACTURER_ID, noteName, UC33_PRODUCT_ID } from './constants';
import { UC33_CMD } from './SysExBuilder';

export interface ParsedMessage {
  kind: string;
  summary: string;
}

/** Human-readable description of any incoming/outgoing MIDI message. */
export function describeMessage(data: number[]): ParsedMessage {
  if (data.length === 0) return { kind: 'Empty', summary: '(no data)' };

  const status = data[0];
  if (status === 0xf0) return describeSysEx(data);

  const type = status & 0xf0;
  const channel = (status & 0x0f) + 1;

  switch (type) {
    case 0x80:
      return { kind: 'Note Off', summary: `Ch ${channel}  ${noteName(data[1])} (${data[1]})  vel ${data[2]}` };
    case 0x90:
      return {
        kind: data[2] === 0 ? 'Note Off' : 'Note On',
        summary: `Ch ${channel}  ${noteName(data[1])} (${data[1]})  vel ${data[2]}`,
      };
    case 0xa0:
      return { kind: 'Poly Aftertouch', summary: `Ch ${channel}  ${noteName(data[1])}  ${data[2]}` };
    case 0xb0:
      return { kind: 'CC', summary: `Ch ${channel}  ${ccName(data[1])} (CC${data[1]}) = ${data[2]}` };
    case 0xc0:
      return { kind: 'Program Change', summary: `Ch ${channel}  program ${data[1]}` };
    case 0xd0:
      return { kind: 'Channel Pressure', summary: `Ch ${channel}  ${data[1]}` };
    case 0xe0: {
      const value = ((data[2] << 7) | data[1]) - 8192;
      return { kind: 'Pitch Bend', summary: `Ch ${channel}  ${value}` };
    }
    default:
      return { kind: 'Other', summary: bytesToHex(data) };
  }
}

function describeSysEx(data: number[]): ParsedMessage {
  if (data[1] === 0x7f || data[1] === 0x7e) {
    if (data[1] === 0x7f && data[3] === 0x06) {
      return { kind: 'SysEx (MMC)', summary: `MMC command 0x${data[4]?.toString(16)}` };
    }
    if (data[1] === 0x7f && data[3] === 0x04 && data[4] === 0x01) {
      const vol = (data[6] << 7) | data[5];
      return { kind: 'SysEx (GM)', summary: `Master Volume ${vol}` };
    }
    if (data[1] === 0x7f && data[3] === 0x04 && data[4] === 0x06) {
      const pan = (data[6] << 7) | data[5];
      return { kind: 'SysEx (GM2)', summary: `Master Pan ${pan}` };
    }
    return { kind: 'SysEx (Universal)', summary: bytesToHex(data) };
  }

  if (isUc33SysEx(data)) {
    const command = data[6];
    const label =
      command === UC33_CMD.MEMORY_DUMP_REQUEST
        ? 'Memory Dump'
        : command === UC33_CMD.SINGLE_PRESET_SEND
          ? 'Preset Data'
          : command === UC33_CMD.SINGLE_PRESET_REQUEST
            ? 'Preset Request'
            : `command 0x${command?.toString(16)}`;
    return { kind: 'SysEx (UC-33)', summary: `${label} — ${data.length} bytes` };
  }

  return { kind: 'SysEx', summary: `${bytesToHex(data.slice(0, 12))}${data.length > 12 ? ' …' : ''}` };
}

export function isUc33SysEx(data: number[]): boolean {
  return (
    data[0] === 0xf0 &&
    data[1] === MANUFACTURER_ID[0] &&
    data[2] === MANUFACTURER_ID[1] &&
    data[3] === MANUFACTURER_ID[2] &&
    data[4] === UC33_PRODUCT_ID
  );
}

export interface RawControlEntry {
  assign: number;
  channel: number;
  data: [number, number, number];
}

export interface ParsedPresetFrame {
  slot: number;
  globalChannel: number;
  deviceId: number;
  drawBarMode: boolean;
  controls: RawControlEntry[];
}

/**
 * Best-effort decode of a UC-33 single-preset frame into raw entries. Because
 * the on-wire layout is reverse-engineered, this feeds the "learn" workflow
 * rather than authoritatively reconstructing protocol configs.
 */
export function parsePresetFrame(data: number[], controlCount = 47): ParsedPresetFrame | null {
  if (!isUc33SysEx(data) || data[6] !== UC33_CMD.SINGLE_PRESET_SEND) return null;

  const payload = data.slice(7, data.length - 1);
  let p = 0;
  const slot = payload[p++] ?? 0;
  const globalChannel = payload[p++] ?? 1;
  const deviceId = payload[p++] ?? 127;
  const drawBarMode = (payload[p++] ?? 0) !== 0;

  const controls: RawControlEntry[] = [];
  for (let i = 0; i < controlCount; i++) {
    if (p + 6 > payload.length) break;
    const assign = payload[p++] | (payload[p++] << 7);
    const channel = payload[p++];
    const data3: [number, number, number] = [payload[p++], payload[p++], payload[p++]];
    controls.push({ assign, channel, data: data3 });
  }

  return { slot, globalChannel, deviceId, drawBarMode, controls };
}
