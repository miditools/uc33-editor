import { create } from 'zustand';
import type {
  AnyControl,
  ButtonProtocol,
  ConnectionStatus,
  ContinuousProtocol,
  GlobalConfig,
  MidiLogEntry,
  MidiPort,
  Preset,
} from '../model/types';
import { isButton, isContinuous } from '../model/types';
import { createEmptyPreset, makeId, makeStarterPresets } from '../model/defaults';
import { storage } from '../utils/storage';
import { WebMidiManager, type MidiActivity } from '../midi/WebMidiManager';
import { describeMessage } from '../midi/SysExParser';
import {
  buildButtonMessages,
  buildContinuousMessages,
  buildSnapshot,
  encodePreset,
  memoryDumpRequest,
  singlePresetRequest,
} from '../midi/SysExBuilder';

export type SelectionKind = 'controller' | 'button';
export interface Selection {
  kind: SelectionKind;
  id: number;
}
export type SectionId = 'device' | 'presets' | 'global' | 'monitor';

interface EditorState {
  presets: Preset[];
  currentPresetId: string | null;
  selection: Selection | null;
  section: SectionId;

  status: ConnectionStatus;
  inputs: MidiPort[];
  outputs: MidiPort[];
  selectedInputId: string | null;
  selectedOutputId: string | null;
  midiSupported: boolean;

  log: MidiLogEntry[];
  activeIds: number[];

  toast: string | null;

  init: () => Promise<void>;
  connectMidi: () => Promise<void>;
  selectInput: (id: string) => void;
  selectOutput: (id: string) => void;

  setSection: (section: SectionId) => void;
  select: (sel: Selection | null) => void;
  currentPreset: () => Preset | undefined;
  currentControl: () => AnyControl | undefined;

  updateControlName: (id: number, name: string) => void;
  updateControlChannel: (id: number, channel: number) => void;
  setControlConfig: (id: number, config: ContinuousProtocol | ButtonProtocol) => void;
  updateGlobal: (patch: Partial<GlobalConfig>) => void;

  renamePreset: (id: string, name: string) => void;
  updatePresetMeta: (id: string, patch: Partial<Pick<Preset, 'name' | 'description' | 'tags'>>) => void;
  addPreset: () => void;
  copyPreset: (id: string) => void;
  deletePreset: (id: string) => void;
  selectPreset: (id: string) => void;
  importPresets: (presets: Preset[]) => void;

  sendControllerTest: (id: number, value: number) => void;
  sendButtonTest: (id: number, pressed: boolean) => void;
  sendSnapshot: () => void;
  sendMemoryDumpRequest: () => void;
  sendPresetToDevice: (id: string, slot: number) => void;
  recallPreset: (slot: number) => void;

  clearLog: () => void;
  setToast: (msg: string | null) => void;
}

let midi: WebMidiManager | null = null;
let logCounter = 0;
const MAX_LOG = 500;

