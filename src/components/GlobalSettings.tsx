import { useEditorStore } from '../store/editorStore';
import { clampRange } from '../utils/hexToDecimal';

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-accent' : 'bg-base-500'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

export function GlobalSettings() {
  const preset = useEditorStore((s) => s.currentPreset());
  const updateGlobal = useEditorStore((s) => s.updateGlobal);
  const sendSnapshot = useEditorStore((s) => s.sendSnapshot);
  const sendMemoryDumpRequest = useEditorStore((s) => s.sendMemoryDumpRequest);
  const recallPreset = useEditorStore((s) => s.recallPreset);

  if (!preset) return <div className="card text-slate-400">No preset selected.</div>;
  const g = preset.globalSettings;
  const recallSlot = preset.slot ?? 1;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-slate-200">Global Settings</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label">Global MIDI Channel</label>
            <select
              className="input"
              value={g.globalChannel}
              onChange={(e) => updateGlobal({ globalChannel: Number(e.target.value) })}
            >
              {Array.from({ length: 16 }, (_, i) => i + 1).map((ch) => (
                <option key={ch} value={ch}>
                  Channel {ch}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              Used by any controller set to “Global”.
            </p>
          </div>

          <div>
            <label className="field-label">Device ID</label>
            <input
              type="number"
              min={0}
              max={127}
              className="input"
              value={g.deviceId}
              onChange={(e) => updateGlobal({ deviceId: clampRange(Number(e.target.value), 0, 127) })}
            />
            <p className="mt-1 text-[11px] text-slate-500">0–127. 127 = broadcast (all units).</p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-base-600 bg-base-900/40 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-slate-200">Draw Bar Mode</p>
            <p className="text-[11px] text-slate-500">
              Inverts fader travel for organ-style drawbar control.
            </p>
          </div>
          <Toggle checked={g.drawBarMode} onChange={(v) => updateGlobal({ drawBarMode: v })} />
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-semibold text-slate-200">Device Actions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button className="btn btn-accent" onClick={sendSnapshot}>
            Snap Shot — send all values
          </button>
          <button className="btn" onClick={sendMemoryDumpRequest}>
            Request Memory Dump
          </button>
          <button className="btn" onClick={() => recallPreset(recallSlot)}>
            Recall slot {recallSlot} from device
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Sends are best-effort using the documented SysEx envelope. Put the UC-33 in receive mode
          (not Edit mode) before sending.
        </p>
      </div>
    </div>
  );
}
