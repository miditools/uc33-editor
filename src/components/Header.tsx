import { useEditorStore } from '../store/editorStore';
import type { ConnectionStatus } from '../model/types';

const STATUS_META: Record<ConnectionStatus, { label: string; dot: string; text: string }> = {
  connected: { label: 'Connected', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  searching: { label: 'Searching…', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' },
  disconnected: { label: 'Disconnected', dot: 'bg-slate-500', text: 'text-slate-400' },
};

export function Header() {
  const status = useEditorStore((s) => s.status);
  const inputs = useEditorStore((s) => s.inputs);
  const outputs = useEditorStore((s) => s.outputs);
  const selectedInputId = useEditorStore((s) => s.selectedInputId);
  const selectedOutputId = useEditorStore((s) => s.selectedOutputId);
  const selectInput = useEditorStore((s) => s.selectInput);
  const selectOutput = useEditorStore((s) => s.selectOutput);
  const connectMidi = useEditorStore((s) => s.connectMidi);
  const midiSupported = useEditorStore((s) => s.midiSupported);

  const meta = STATUS_META[status];

  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-base-600 bg-base-800/60 px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-accent/30 to-accent-purple/30 ring-1 ring-accent/40">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-accent" fill="none">
            <circle cx="7" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
            <line x1="7" y1="5" x2="7" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="14" y="4" width="2.2" height="16" rx="1.1" fill="currentColor" />
            <rect x="19" y="4" width="2.2" height="16" rx="1.1" fill="currentColor" opacity="0.6" />
          </svg>
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-slate-100">UC-33 Editor</h1>
          <p className="text-[11px] text-slate-500">Evolution UC-33 / UC-33e</p>
        </div>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-3">
        <div className={`flex items-center gap-2 text-xs font-medium ${meta.text}`}>
          <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
          {meta.label}
        </div>

        {midiSupported ? (
          <>
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="hidden sm:inline">In</span>
              <select
                className="input !py-1.5 !w-40"
                value={selectedInputId ?? ''}
                onChange={(e) => selectInput(e.target.value)}
              >
                <option value="" disabled>
                  Select input…
                </option>
                {inputs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="hidden sm:inline">Out</span>
              <select
                className="input !py-1.5 !w-40"
                value={selectedOutputId ?? ''}
                onChange={(e) => selectOutput(e.target.value)}
              >
                <option value="" disabled>
                  Select output…
                </option>
                {outputs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn !py-1.5" onClick={() => void connectMidi()}>
              Rescan
            </button>
          </>
        ) : (
          <span className="text-xs text-red-300">Web MIDI not supported in this browser</span>
        )}
      </div>
    </header>
  );
}
