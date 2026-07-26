// Small helpers for the hex <-> decimal fields used throughout the editor.

export function toHex(value: number, pad = 2): string {
  const v = Math.max(0, Math.floor(value));
  return v.toString(16).toUpperCase().padStart(pad, '0');
}

export function fromHex(hex: string): number | null {
  const cleaned = hex.trim().replace(/^0x/i, '');
  if (cleaned === '' || !/^[0-9a-fA-F]+$/.test(cleaned)) return null;
  return parseInt(cleaned, 16);
}

export function bytesToHex(bytes: number[] | Uint8Array): string {
  return Array.from(bytes)
    .map((b) => toHex(b))
    .join(' ');
}

/** Clamp to the 7-bit MIDI data range. */
export function clamp7bit(value: number): number {
  return Math.max(0, Math.min(127, Math.floor(value)));
}

/** Clamp into an arbitrary inclusive range. */
export function clampRange(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