export const useEditorStore = create<EditorState>((set, get) => {
  function patchCurrentPreset(mutate: (p: Preset) => Preset): void {
    const { currentPresetId, presets } = get();
    if (!currentPresetId) return;
    const next = presets.map((p) =>
      p.id === currentPresetId ? { ...mutate(p), updatedAt: Date.now() } : p,
    );
    set({ presets: next });
    const updated = next.find((p) => p.id === currentPresetId);
    if (updated) void storage.savePreset(updated.id, updated);
  }

  function patchControl(id: number, mutate: (c: AnyControl) => AnyControl): void {
    patchCurrentPreset((p) => ({
      ...p,
      controllers: p.controllers.map((c) => (c.id === id ? mutate(c) : c)),
    }));
  }

  function pushLog(direction: 'in' | 'out', data: number[]): void {
    const { kind, summary } = describeMessage(data);
    const entry: MidiLogEntry = {
      id: ++logCounter,
      timestamp: Date.now(),
      direction,
      kind,
      summary,
      data,
    };
    set((state) => ({ log: [entry, ...state.log].slice(0, MAX_LOG) }));
  }

  function flashActivity(activity: MidiActivity): void {
    const preset = get().currentPreset();
    if (!preset || activity.cc === undefined) return;
    const ids = preset.controllers
      .filter(
        (c) =>
          isContinuous(c) &&
          c.config.protocol === 'cc' &&
          c.config.controlNo === activity.cc &&
          (c.channel === 0 || c.channel === activity.channel),
      )
      .map((c) => c.id);
    if (ids.length === 0) return;

    set((state) => ({ activeIds: Array.from(new Set([...state.activeIds, ...ids])) }));
    window.setTimeout(() => {
      set((state) => ({ activeIds: state.activeIds.filter((x) => !ids.includes(x)) }));
    }, 350);
  }

  function sendAll(messages: number[][]): void {
    if (!midi) return;
    for (const m of messages) if (m.length) midi.send(m);
  }

  return {
    presets: [],
    currentPresetId: null,
    selection: null,
    section: 'device',

    status: 'disconnected',
    inputs: [],
    outputs: [],
    selectedInputId: null,
    selectedOutputId: null,
    midiSupported: typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator,

    log: [],
    activeIds: [],
    toast: null,

    async init() {
      let presets = await storage.loadAll();
      if (presets.length === 0) {
        presets = makeStarterPresets();
        await Promise.all(presets.map((p) => storage.savePreset(p.id, p)));
      }
      set({
        presets,
        currentPresetId: presets[0]?.id ?? null,
        selection: { kind: 'controller', id: 1 },
      });
      await get().connectMidi();
    },

    async connectMidi() {
      if (!midi) {
        midi = new WebMidiManager({
          onStatusChange: (status) => set({ status }),
          onPortsChange: (inputs, outputs) =>
            set((s) => ({
              inputs,
              outputs,
              selectedInputId: midi?.currentInputId ?? s.selectedInputId,
              selectedOutputId: midi?.currentOutputId ?? s.selectedOutputId,
            })),
          onIncoming: (data) => pushLog('in', data),
          onOutgoing: (data) => pushLog('out', data),
          onActivity: (activity) => flashActivity(activity),
          onError: (message) => set({ toast: message }),
        });
      }
      await midi.connect();
    },

    selectInput(id) {
      midi?.selectInput(id);
      set({ selectedInputId: id });
    },
    selectOutput(id) {
      midi?.selectOutput(id);
      set({ selectedOutputId: id });
    },

    setSection: (section) => set({ section }),
    select: (selection) => set({ selection }),
    currentPreset: () => {
      const { presets, currentPresetId } = get();
      return presets.find((p) => p.id === currentPresetId);
    },
    currentControl: () => {
      const { selection } = get();
      const preset = get().currentPreset();
      if (!selection || !preset) return undefined;
      return preset.controllers.find((c) => c.id === selection.id);
    },

    updateControlName(id, name) {
      patchControl(id, (c) => ({ ...c, name }));
    },
    updateControlChannel(id, channel) {
      patchControl(id, (c) => ({ ...c, channel }));
    },
    setControlConfig(id, config) {
      patchControl(id, (c) =>
        isButton(c)
          ? { ...c, config: config as ButtonProtocol }
          : { ...c, config: config as ContinuousProtocol },
      );
    },
    updateGlobal(patch) {
      patchCurrentPreset((p) => ({ ...p, globalSettings: { ...p.globalSettings, ...patch } }));
    },

    renamePreset(id, name) {
      set((state) => ({
        presets: state.presets.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)),
      }));
      const p = get().presets.find((x) => x.id === id);
      if (p) void storage.savePreset(p.id, p);
    },
    updatePresetMeta(id, patch) {
      set((state) => ({
        presets: state.presets.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)),
      }));
      const p = get().presets.find((x) => x.id === id);
      if (p) void storage.savePreset(p.id, p);
    },

    addPreset() {
      const preset = createEmptyPreset();
      set((s) => ({ presets: [...s.presets, preset], currentPresetId: preset.id }));
      void storage.savePreset(preset.id, preset);
    },
    copyPreset(id) {
      const src = get().presets.find((p) => p.id === id);
      if (!src) return;
      const copy: Preset = {
        ...structuredClone(src),
        id: makeId(),
        name: `${src.name} (copy)`,
        updatedAt: Date.now(),
      };
      set((s) => ({ presets: [...s.presets, copy], currentPresetId: copy.id }));
      void storage.savePreset(copy.id, copy);
    },
    deletePreset(id) {
      const { presets, currentPresetId } = get();
      const next = presets.filter((p) => p.id !== id);
      set({
        presets: next,
        currentPresetId: currentPresetId === id ? next[0]?.id ?? null : currentPresetId,
      });
      void storage.deletePreset(id);
    },
    selectPreset(id) {
      set({ currentPresetId: id, selection: { kind: 'controller', id: 1 } });
    },
    importPresets(incoming) {
      const added = incoming.map((p) => ({ ...p, id: makeId(), updatedAt: Date.now() }));
      set((s) => ({ presets: [...s.presets, ...added], toast: `Imported ${added.length} preset(s)` }));
      void Promise.all(added.map((p) => storage.savePreset(p.id, p)));
    },

    sendControllerTest(id, value) {
      const preset = get().currentPreset();
      const control = preset?.controllers.find((c) => c.id === id);
      if (!preset || !control || !isContinuous(control)) return;
      sendAll(buildContinuousMessages(control, preset.globalSettings, value));
    },
    sendButtonTest(id, pressed) {
      const preset = get().currentPreset();
      const control = preset?.controllers.find((c) => c.id === id);
      if (!preset || !control || !isButton(control)) return;
      sendAll(buildButtonMessages(control, preset.globalSettings, pressed));
    },
    sendSnapshot() {
      const preset = get().currentPreset();
      if (!preset) return;
      const messages = buildSnapshot(preset);
      sendAll(messages);
      set({ toast: `Snapshot sent (${messages.length} messages)` });
    },
    sendMemoryDumpRequest() {
      const preset = get().currentPreset();
      sendAll([memoryDumpRequest(preset?.globalSettings.deviceId ?? 127)]);
      set({ toast: 'Memory dump requested' });
    },
    sendPresetToDevice(id, slot) {
      const preset = get().presets.find((p) => p.id === id);
      if (!preset) return;
      sendAll([encodePreset(preset, slot)]);
      set((s) => ({
        presets: s.presets.map((p) => (p.id === id ? { ...p, slot } : p)),
        toast: `"${preset.name}" sent to slot ${slot}`,
      }));
      void storage.savePreset(preset.id, { ...preset, slot });
    },
    recallPreset(slot) {
      const preset = get().currentPreset();
      sendAll([singlePresetRequest(preset?.globalSettings.deviceId ?? 127, slot)]);
      set({ toast: `Recall requested for slot ${slot}` });
    },

    clearLog: () => set({ log: [] }),
    setToast: (toast) => set({ toast }),
  };
});
