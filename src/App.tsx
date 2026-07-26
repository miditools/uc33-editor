import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { useEditorStore } from './store/editorStore';
import { exportBank, exportPreset, importFromFile, pickFiles } from './utils/fileIO';

export default function App() {
  const init = useEditorStore((s) => s.init);
  const currentPreset = useEditorStore((s) => s.currentPreset);
  const presets = useEditorStore((s) => s.presets);
  const importPresets = useEditorStore((s) => s.importPresets);
  const setToast = useEditorStore((s) => s.setToast);

  useEffect(() => {
    void init();
  }, [init]);

  // Global keyboard shortcuts: Ctrl/Cmd+S save/export preset, +E export bank, +I import.
  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        const p = currentPreset();
        if (p) {
          exportPreset(p);
          setToast(`Exported "${p.name}"`);
        }
      } else if (key === 'e') {
        e.preventDefault();
        exportBank(presets);
        setToast('Exported bank');
      } else if (key === 'i') {
        e.preventDefault();
        const files = await pickFiles('.json,.syx', true);
        for (const file of files) {
          try {
            const res = await importFromFile(file);
            if (res.kind === 'preset') importPresets([res.preset]);
            else if (res.kind === 'bank') importPresets(res.presets);
            else setToast('Imported .syx — view raw bytes in the Monitor');
          } catch (err) {
            setToast(`Import failed: ${String(err)}`);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPreset, presets, importPresets, setToast]);

  return <Layout />;
}
