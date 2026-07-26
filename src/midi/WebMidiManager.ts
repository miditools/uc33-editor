import type { ConnectionStatus, MidiPort } from '../model/types';
import { UC33_NAME_HINTS } from './constants';

export interface MidiActivity {
  /** CC number (or note number) that just moved, for panel highlighting. */
  cc?: number;
  channel: number;
  value: number;
  kind: 'cc' | 'note' | 'other';
}

export interface WebMidiCallbacks {
  onStatusChange?: (status: ConnectionStatus) => void;
  onPortsChange?: (inputs: MidiPort[], outputs: MidiPort[]) => void;
  onIncoming?: (data: number[]) => void;
  onOutgoing?: (data: number[]) => void;
  onActivity?: (activity: MidiActivity) => void;
  onError?: (message: string) => void;
}

function looksLikeUc33(name: string): boolean {
  const n = name.toLowerCase();
  return UC33_NAME_HINTS.some((hint) => n.includes(hint));
}

export class WebMidiManager {
  private access: MIDIAccess | null = null;
  private input: MIDIInput | null = null;
  private output: MIDIOutput | null = null;
  private cb: WebMidiCallbacks;

  constructor(callbacks: WebMidiCallbacks = {}) {
    this.cb = callbacks;
  }

  get supported(): boolean {
    return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;
  }

  get currentInputId(): string | null {
    return this.input?.id ?? null;
  }

  get currentOutputId(): string | null {
    return this.output?.id ?? null;
  }

  async connect(): Promise<void> {
    if (!this.supported) {
      this.cb.onError?.('Web MIDI API is not supported in this browser.');
      this.cb.onStatusChange?.('disconnected');
      return;
    }
    this.cb.onStatusChange?.('searching');
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: true });
    } catch (err) {
      this.cb.onError?.(
        `Could not access MIDI (SysEx permission may have been denied): ${String(err)}`,
      );
      this.cb.onStatusChange?.('disconnected');
      return;
    }

    this.access.onstatechange = () => this.refreshPorts();
    this.refreshPorts(true);
  }

  private refreshPorts(autoSelect = false): void {
    if (!this.access) return;

    const inputs: MidiPort[] = [];
    const outputs: MidiPort[] = [];

    this.access.inputs.forEach((port) =>
      inputs.push({ id: port.id, name: port.name ?? port.id }),
    );
    this.access.outputs.forEach((port) =>
      outputs.push({ id: port.id, name: port.name ?? port.id }),
    );

    this.cb.onPortsChange?.(inputs, outputs);

    // Drop selections whose ports have disappeared (hot-unplug).
    if (this.input && !this.access.inputs.has(this.input.id)) {
      this.input.onmidimessage = null;
      this.input = null;
    }
    if (this.output && !this.access.outputs.has(this.output.id)) {
      this.output = null;
    }

    if (autoSelect || (!this.input && !this.output)) {
      this.autoSelectUc33();
    }

    this.emitStatus();
  }

  private autoSelectUc33(): void {
    if (!this.access) return;

    if (!this.input) {
      for (const port of this.access.inputs.values()) {
        if (looksLikeUc33(port.name ?? '')) {
          this.selectInput(port.id);
          break;
        }
      }
    }
    if (!this.output) {
      for (const port of this.access.outputs.values()) {
        if (looksLikeUc33(port.name ?? '')) {
          this.selectOutput(port.id);
          break;
        }
      }
    }
  }

  private emitStatus(): void {
    const status: ConnectionStatus =
      this.input || this.output ? 'connected' : 'disconnected';
    this.cb.onStatusChange?.(status);
  }

  selectInput(id: string): void {
    if (!this.access) return;
    if (this.input) this.input.onmidimessage = null;
    const port = this.access.inputs.get(id) ?? null;
    this.input = port;
    if (port) {
      port.onmidimessage = (e: MIDIMessageEvent) => this.handleMessage(e);
    }
    this.emitStatus();
  }

  selectOutput(id: string): void {
    if (!this.access) return;
    this.output = this.access.outputs.get(id) ?? null;
    this.emitStatus();
  }

  private handleMessage(e: MIDIMessageEvent): void {
    if (!e.data) return;
    const data = Array.from(e.data);
    this.cb.onIncoming?.(data);

    const status = data[0] ?? 0;
    const type = status & 0xf0;
    const channel = (status & 0x0f) + 1;

    if (type === 0xb0) {
      this.cb.onActivity?.({ kind: 'cc', cc: data[1], channel, value: data[2] });
    } else if (type === 0x90 || type === 0x80) {
      this.cb.onActivity?.({
        kind: 'note',
        cc: data[1],
        channel,
        value: data[2] ?? 0,
      });
    }
  }

  /** Send a raw MIDI message (any status, including SysEx starting with 0xF0). */
  send(data: number[]): boolean {
    if (!this.output) {
      this.cb.onError?.('No MIDI output selected — cannot send.');
      return false;
    }
    try {
      this.output.send(data);
      this.cb.onOutgoing?.(data);
      return true;
    } catch (err) {
      this.cb.onError?.(`Failed to send MIDI message: ${String(err)}`);
      return false;
    }
  }

  disconnect(): void {
    if (this.input) this.input.onmidimessage = null;
    if (this.access) this.access.onstatechange = null;
    this.input = null;
    this.output = null;
    this.cb.onStatusChange?.('disconnected');
  }
}
