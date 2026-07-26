// Static reference tables for the UC-33: SysEx IDs, CC names/hints, MMC commands,
// GM/GM2 lookups, RPN presets and note names. Protocol <-> assign logic lives in
// protocols.ts; message construction in SysExBuilder.ts.

// Evolution / M-Audio manufacturer ID.
export const MANUFACTURER_ID = [0x00, 0x20, 0x6b] as const;
// Product identifier byte for the UC-33.
export const UC33_PRODUCT_ID = 0x03;

export const DEFAULT_DEVICE_ID = 0x7f; // 127 = broadcast, accepted by all units

// Names a UC-33 might appear under in the browser's MIDI port list.
export const UC33_NAME_HINTS = ['uc-33', 'uc33', 'evolution', 'usb audio device', 'usb midi'];

// ---- Controller counts (physical topology) ----
export const ROTARY_COUNT = 24; // 3 rows of 8
export const FADER_COUNT = 9; // F09 is master
export const BUTTON_COUNT = 14; // 4 transport + 10 numeric

// Id ranges within a preset's unified `controllers` array.
export const ROTARY_ID_START = 1; // 1..24
export const FADER_ID_START = 25; // 25..33
export const BUTTON_ID_START = 34; // 34..47

export const ASSIGN_OFF = 255;

// ---- Standard MIDI CC names (0-127) ----
const NAMED_CC: Record<number, string> = {
  0: 'Bank Select (MSB)',
  1: 'Modulation',
  2: 'Breath',
  4: 'Foot Controller',
  5: 'Portamento Time',
  6: 'Data Entry (MSB)',
  7: 'Channel Volume',
  8: 'Balance',
  10: 'Pan',
  11: 'Expression',
  12: 'Effect Control 1',
  13: 'Effect Control 2',
  32: 'Bank Select (LSB)',
  38: 'Data Entry (LSB)',
  64: 'Sustain Pedal',
  65: 'Portamento',
  66: 'Sostenuto',
  67: 'Soft Pedal',
  68: 'Legato Footswitch',
  69: 'Hold 2',
  70: 'Sound Variation',
  71: 'Resonance / Timbre',
  72: 'Release Time',
  73: 'Attack Time',
  74: 'Brightness / Cutoff',
  75: 'Decay Time',
  76: 'Vibrato Rate',
  77: 'Vibrato Depth',
  78: 'Vibrato Delay',
  84: 'Portamento Control',
  91: 'Reverb Send',
  92: 'Tremolo Depth',
  93: 'Chorus Send',
  94: 'Detune Depth',
  95: 'Phaser Depth',
  96: 'Data Increment',
  97: 'Data Decrement',
  98: 'NRPN (LSB)',
  99: 'NRPN (MSB)',
  100: 'RPN (LSB)',
  101: 'RPN (MSB)',
  120: 'All Sound Off',
  121: 'Reset All Controllers',
  122: 'Local Control On/Off',
  123: 'All Notes Off',
  124: 'Omni Mode Off',
  125: 'Omni Mode On',
  126: 'Mono Mode On',
  127: 'Poly Mode On',
};

export function ccName(cc: number): string {
  return NAMED_CC[cc] ?? `CC ${cc}`;
}

/** Common CC quick-pick hints for the CC editor. */
export const COMMON_CC: { value: number; label: string }[] = [
  1, 7, 10, 11, 64, 65, 66, 67, 71, 72, 73, 74, 91, 93, 94, 95,
].map((cc) => ({ value: cc, label: `${cc} — ${ccName(cc)}` }));

/** Channel Mode messages (CC 120-127). */
export const CHANNEL_MODE_MESSAGES: { value: number; label: string }[] = [
  120, 121, 122, 123, 124, 125, 126, 127,
].map((cc) => ({ value: cc, label: `${cc} — ${ccName(cc)}` }));

// ---- MMC commands (assign 149) ----
export const MMC_COMMANDS: { value: number; label: string }[] = [
  { value: 1, label: 'STOP' },
  { value: 2, label: 'PLAY' },
  { value: 3, label: 'DEFERRED PLAY' },
  { value: 4, label: 'FAST FORWARD' },
  { value: 5, label: 'REWIND' },
  { value: 6, label: 'RECORD STROBE' },
  { value: 7, label: 'RECORD EXIT' },
  { value: 8, label: 'RECORD PAUSE' },
  { value: 9, label: 'PAUSE' },
  { value: 10, label: 'EJECT' },
  { value: 11, label: 'CHASE' },
  { value: 12, label: 'COMMAND ERROR RESET' },
  { value: 13, label: 'MMC RESET' },
];

// Real MMC sub-ID#2 command bytes.
export const MMC_COMMAND_BYTES: Record<number, number> = {
  1: 0x01, 2: 0x02, 3: 0x03, 4: 0x04, 5: 0x05, 6: 0x06, 7: 0x07,
  8: 0x08, 9: 0x09, 10: 0x0a, 11: 0x0b, 12: 0x0c, 13: 0x0d,
};

export function mmcLabel(command: number): string {
  return MMC_COMMANDS.find((c) => c.value === command)?.label ?? `Cmd ${command}`;
}

// ---- Standard RPN presets ----
export const RPN_PRESETS: { msb: number; lsb: number; label: string }[] = [
  { msb: 0, lsb: 0, label: 'Pitch Bend Sensitivity' },
  { msb: 0, lsb: 1, label: 'Channel Fine Tuning' },
  { msb: 0, lsb: 2, label: 'Channel Coarse Tuning' },
  { msb: 0, lsb: 3, label: 'Tuning Program Select' },
  { msb: 0, lsb: 4, label: 'Tuning Bank Select' },
  { msb: 127, lsb: 127, label: 'RPN Null (reset)' },
];

