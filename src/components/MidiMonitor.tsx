import { useMemo, useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import { bytesToHex } from '../utils/hexToDecimal';
import type { MidiDirection } from '../model/types';

type DirFilter = 'all' | MidiDirection;

export function MidiMonitor() {
  const log = useEditorStore((s) => s.log);
  const clearLog = useEditorStore((s) => s.clearLog);

  const [dir, setDir] = useState<DirFilter>('all');
  const [kindFilter, setKindFilter] = useState('all');
  const [showHex, setShowHex] = useState(false);

  const kinds = useMemo(() => {
    const set = new Set<string>();
    log.forEach((e) => set.add(e.kind));
    return ['all', ...Array.from(set).sort()];
  }, [log]);

  const filtered = useMemo(
    () =>
      log.filter(
        (e) =>
          (dir === 'all' || e.direction === dir) &&
          (kindFilter === 'all' || e.kind === kindFilter),
      ),
    [log, dir, kindFilter],
  );

  return (
    <div className="flex h-full flex-col space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-200">MIDI Monitor</h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-md border border-base-500">
            {(['all', 'in', 'out'] as DirFilter[]).map((d) => (
              <button
                key={d}
                onClick={() => setDir(d)}
                className={`px-3 py-1.5 text-xs capitalize ${
                  dir === d ? 'bg-accent/20 text-accent' : 'bg-base-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <select className="input !w-40 !py-1.5" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k === 'all' ? 'All types' : k}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-400">
            <input type="checkbox" checked={showHex} onChange={(e) => setShowHex(e.target.checked)} />
            HEX
          </label>
          <button className="btn !py-1.5" onClick={clearLog}>
            Clear
          </button>
        </div>
      </div>

      <div className="card min-h-0 flex-1 overflow-y-auto p-0">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No messages yet. Move a control on the UC-33 or send a test value.
          </div>
        ) : (
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 bg-base-800 text-slate-500">
              <tr className="text-left">
                <th className="px-3 py-2 font-medium">Time</th>
                <th className="px-3 py-2 font-medium">Dir</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Message</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-t border-base-700/60 hover:bg-base-700/30">
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-slate-500">
                    {new Date(e.timestamp).toLocaleTimeString([], { hour12: false })}
                  </td>
                  <td className="px-3 py-1.5">
                    <span
                      className={`chip !px-1.5 !py-0 ${
                        e.direction === 'in'
                          ? 'border-emerald-500/40 text-emerald-300'
                          : 'border-accent/40 text-accent'
                      }`}
                    >
                      {e.direction === 'in' ? 'IN' : 'OUT'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-slate-300">{e.kind}</td>
                  <td className="px-3 py-1.5 font-mono text-slate-400">
                    {showHex ? bytesToHex(e.data) : e.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
