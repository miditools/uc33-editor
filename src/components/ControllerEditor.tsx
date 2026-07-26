import { useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import { isContinuous, type ContinuousProtocol, type ValueRange } from '../model/types';
import {
  CONTINUOUS_PROTOCOLS,
  defaultContinuousConfig,
  describeConfig,
  isLiveOnly,
} from '../midi/protocols';
import {
  CHANNEL_MODE_MESSAGES,
  COMMON_CC,
  GM_CONTINUOUS_TARGETS,
  RPN_PRESETS,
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

function RangeFields({
  range,
  onChange,
}: {
  range: ValueRange;
  onChange: (r: ValueRange) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Num label="Range min" value={range.min} onChange={(v) => onChange({ ...range, min: v })} />
      <Num label="Range max" value={range.max} onChange={(v) => onChange({ ...range, max: v })} />
    </div>
  );
}

function LiveBadge() {
  return (
    <span className="chip border-amber-400/50 text-amber-300" title="Works live via the editor, but is not stored in UC-33 memory">
      Live only
    </span>
  );
}

function ProtocolFields({
  config,
  set,
}: {
  config: ContinuousProtocol;
  set: (c: ContinuousProtocol) => void;
}) {
  switch (config.protocol) {
    case 'cc':
      return (
        <div className="space-y-3">
          <div>
            <label className="field-label">Control No. (0–127)</label>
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
                {COMMON_CC.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
          <RangeFields range={config.range ?? { min: 0, max: 127 }} onChange={(range) => set({ ...config, range })} />
        </div>
      );
    case 'cc14':
      return (
        <div className="space-y-3">
          <Num
            label="Control No. MSB (0–31)"
            min={0}
            max={31}
            value={config.controlNoMsb}
            onChange={(v) => set({ ...config, controlNoMsb: v })}
            hint={`LSB = MSB + 32 (CC ${config.controlNoMsb + 32})`}
          />
          <RangeFields range={config.range ?? { min: 0, max: 127 }} onChange={(range) => set({ ...config, range })} />
        </div>
      );
    case 'nrpn':
    case 'rpn': {
      const isRpn = config.protocol === 'rpn';
      return (
        <div className="space-y-3">
          {isRpn && (
            <div>
              <label className="field-label">Standard RPN</label>
              <select
                className="input"
                value={`${config.msb}:${config.lsb}`}
                onChange={(e) => {
                  const [msb, lsb] = e.target.value.split(':').map(Number);
                  set({ ...config, msb, lsb });
                }}
              >
                {RPN_PRESETS.map((r) => (
                  <option key={`${r.msb}:${r.lsb}`} value={`${r.msb}:${r.lsb}`}>{r.label}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Num label={isRpn ? 'MSB (CC101)' : 'MSB (CC99)'} value={config.msb} onChange={(v) => set({ ...config, msb: v })} />
            <Num label={isRpn ? 'LSB (CC100)' : 'LSB (CC98)'} value={config.lsb} onChange={(v) => set({ ...config, lsb: v })} />
          </div>
          <RangeFields range={config.range} onChange={(range) => set({ ...config, range })} />
          <div>
            <label className="field-label">Resolution</label>
            <select
              className="input"
              value={config.resolution}
              onChange={(e) => set({ ...config, resolution: e.target.value as 'coarse' | 'fine' })}
            >
              <option value="coarse">Coarse (CC6)</option>
              <option value="fine">Fine (CC6 + CC38)</option>
            </select>
          </div>
        </div>
      );
    }
    case 'pgm':
      return (
        <div className="space-y-2">
          <RangeFields range={config.range} onChange={(range) => set({ ...config, range })} />
          <p className="text-[11px] text-amber-300/80">Fader sweeps program numbers across the range.</p>
        </div>
      );
    case 'pitchbend':
      return <p className="text-xs text-slate-500">Full 14-bit pitch bend (0–16383, centre 8192). No extra fields.</p>;
    case 'aftertouch':
      return <p className="text-xs text-slate-500">Channel Pressure 0–127. No extra fields.</p>;
    case 'channel_mode':
      return (
        <div>
          <label className="field-label">Channel Mode Message</label>
          <select
            className="input"
            value={config.controlNo}
            onChange={(e) => set({ ...config, controlNo: Number(e.target.value) })}
          >
            {CHANNEL_MODE_MESSAGES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
      );
    case 'gm_sysex':
      return (
        <div>
          <label className="field-label">GM / GM2 Target</label>
          <select
            className="input"
            value={config.target}
            onChange={(e) => set({ ...config, target: e.target.value as typeof config.target })}
          >
            {GM_CONTINUOUS_TARGETS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      );
    case 'off':
      return <p className="text-xs text-slate-500">Controller disabled.</p>;
  }
}

export function ControllerEditor({ id }: { id: number }) {
  const preset = useEditorStore((s) => s.currentPreset());
  const setControlConfig = useEditorStore((s) => s.setControlConfig);
  const updateControlName = useEditorStore((s) => s.updateControlName);
  const updateControlChannel = useEditorStore((s) => s.updateControlChannel);
  const sendTest = useEditorStore((s) => s.sendControllerTest);
  const [testValue, setTestValue] = useState(64);

  const control = preset?.controllers.find((c) => c.id === id);
  if (!control || !isContinuous(control)) {
    return <div className="card text-slate-400">Select a fader or rotary from the device map.</div>;
  }

  const config = control.config;
  const off = config.protocol === 'off';

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">
          {control.type === 'fader' ? 'Fader' : 'Rotary'} · #{control.id}
        </h2>
        <div className="flex items-center gap-2">
          {isLiveOnly(config) && <LiveBadge />}
          <span className="chip">{describeConfig(config)}</span>
        </div>
      </div>

      <div>
        <label className="field-label">Name</label>
        <input
          className="input"
          value={control.name}
          placeholder={`${control.type} ${control.id}`}
          onChange={(e) => updateControlName(id, e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">Protocol</label>
          <select
            className="input"
            value={config.protocol}
            onChange={(e) => setControlConfig(id, defaultContinuousConfig(e.target.value as ContinuousProtocol['protocol']))}
          >
            {CONTINUOUS_PROTOCOLS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label">MIDI Channel</label>
          <select
            className="input"
            value={control.channel}
            onChange={(e) => updateControlChannel(id, Number(e.target.value))}
          >
            <option value={0}>Global</option>
            {Array.from({ length: 16 }, (_, i) => i + 1).map((ch) => (
              <option key={ch} value={ch}>Channel {ch}</option>
            ))}
          </select>
        </div>
      </div>

      <ProtocolFields config={config} set={(c) => setControlConfig(id, c)} />

      <div className="rounded-lg border border-base-600 bg-base-900/40 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="field-label !mb-0">Send test value</span>
          <span className="font-mono text-sm text-accent">{testValue}</span>
        </div>
        <input
          type="range"
          min={0}
          max={127}
          value={testValue}
          disabled={off}
          onChange={(e) => setTestValue(Number(e.target.value))}
          onMouseUp={() => sendTest(id, testValue)}
          onKeyUp={() => sendTest(id, testValue)}
          className="w-full accent-[#00d4ff] disabled:opacity-40"
        />
        <button className="btn btn-accent mt-2 w-full" disabled={off} onClick={() => sendTest(id, testValue)}>
          Send {testValue}
        </button>
      </div>
    </div>
  );
}
