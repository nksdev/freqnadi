import { useRef, useState } from 'react';
import { Download, Link2, Play, Plus, Save, Trash2, Upload } from 'lucide-react';
import { clamp, encodeSharePayload, labelHz, validateMixImport } from '../../lib/audioLogic';
import { PRESETS, lookupPreset } from '../../lib/presets';
import { downloadJson } from '../../lib/storage';
import type { MixLayer, SavedMix, SoundType } from '../../lib/types';

interface MixerViewProps {
  layers: MixLayer[];
  savedMixes: SavedMix[];
  onAddLayer: (layer: Partial<MixLayer> & { type: SoundType }) => void;
  onRemoveLayer: (index: number) => void;
  onUpdateLayer: (index: number, field: 'f' | 'level' | 'pan', value: number) => void;
  onClearLayers: () => void;
  onPlayComposite: (seconds: number) => void;
  onExportWav: (seconds: number) => Promise<void>;
  onSaveMix: (name: string) => void;
  onLoadMix: (mix: SavedMix) => void;
  onDeleteMix: (index: number) => void;
  onImportMix: (layers: MixLayer[]) => void;
  onNotify: (msg: string) => void;
}

export function MixerView({
  layers,
  savedMixes,
  onAddLayer,
  onRemoveLayer,
  onUpdateLayer,
  onClearLayers,
  onPlayComposite,
  onExportWav,
  onSaveMix,
  onLoadMix,
  onDeleteMix,
  onImportMix,
  onNotify,
}: MixerViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESETS[0].id);
  const [minutes, setMinutes] = useState<string>('5');
  const [mixName, setMixName] = useState<string>('');
  const [exportingWav, setExportingWav] = useState<boolean>(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const mixerSeconds = () => {
    const n = Number(minutes);
    return clamp(Number.isFinite(n) && minutes !== '' ? n : 5, 0.1, 30) * 60;
  };

  const handleWavExport = async () => {
    if (!layers.length) {
      onNotify('Add layers first.');
      return;
    }
    setExportingWav(true);
    try {
      await onExportWav(mixerSeconds());
    } finally {
      setExportingWav(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const nextLayers = validateMixImport(parsed);
      onImportMix(nextLayers);
    } catch (err) {
      onNotify(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleCopyShareLink = async (name: string, targetLayers: MixLayer[]) => {
    if (!targetLayers.length) {
      onNotify('Add layers first to create a share link.');
      return;
    }
    const token = encodeSharePayload({
      kind: 'mix',
      name: name.trim() || 'Shared Mix',
      layers: targetLayers,
    });
    const url = `${window.location.origin}${window.location.pathname}#share=${token}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        window.location.hash = `share=${token}`;
      }
      onNotify(`Shareable mix link copied (${targetLayers.length} layer${targetLayers.length === 1 ? '' : 's'}).`);
    } catch {
      window.location.hash = `share=${token}`;
      onNotify('Share link placed in address bar — copy URL to share.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Multi-Frequency Mixer
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Combine up to 8 sound sources into one composite soundscape. Adjust level and stereo pan
          in real time, or render a 44.1 kHz stereo PCM WAV locally.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Preset to add
            <select
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({labelHz(p)})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Duration (minutes)
            <input
              type="number"
              min={0.1}
              max={30}
              step={0.1}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAddLayer(lookupPreset(selectedPresetId))}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add preset</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onAddLayer({ name: 'Custom 369 Hz tone', type: 'tone', f: 369, level: 60 })
            }
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>369 Hz tone</span>
          </button>
          <button
            type="button"
            onClick={onClearLayers}
            disabled={layers.length === 0}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400/60 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear ({layers.length}/8)</span>
          </button>
        </div>

        {/* Active Layers */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
          {layers.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No layers added yet. Choose a preset above, add a 369 Hz tone, or send tones from
              Sound Studio, Profile, or Acoustic Lab.
            </p>
          ) : (
            layers.map((layer, idx) => (
              <div key={layer.id} className="py-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                    {layer.name}{' '}
                    <span className="font-mono text-xs text-teal-700 dark:text-teal-300 tabular-nums">
                      · {labelHz(layer)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveLayer(idx)}
                    aria-label={`Remove ${layer.name}`}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400/60 transition-colors"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Frequency Hz
                    <input
                      type="number"
                      min={20}
                      max={2000}
                      step={0.1}
                      value={layer.f}
                      onChange={(e) => onUpdateLayer(idx, 'f', Number(e.target.value))}
                      className="mt-1.5 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </label>

                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    <div className="flex justify-between">
                      <span>Level</span>
                      <span className="font-mono tabular-nums text-teal-700 dark:text-teal-300">
                        {layer.level}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={layer.level}
                      onChange={(e) => onUpdateLayer(idx, 'level', Number(e.target.value))}
                      className="mt-3 w-full"
                    />
                  </label>

                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    <div className="flex justify-between">
                      <span>Stereo pan</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {layer.pan === 0
                          ? 'Center'
                          : layer.pan < 0
                            ? `L ${Math.abs(layer.pan).toFixed(1)}`
                            : `R ${layer.pan.toFixed(1)}`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.1}
                      value={layer.pan}
                      onChange={(e) => onUpdateLayer(idx, 'pan', Number(e.target.value))}
                      className="mt-3 w-full"
                    />
                  </label>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onPlayComposite(mixerSeconds())}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Play composite</span>
          </button>
          <button
            type="button"
            disabled={exportingWav}
            onClick={handleWavExport}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{exportingWav ? 'Rendering WAV...' : 'Export WAV (max 2 min)'}</span>
          </button>
          <button
            type="button"
            disabled={layers.length === 0}
            onClick={() => handleCopyShareLink(mixName || 'My FreqNadi Mix', layers)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Link2 className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <span>Copy share link</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Layers are gain-normalized and passed through a dynamics compressor. WAV export is stereo
          16-bit PCM (44.1 kHz); playback loudness still depends on the receiving device.
        </p>
      </section>

      {/* Saved Protocols */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Saved sound protocols
        </h3>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            maxLength={60}
            value={mixName}
            onChange={(e) => setMixName(e.target.value)}
            placeholder="Name this soundscape"
            aria-label="Soundscape name"
            className="w-full sm:w-auto sm:flex-1 sm:min-w-[200px] min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={() => {
              onSaveMix(mixName.trim() || 'My mix');
              setMixName('');
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save mixer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadJson({ name: mixName || 'My mix', layers }, 'freqnadi-mix.json');
              onNotify('Exported mixer JSON.');
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <label className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Import JSON</span>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImport}
              className="sr-only"
            />
          </label>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
          {savedMixes.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              No saved sound protocols yet.
            </p>
          ) : (
            savedMixes.map((mix, idx) => (
              <div
                key={`${mix.name}-${idx}`}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {mix.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {mix.layers.length} layer{mix.layers.length === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadMix(mix)}
                    aria-label={`Load ${mix.name}`}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(mix.name, mix.layers)}
                    aria-label={`Share link for ${mix.name}`}
                    className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-teal-700 dark:text-teal-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMix(idx)}
                    aria-label={`Delete ${mix.name}`}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400/60 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
