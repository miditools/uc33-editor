import { useEffect } from 'react';
import { useEditorStore, type SectionId } from '../store/editorStore';
import { Header } from './Header';
import { DevicePanel } from './DevicePanel';
import { ControllerEditor } from './ControllerEditor';
import { ButtonEditor } from './ButtonEditor';
import { GlobalSettings } from './GlobalSettings';
import { PresetManager } from './PresetManager';
import { MidiMonitor } from './MidiMonitor';

const NAV: { id: SectionId; label: string; icon: JSX.Element }[] = [
  {
    id: 'device',
    label: 'Device',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="8" cy="8" r="2.5" />
        <rect x="14" y="4" width="2" height="14" rx="1" fill="currentColor" stroke="none" />
        <rect x="18.5" y="4" width="2" height="14" rx="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'presets',
    label: 'Presets',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="4" y="4" width="16" height="4" rx="1" />
        <rect x="4" y="10" width="16" height="4" rx="1" />
        <rect x="4" y="16" width="16" height="4" rx="1" />
      </svg>
    ),
  },
  {
    id: 'global',
    label: 'Global',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="8" />
        <path d="M2 12h20M12 4c2.5 2.2 2.5 13.8 0 16M12 4c-2.5 2.2-2.5 13.8 0 16" />
      </svg>
    ),
  },
  {
    id: 'monitor',
    label: 'Monitor',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 12h4l2 6 4-14 2 8h6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

function Toast() {
  const toast = useEditorStore((s) => s.toast);
  const setToast = useEditorStore((s) => s.setToast);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast, setToast]);

  if (!toast) return null;
  return (
    <div
      className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-accent/40 bg-base-700/95 px-4 py-2 text-sm text-slate-100 shadow-glow"
      role="status"
    >
      {toast}
    </div>
  );
}

function DeviceSection() {
  const selection = useEditorStore((s) => s.selection);
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
      <DevicePanel />
      <div>
        {selection?.kind === 'button' ? (
          <ButtonEditor id={selection.id} />
        ) : (
          <ControllerEditor id={selection?.id ?? 1} />
        )}
      </div>
    </div>
  );
}

export function Layout() {
  const section = useEditorStore((s) => s.section);
  const setSection = useEditorStore((s) => s.setSection);

  return (
    <div className="flex h-full flex-col">
      <Header />
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <nav className="flex w-16 flex-col items-center gap-1 border-r border-base-600 bg-base-800/40 py-4 sm:w-20">
          {NAV.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`flex w-14 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium transition ${
                  active
                    ? 'bg-accent/15 text-accent'
                    : 'text-slate-400 hover:bg-base-700 hover:text-slate-200'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Main */}
        <main className="min-w-0 flex-1 overflow-y-auto p-5">
          {section === 'device' && <DeviceSection />}
          {section === 'presets' && <PresetManager />}
          {section === 'global' && <GlobalSettings />}
          {section === 'monitor' && <MidiMonitor />}
        </main>
      </div>
      <Toast />
    </div>
  );
}
