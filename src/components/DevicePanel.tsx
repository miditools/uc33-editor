import { useMemo } from 'react';
import { useEditorStore, type Selection } from '../store/editorStore';
import type { AnyControl, ButtonConfig, ControllerConfig } from '../model/types';
import { isButton } from '../model/types';
import { describeConfig } from '../midi/protocols';

const ACCENT = '#00d4ff';
const ACCENT_PURPLE = '#7c3aed';

function indicatorFraction(c: ControllerConfig): number {
  const cfg = c.config;
  if (cfg.protocol === 'off') return 0;
  if (cfg.protocol === 'cc') return Math.min(1, cfg.controlNo / 127);
  if (cfg.protocol === 'cc14') return Math.min(1, cfg.controlNoMsb / 31);
  return 0.5;
}

function tooltip(c: AnyControl): string {
  const ch = c.channel === 0 ? 'Global' : isButton(c) && (c.config.protocol === 'mmc' || c.config.protocol === 'gm_sysex') ? `Dev ${c.channel}` : `Ch ${c.channel}`;
  return `${c.name}\n${describeConfig(c.config)}\n${ch}`;
}

interface RotaryProps {
  c: ControllerConfig;
  cx: number;
  cy: number;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
}

function Rotary({ c, cx, cy, selected, active, onSelect }: RotaryProps) {
  const r = 24;
  const frac = indicatorFraction(c);
  const angle = (-135 + frac * 270) * (Math.PI / 180);
  const ix = cx + Math.sin(angle) * (r - 5);
  const iy = cy - Math.cos(angle) * (r - 5);
  const off = c.config.protocol === 'off';

  return (
    <g className="cursor-pointer" onClick={onSelect}>
      <title>{tooltip(c)}</title>
      {active && <circle cx={cx} cy={cy} r={r + 6} fill={ACCENT} opacity={0.18} />}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#20203a"
        stroke={selected ? ACCENT : off ? '#3a3a55' : '#454568'}
        strokeWidth={selected ? 2.5 : 1.5}
        style={selected ? { filter: `drop-shadow(0 0 6px ${ACCENT})` } : undefined}
      />
      <circle cx={cx} cy={cy} r={r - 5} fill="none" stroke="#2c2c48" strokeWidth={1} />
      {!off && <line x1={cx} y1={cy} x2={ix} y2={iy} stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" />}
      <text x={cx} y={cy + r + 12} textAnchor="middle" fontSize={8} fill="#8a8ab0">
        {describeConfig(c.config)}
      </text>
    </g>
  );
}

interface FaderProps {
  c: ControllerConfig;
  x: number;
  top: number;
  height: number;
  selected: boolean;
  active: boolean;
  isMaster: boolean;
  onSelect: () => void;
}

function Fader({ c, x, top, height, selected, active, isMaster, onSelect }: FaderProps) {
  const frac = indicatorFraction(c) || 0.1;
  const capY = top + (1 - frac) * (height - 16);
  const off = c.config.protocol === 'off';

  return (
    <g className="cursor-pointer" onClick={onSelect}>
      <title>{tooltip(c)}</title>
      {active && <rect x={x - 10} y={top - 4} width={20} height={height + 8} rx={6} fill={ACCENT} opacity={0.18} />}
      <rect x={x - 3} y={top} width={6} height={height} rx={3} fill="#20203a" stroke="#2c2c48" />
      <rect
        x={x - 11}
        y={capY}
        width={22}
        height={14}
        rx={3}
        fill={off ? '#2c2c48' : isMaster ? ACCENT_PURPLE : '#3a3a5c'}
        stroke={selected ? ACCENT : '#454568'}
        strokeWidth={selected ? 2.5 : 1}
        style={selected ? { filter: `drop-shadow(0 0 6px ${ACCENT})` } : undefined}
      />
      <text x={x} y={top + height + 12} textAnchor="middle" fontSize={8} fill="#8a8ab0">
        {describeConfig(c.config)}
      </text>
    </g>
  );
}

interface BtnProps {
  b: ButtonConfig;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

function Btn({ b, x, y, w, h, label, selected, onSelect }: BtnProps) {
  const off = b.config.protocol === 'off';
  return (
    <g className="cursor-pointer" onClick={onSelect}>
      <title>{tooltip(b)}</title>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill={off ? '#20203a' : '#28283f'}
        stroke={selected ? ACCENT : '#454568'}
        strokeWidth={selected ? 2.5 : 1.2}
        style={selected ? { filter: `drop-shadow(0 0 6px ${ACCENT})` } : undefined}
      />
      <text x={x + w / 2} y={y + h / 2 - 1} textAnchor="middle" fontSize={10} fill="#c7c7e0">
        {label}
      </text>
      <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" fontSize={7.5} fill="#7a7aa0">
        {describeConfig(b.config)}
      </text>
    </g>
  );
}

const TRANSPORT_GLYPH = ['◀◀', '▶▶', '■', '▶'];

export function DevicePanel() {
  const preset = useEditorStore((s) => s.currentPreset());
  const selection = useEditorStore((s) => s.selection);
  const select = useEditorStore((s) => s.select);
  const activeIds = useEditorStore((s) => s.activeIds);

  const rotaries = useMemo(
    () => (preset?.controllers.filter((c) => c.type === 'rotary') ?? []) as ControllerConfig[],
    [preset],
  );
  const faders = useMemo(
    () => (preset?.controllers.filter((c) => c.type === 'fader') ?? []) as ControllerConfig[],
    [preset],
  );
  const buttons = useMemo(
    () => (preset?.controllers.filter((c) => c.type === 'button') ?? []) as ButtonConfig[],
    [preset],
  );

  if (!preset) return <div className="card text-slate-400">No preset selected.</div>;

  const isSel = (sel: Selection) => selection?.kind === sel.kind && selection.id === sel.id;

  const rotStartX = 60;
  const rotStepX = 64;
  const rotRowY = [72, 156, 240];
  const faderStartX = 56;
  const faderStepX = 58;
  const faderTop = 320;
  const faderHeight = 150;

  const btnW = 116;
  const btnH = 44;
  const btnStartX = 600;
  const btnGap = 54;

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">
          {preset.name}
          {preset.slot != null && (
            <span className="ml-2 text-xs font-normal text-slate-500">Slot {preset.slot}</span>
          )}
        </h2>
        <span className="text-xs text-slate-500">Click a control to edit it</span>
      </div>

      <div className="overflow-x-auto">
        <svg viewBox="0 0 880 500" className="min-w-[720px] w-full">
          <rect x={8} y={8} width={864} height={484} rx={18} fill="#191930" stroke="#2c2c48" />
          <rect x={572} y={30} width={2} height={440} fill="#2c2c48" />

          {rotaries.map((c, i) => {
            const row = Math.floor(i / 8);
            const col = i % 8;
            return (
              <Rotary
                key={c.id}
                c={c}
                cx={rotStartX + col * rotStepX}
                cy={rotRowY[row]}
                selected={isSel({ kind: 'controller', id: c.id })}
                active={activeIds.includes(c.id)}
                onSelect={() => select({ kind: 'controller', id: c.id })}
              />
            );
          })}

          {faders.map((c, i) => (
            <Fader
              key={c.id}
              c={c}
              x={faderStartX + i * faderStepX}
              top={faderTop}
              height={faderHeight}
              selected={isSel({ kind: 'controller', id: c.id })}
              active={activeIds.includes(c.id)}
              isMaster={i === faders.length - 1}
              onSelect={() => select({ kind: 'controller', id: c.id })}
            />
          ))}

          {buttons.map((b, i) => {
            let x: number;
            let y: number;
            let label: string;
            if (i < 4) {
              x = btnStartX + (i % 2) * (btnW + 16);
              y = 40 + Math.floor(i / 2) * btnGap;
              label = TRANSPORT_GLYPH[i];
            } else {
              const n = i - 4;
              x = btnStartX + (n % 2) * (btnW + 16);
              y = 40 + (2 + Math.floor(n / 2)) * btnGap;
              label = b.name || `Btn ${b.id}`;
            }
            return (
              <Btn
                key={b.id}
                b={b}
                x={x}
                y={y}
                w={btnW}
                h={btnH}
                label={label}
                selected={isSel({ kind: 'button', id: b.id })}
                onSelect={() => select({ kind: 'button', id: b.id })}
              />
            );
          })}

          <text x={40} y={296} fontSize={10} fill="#5a5a80">ROTARIES C01–C24</text>
          <text x={40} y={492} fontSize={10} fill="#5a5a80">FADERS F01–F09 (F09 master)</text>
          <text x={600} y={28} fontSize={10} fill="#5a5a80">BUTTONS</text>
        </svg>
      </div>
    </div>
  );
}
