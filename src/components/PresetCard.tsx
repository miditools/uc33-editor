import { useState } from 'react';
import type { Preset } from '../model/types';
import { useEditorStore } from '../store/editorStore';
import { exportPreset, exportSyx } from '../utils/fileIO';

export function PresetCard({ preset }: { preset: Preset }) {
  const currentPresetId = useEditorStore((s) => s.currentPresetId);
  const selectPreset = useEditorStore((s) => s.selectPreset);
  const copyPreset = useEditorStore((s) => s.copyPreset);
  const deletePreset = useEditorStore((s) => s.deletePreset);
  const updatePresetMeta = useEditorStore((s) => s.updatePresetMeta);
  const sendPresetToDevice = useEditorStore((s) => s.sendPresetToDevice);
  const setSection = useEditorStore((s) => s.setSection);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(preset.name);
  const [description, setDescription] = useState(preset.description);
  const [tags, setTags] = useState(preset.tags.join(', '));
  const [slot, setSlot] = useState(preset.slot ?? 1);

  const active = preset.id === currentPresetId;

  function saveMeta() {
    updatePresetMeta(preset.id, {
      name: name.trim() || preset.name,
      description: description.trim(),
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setEditing(false);
  }

  function openInEditor() {
    selectPreset(preset.id);
    setSection('device');
  }

  return (
    <div className={`card transition ${active ? 'border-accent/60 shadow-glow' : 'hover:border-base-500'}`}>
      <div className="flex items-start justify-between gap-2">
        {editing ? (
          <input className="input !py-1" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        ) : (
          <h3 className="text-sm font-semibold text-slate-100">{preset.name}</h3>
        )}
        {active && <span className="chip border-accent/50 text-accent">Active</span>}
      </div>

      {editing ? (
        <div className="mt-3 space-y-2">
          <input className="input !py-1" placeholder="Description / use-case" value={description} onChange={(e) => setDescription(e.target.value)} />
          <input className="input !py-1" placeholder="Tags, comma separated" value={tags} onChange={(e) => setTags(e.target.value)} />
          <div className="flex gap-2">
            <button className="btn btn-accent flex-1 !py-1" onClick={saveMeta}>Save</button>
            <button className="btn flex-1 !py-1" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {preset.description && <p className="mt-2 text-xs text-slate-400">{preset.description}</p>}
          {preset.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {preset.tags.map((t) => (<span key={t} className="chip">{t}</span>))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button className="btn !px-2 !py-1 text-xs" onClick={openInEditor}>Edit</button>
            <button className="btn !px-2 !py-1 text-xs" onClick={() => setEditing(true)}>Rename</button>
            <button className="btn !px-2 !py-1 text-xs" onClick={() => copyPreset(preset.id)}>Copy</button>
            <button className="btn !px-2 !py-1 text-xs" onClick={() => exportPreset(preset)}>JSON</button>
            <button className="btn !px-2 !py-1 text-xs" onClick={() => exportSyx(preset)}>.syx</button>
            <button
              className="btn btn-danger !px-2 !py-1 text-xs"
              onClick={() => { if (confirm(`Delete preset "${preset.name}"?`)) deletePreset(preset.id); }}
            >
              Delete
            </button>
          </div>

          {/* Store to a hardware memory slot (1-33) */}
          <div className="mt-2 flex items-center gap-2 border-t border-base-700/60 pt-2">
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Store to slot</span>
            <select
              className="input !w-16 !py-1 text-xs"
              value={slot}
              onChange={(e) => setSlot(Number(e.target.value))}
            >
              {Array.from({ length: 33 }, (_, i) => i + 1).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button className="btn btn-accent !px-2 !py-1 text-xs" onClick={() => sendPresetToDevice(preset.id, slot)}>
              Send to UC-33
            </button>
          </div>
        </>
      )}
    </div>
  );
}