// ---- GM2 reverb / chorus type tables ----
export const GM2_REVERB_TYPES: { value: number; label: string }[] = [
  { value: 0, label: 'Small Room' },
  { value: 1, label: 'Medium Room' },
  { value: 2, label: 'Large Room' },
  { value: 3, label: 'Medium Hall' },
  { value: 4, label: 'Large Hall' },
  { value: 8, label: 'Plate' },
];

export const GM2_CHORUS_TYPES: { value: number; label: string }[] = [
  { value: 0, label: 'Chorus 1' },
  { value: 1, label: 'Chorus 2' },
  { value: 2, label: 'Chorus 3' },
  { value: 3, label: 'Chorus 4' },
  { value: 4, label: 'FB Chorus' },
  { value: 5, label: 'Flanger' },
];

// ---- Note names ----
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** MIDI note number (0-127) to name, using the common C-1..G9 convention. */
export function noteName(note: number): string {
  const clamped = Math.max(0, Math.min(127, note));
  const name = NOTE_NAMES[clamped % 12];
  const octave = Math.floor(clamped / 12) - 1;
  return `${name}${octave}`;
}

// ---- General MIDI instruments (0-127) ----
export const GM_INSTRUMENTS: string[] = [
  'Acoustic Grand Piano', 'Bright Acoustic Piano', 'Electric Grand Piano', 'Honky-tonk Piano',
  'Electric Piano 1', 'Electric Piano 2', 'Harpsichord', 'Clavi',
  'Celesta', 'Glockenspiel', 'Music Box', 'Vibraphone',
  'Marimba', 'Xylophone', 'Tubular Bells', 'Dulcimer',
  'Drawbar Organ', 'Percussive Organ', 'Rock Organ', 'Church Organ',
  'Reed Organ', 'Accordion', 'Harmonica', 'Tango Accordion',
  'Acoustic Guitar (nylon)', 'Acoustic Guitar (steel)', 'Electric Guitar (jazz)', 'Electric Guitar (clean)',
  'Electric Guitar (muted)', 'Overdriven Guitar', 'Distortion Guitar', 'Guitar harmonics',
  'Acoustic Bass', 'Electric Bass (finger)', 'Electric Bass (pick)', 'Fretless Bass',
  'Slap Bass 1', 'Slap Bass 2', 'Synth Bass 1', 'Synth Bass 2',
  'Violin', 'Viola', 'Cello', 'Contrabass',
  'Tremolo Strings', 'Pizzicato Strings', 'Orchestral Harp', 'Timpani',
  'String Ensemble 1', 'String Ensemble 2', 'SynthStrings 1', 'SynthStrings 2',
  'Choir Aahs', 'Voice Oohs', 'Synth Voice', 'Orchestra Hit',
  'Trumpet', 'Trombone', 'Tuba', 'Muted Trumpet',
  'French Horn', 'Brass Section', 'SynthBrass 1', 'SynthBrass 2',
  'Soprano Sax', 'Alto Sax', 'Tenor Sax', 'Baritone Sax',
  'Oboe', 'English Horn', 'Bassoon', 'Clarinet',
  'Piccolo', 'Flute', 'Recorder', 'Pan Flute',
  'Blown Bottle', 'Shakuhachi', 'Whistle', 'Ocarina',
  'Lead 1 (square)', 'Lead 2 (sawtooth)', 'Lead 3 (calliope)', 'Lead 4 (chiff)',
  'Lead 5 (charang)', 'Lead 6 (voice)', 'Lead 7 (fifths)', 'Lead 8 (bass + lead)',
  'Pad 1 (new age)', 'Pad 2 (warm)', 'Pad 3 (polysynth)', 'Pad 4 (choir)',
  'Pad 5 (bowed)', 'Pad 6 (metallic)', 'Pad 7 (halo)', 'Pad 8 (sweep)',
  'FX 1 (rain)', 'FX 2 (soundtrack)', 'FX 3 (crystal)', 'FX 4 (atmosphere)',
  'FX 5 (brightness)', 'FX 6 (goblins)', 'FX 7 (echoes)', 'FX 8 (sci-fi)',
  'Sitar', 'Banjo', 'Shamisen', 'Koto',
  'Kalimba', 'Bag pipe', 'Fiddle', 'Shanai',
  'Tinkle Bell', 'Agogo', 'Steel Drums', 'Woodblock',
  'Taiko Drum', 'Melodic Tom', 'Synth Drum', 'Reverse Cymbal',
  'Guitar Fret Noise', 'Breath Noise', 'Seashore', 'Bird Tweet',
  'Telephone Ring', 'Helicopter', 'Applause', 'Gunshot',
];

export function gmInstrument(program: number): string {
  return GM_INSTRUMENTS[program] ?? `Program ${program}`;
}

// GM SysEx target labels (continuous).
export const GM_CONTINUOUS_TARGETS: { value: string; label: string }[] = [
  { value: 'master_volume', label: 'Master Volume' },
  { value: 'master_pan', label: 'Master Pan' },
  { value: 'master_coarse_tune', label: 'Master Coarse Tune' },
  { value: 'master_fine_tune', label: 'Master Fine Tune' },
  { value: 'chorus_mod_rate', label: 'Chorus Mod Rate' },
  { value: 'chorus_mod_depth', label: 'Chorus Mod Depth' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'reverb_send', label: 'Send to Reverb' },
];
