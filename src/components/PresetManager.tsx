import { useMemo, useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import { PresetCard } from './PresetCard';
import {
  exportBank,
  exportBankSyx,
  importFromFile,
  pickFiles,
} from '../utils/fileIO';
import { storage } from '../utils/storage';

export function PresetManager() {
  const presets = useEditorStore((s) => s.presets);
  const addPreset = useEditorStore((s) => s.addPreset);
  const importPresets = useEditorStore((s) => s.importPresets);
  const setToast = useEditorStore((s) => s.setToast);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [presets, query]);

  async function handleImport() {
    const files = await pickFiles('.json,.syx', true);
    let imported = 0;
    for (const file of files) {
      try {
        const res = await importFromFile(file);
        if (res.kind === 'preset') {
          importPresets([res.preset]);
          imported += 1;
        } else if (res.kind === 'bank') {
          importPresets(res.presets);
          imported += res.presets.length;
        } else {
          setToast('Imported .syx bytes — inspect them in the Monitor tab.');
        }
      } catch (err) {
        setToast(`Import failed: ${String(err)}`);
      }
    }
    if (imported > 0) setToast(`Imported ${imported} preset(s)`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-200">
          Presets <span className="text-slate-500">({presets.length})</span>
        </h2>
        <span className="chip">{storage.mode === 'web' ? 'IndexedDB' : 'File-based'}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <input
            className="input !w-48 !py-1.5"
            placeholder="Search presets…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="btn !py-1.5" onClick={addPreset}>
            + New
          </button>
          <button className="btn !py-1.5" onClick={handleImport}>
            Import
          </button>
          <button className="btn !py-1.5" onClick={() => exportBank(presets)}>
            Export bank
          </button>
          <button className="btn !py-1.5" onClick={() => exportBankSyx(presets)}>
            Export .syx
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-slate-400">No presets match “{query}”.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <PresetCard key={p.id} preset={p} />
          ))}
        </div>
      )}
    </div>
  );
}
