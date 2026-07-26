import type { Preset, PresetBank, PresetFile } from '../model/types';
import { bytesToHex } from './hexToDecimal';
import { encodePreset } from '../midi/SysExBuilder';

// JSON / .syx import & export. Works in both storage modes.

function download(filename: string, content: string | Blob, mime: string): void {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function safeName(name: string): string {
  return name.replace(/[^a-z0-9-_]+/gi, '_').replace(/^_+|_+$/g, '') || 'preset';
}

// ---- Export ----

export function exportPreset(preset: Preset): void {
  const file: PresetFile = {
    version: 2,
    kind: 'uc33-preset',
    exportedAt: Date.now(),
    preset,
  };
  download(
    `${safeName(preset.name)}.uc33.json`,
    JSON.stringify(file, null, 2),
    'application/json',
  );
}

export function exportBank(presets: Preset[]): void {
  const bank: PresetBank = {
    version: 2,
    kind: 'uc33-bank',
    exportedAt: Date.now(),
    presets,
  };
  download(
    `uc33-bank-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(bank, null, 2),
    'application/json',
  );
}

/** Export a preset as a standard .syx file (binary SysEx). */
export function exportSyx(preset: Preset): void {
  const bytes = Uint8Array.from(encodePreset(preset));
  download(`${safeName(preset.name)}.syx`, new Blob([bytes]), 'application/octet-stream');
}

/** Export a whole bank as a concatenated .syx file. */
export function exportBankSyx(presets: Preset[]): void {
  const all: number[] = [];
  for (const p of presets) all.push(...encodePreset(p));
  const bytes = Uint8Array.from(all);
  download(
    `uc33-bank-${new Date().toISOString().slice(0, 10)}.syx`,
    new Blob([bytes]),
    'application/octet-stream',
  );
}

// ---- Import ----

export type ImportResult =
  | { kind: 'preset'; preset: Preset }
  | { kind: 'bank'; presets: Preset[] }
  | { kind: 'syx'; bytes: number[]; hex: string };

export async function importFromFile(file: File): Promise<ImportResult> {
  if (file.name.toLowerCase().endsWith('.syx')) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const bytes = Array.from(buf);
    return { kind: 'syx', bytes, hex: bytesToHex(bytes) };
  }

  const text = await file.text();
  const data = JSON.parse(text);

  if (data?.kind === 'uc33-bank' && Array.isArray(data.presets)) {
    return { kind: 'bank', presets: data.presets as Preset[] };
  }
  if (data?.kind === 'uc33-preset' && data.preset) {
    return { kind: 'preset', preset: data.preset as Preset };
  }
  // Tolerate a bare preset object.
  if (data?.controllers && data?.globalSettings) {
    return { kind: 'preset', preset: data as Preset };
  }
  throw new Error('Unrecognised file format.');
}

/** Open a file picker and resolve with the chosen files. */
export function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.click();
  });
}
