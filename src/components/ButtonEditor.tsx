import { useEditorStore } from '../store/editorStore';
import { isButton, type ButtonProtocol } from '../model/types';
import {
  BUTTON_PROTOCOLS,
  defaultButtonConfig,
  describeConfig,
  isLiveOnly,
} from '../midi/protocols';
import {
  CHANNEL_MODE_MESSAGES,
  COMMON_CC,
  GM2_CHORUS_TYPES,
  GM2_REVERB_TYPES,
  MMC_COMMANDS,
  noteName,
} from '../midi/constants';
import { clampRange } from '../utils/hexToDecimal';

function Num({
  label,
  value,
  onChange,
  min = 0,
  max = 127,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  hint?: string;
}) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        className="input"
        value={value}
        onChange={(e) => onChange(clampRange(Number(e.target.value), min, max))}
      />
      {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

function ModeField({ mode, onChange }: { mode: 'momentary' | 'toggle'; onChange: (m: 'momentary' | 'toggle') => void }) {
  return (
    <div>
      <label className="field-label">Mode</label>
      <select className="input" value={mode} onChange={(e) => onChange(e.target.value as 'momentary' | 'toggle')}>
        <option value="momentary">Momentary</option>
        <option value="toggle">Toggle</option>
      </select>
    </div>
  );
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const BLACK = [1, 3, 6, 8, 10];

function NoteKeyboard({ note, onPick }: { note: number; onPick: (n: number) => void }) {
  const octave = Math.floor(note / 12);
  const base = octave * 12;
  return (
    <div className="mt-2">
      <div className="relative h-20 w-full select-none">
        {WHITE.map((semi, i) => {
          const n = base + semi;
          const active = n === note;
          return (
            <button
              key={semi}
              onClick={() => onPick(n)}
              className={`absolute top-0 h-20 rounded-b border ${
                active ? 'border-accent bg-accent/25' : 'border-base-500 bg-base-700 hover:bg-base-600'
              }`}
              style={{ left: `${(i / 7) * 100}%`, width: `${100 / 7}%` }}
              title={noteName(n)}
            />
          );
        })}
        {BLACK.map((semi) => {
          const n = base + semi;
          const active = n === note;
          const whiteIndex = WHITE.filter((w) => w < semi).length;
          const left = (whiteIndex / 7) * 100 - 100 / 14 / 2 + 100 / 14;
          return (
            <button
              key={semi}
              onClick={() => onPick(n)}
              className={`absolute top-0 z-10 h-12 w-[7%] rounded-b border ${
                active ? 'border-accent bg-accent' : 'border-base-900 bg-base-900 hover:bg-black'
              }`}
              style={{ left: `${left}%` }}
              title={noteName(n)}
            />
          );
        })}
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
        <button className="btn !px-2 !py-0.5" onClick={() => onPick(Math.max(0, note - 12))}>– Oct</button>
        <span className="font-mono text-accent">{noteName(note)} ({note})</span>
        <button className="btn !px-2 !py-0.5" onClick={() => onPick(Math.min(127, note + 12))}>+ Oct</button>
      </div>
    </div>
  );
}

function ProtocolFields({ config, set }: { config: ButtonProtocol; set: (c: ButtonProtocol) => void }) {
  switch (config.protocol) {
    case 'cc':
      return (
        <div className="space-y-3">
          <div>
            <label className="field-label">Control No.</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={127}
                className="input"
                value={config.controlNo}
                onChange={(e) => set({ ...config, controlNo: clampRange(Number(e.target.value), 0, 127) })}
              />
              <select
                className="input !w-40"
                value={COMMON_CC.some((c) => c.value === config.controlNo) ? config.controlNo : ''}
                onChange={(e) => e.target.value && set({ ...config, controlNo: Number(e.target.value) })}
              >
                <option value="">Common…</option>
                {COMMON_CC.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Num label="Press Value" value={config.pressValue} onChange={(v) => set({ ...config, pressValue: v })} />
            <Num label="Release Value" value={config.releaseValue} onChange={(v) => set({ ...config, releaseValue: v })} />
          </div>
          <ModeField mode={config.mode} onChange={(mode) => set({ ...config, mode })} />
        </div>
      );
    case 'note':
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Num label="Note" value={config.note} onChange={(v) => set({ ...config, note: v })} hint={noteName(config.note)} />
            <Num label="Velocity On" value={config.velocityOn} onChange={(v) => set({ ...config, velocityOn: v })} />
            <Num label="Velocity Off" value={config.velocityOff} onChange={(v) => set({ ...config, velocityOff: v })} />
          </div>
          <NoteKeyboard note={config.note} onPick={(n) => set({ ...config, note: n })} />
          <ModeField mode={config.mode} onChange={(mode) => set({ ...config, mode })} />
        </div>
      );
    case 'pgm':
      return <Num label="Program (0–127)" value={config.program} onChange={(v) => set({ ...config, program: v })} />;
    case 'bank_pgm':
      return (
        <div className="grid grid-cols-3 gap-3">
          <Num label="Program" value={config.program} onChange={(v) => set({ ...config, program: v })} />
          <Num label="Bank MSB (CC0)" value={config.bankMsb} onChange={(v) => set({ ...config, bankMsb: v })} />
          <Num label="Bank LSB (CC32)" value={config.bankLsb} onChange={(v) => set({ ...config, bankLsb: v })} />
        </div>
      );
    case 'nrpn':
    case 'rpn':
      return (
        <div className="grid grid-cols-3 gap-3">
          <Num label={config.protocol === 'rpn' ? 'MSB (CC101)' : 'MSB (CC99)'} value={config.msb} onChange={(v) => set({ ...config, msb: v })} />
          <Num label={config.protocol === 'rpn' ? 'LSB (CC100)' : 'LSB (CC98)'} value={config.lsb} onChange={(v) => set({ ...config, lsb: v })} />
          <Num label="Value" value={config.value} onChange={(v) => set({ ...config, value: v })} />
        </div>
      );
    case 'mmc':
      return (
        <div>
          <label className="field-label">MMC Command</label>
          <select className="input" value={config.command} onChange={(e) => set({ ...config, command: Number(e.target.value) })}>
            {MMC_COMMANDS.map((c) => (<option key={c.value} value={c.value}>{c.value} — {c.label}</option>))}
          </select>
        </div>
      );
    case 'mute_solo':
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="field-label">Action</label>
              <select className="input" value={config.action} onChange={(e) => set({ ...config, action: e.target.value as 'mute' | 'solo' })}>
                <option value="mute">Mute</option>
                <option value="solo">Solo</option>
              </select>
            </div>
            <Num label="Track (1–8)" min={1} max={8} value={config.track} onChange={(v) => set({ ...config, track: v })} />
            <div>
              <label className="field-label">Mapping</label>
              <select className="input" value={config.map} onChange={(e) => set({ ...config, map: e.target.value as 'cc' | 'mackie' | 'hui' })}>
                <option value="cc">Generic CC</option>
                <option value="mackie">Mackie Control</option>
                <option value="hui">HUI (experimental)</option>
              </select>
            </div>
          </div>
          {config.map === 'cc' && (
            <Num label="Control No." value={config.controlNo ?? 0} onChange={(v) => set({ ...config, controlNo: v })} />
          )}
          <ModeField mode={config.mode} onChange={(mode) => set({ ...config, mode })} />
        </div>
      );
    case 'channel_mode':
      return (
        <div>
          <label className="field-label">Channel Mode Message</label>
          <select className="input" value={config.controlNo} onChange={(e) => set({ ...config, controlNo: Number(e.target.value) })}>
            {CHANNEL_MODE_MESSAGES.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
          </select>
        </div>
      );
    case 'gm_sysex': {
      const isType = config.target === 'reverb_type' || config.target === 'chorus_type';
      const typeOptions = config.target === 'chorus_type' ? GM2_CHORUS_TYPES : GM2_REVERB_TYPES;
      return (
        <div className="space-y-3">
          <div>
            <label className="field-label">GM2 Target</label>
            <select className="input" value={config.target} onChange={(e) => set({ ...config, target: e.target.value as typeof config.target })}>
              <option value="reverb_type">Reverb Type</option>
              <option value="reverb_time">Reverb Time</option>
              <option value="chorus_type">Chorus Type</option>
            </select>
          </div>
          {isType ? (
            <div>
              <label className="field-label">Value</label>
              <select className="input" value={config.value} onChange={(e) => set({ ...config, value: Number(e.target.value) })}>
                {typeOptions.map((t) => (<option key={t.value} value={t.value}>{t.value} — {t.label}</option>))}
              </select>
            </div>
          ) : (
            <Num label="Value" value={config.value} onChange={(v) => set({ ...config, value: v })} />
          )}
        </div>
      );
    }
    case 'off':
      return <p className="text-xs text-slate-500">Button disabled.</p>;
  }
}

export function ButtonEditor({ id }: { id: number }) {
  const preset = useEditorStore((s) => s.currentPreset());
  const setControlConfig = useEditorStore((s) => s.setControlConfig);
  const updateControlName = useEditorStore((s) => s.updateControlName);
  const updateControlChannel = useEditorStore((s) => s.updateControlChannel);
  const sendButtonTest = useEditorStore((s) => s.sendButtonTest);

  const control = preset?.controllers.find((c) => c.id === id);
  if (!control || !isButton(control)) {
    return <div className="card text-slate-400">Select a button from the device map.</div>;
  }

  const config = control.config;
  const off = config.protocol === 'off';
  const useDeviceId = config.protocol === 'mmc' || config.protocol === 'gm_sysex';

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">Button · #{control.id}</h2>
        <div className="flex items-center gap-2">
          {isLiveOnly(config) && (
            <span className="chip border-amber-400/50 text-amber-300">Live only</span>
          )}
          <span className="chip">{describeConfig(config)}</span>
        </div>
      </div>

      <div>
        <label className="field-label">Name</label>
        <input
          className="input"
          value={control.name}
          placeholder={`Button ${control.id}`}
          onChange={(e) => updateControlName(id, e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">Protocol</label>
          <select
            className="input"
            value={config.protocol}
            onChange={(e) => setControlConfig(id, defaultButtonConfig(e.target.value as ButtonProtocol['protocol']))}
          >
            {BUTTON_PROTOCOLS.map((p) => (<option key={p.value} value={p.value}>{p.label}</option>))}
          </select>
        </div>
        <div>
          <label className="field-label">{useDeviceId ? 'Device ID (0–127)' : 'MIDI Channel'}</label>
          {useDeviceId ? (
            <input
              type="number"
              min={0}
              max={127}
              className="input"
              value={control.channel}
              onChange={(e) => updateControlChannel(id, clampRange(Number(e.target.value), 0, 127))}
            />
          ) : (
            <select className="input" value={control.channel} onChange={(e) => updateControlChannel(id, Number(e.target.value))}>
              <option value={0}>Global</option>
              {Array.from({ length: 16 }, (_, i) => i + 1).map((ch) => (
                <option key={ch} value={ch}>Channel {ch}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <ProtocolFields config={config} set={(c) => setControlConfig(id, c)} />

      <div className="flex gap-2">
        <button className="btn btn-accent flex-1" disabled={off} onClick={() => sendButtonTest(id, true)}>Send Press</button>
        <button className="btn flex-1" disabled={off} onClick={() => sendButtonTest(id, false)}>Send Release</button>
      </div>
    </div>
  );
}
