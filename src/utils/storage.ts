import { get, set, del, keys } from 'idb-keyval';
import type { Preset } from '../model/types';

// Storage abstraction. In "web" mode presets are persisted to IndexedDB via
// idb-keyval; in "local" mode presets live only in memory + JSON files. Both
// modes support JSON import/export (see utils/fileIO.ts).

export const isWebMode = import.meta.env.VITE_STORAGE_MODE === 'web';

const PREFIX = 'preset:';

export const storage = {
  mode: isWebMode ? ('web' as const) : ('local' as const),

  async savePreset(id: string, data: Preset): Promise<void> {
    if (isWebMode) {
      await set(`${PREFIX}${id}`, data);
    }
    // Local mode: nothing to persist here — the store holds presets in memory
    // and the user exports them to JSON files.
  },

  async loadPreset(id: string): Promise<Preset | null> {
    if (isWebMode) {
      return (await get<Preset>(`${PREFIX}${id}`)) ?? null;
    }
    return null;
  },

  async listPresets(): Promise<string[]> {
    if (isWebMode) {
      const allKeys = await keys();
      return allKeys
        .filter((k) => String(k).startsWith(PREFIX))
        .map((k) => String(k).replace(PREFIX, ''));
    }
    return [];
  },

  async loadAll(): Promise<Preset[]> {
    if (!isWebMode) return [];
    const ids = await this.listPresets();
    const loaded = await Promise.all(ids.map((id) => this.loadPreset(id)));
    return loaded.filter((p): p is Preset => p !== null);
  },

  async deletePreset(id: string): Promise<void> {
    if (isWebMode) {
      await del(`${PREFIX}${id}`);
    }
  },
};
