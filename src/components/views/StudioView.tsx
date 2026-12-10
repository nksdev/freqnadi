import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Headphones,
  HeartHandshake,
  Maximize2,
  Play,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { clamp, labelHz, uid, validateLayer } from '../../lib/audioLogic';
import {
  CATEGORY_GUIDES,
  PRESETS,
  PRESET_CATEGORIES,
  SOUND_TYPES,
  lookupPreset,
} from '../../lib/presets';
import type { MixLayer, SoundPreset, SoundType, ViewId, WaveformType } from '../../lib/types';

interface StudioViewProps {
  initialCategory?: string;
  initialPresetId?: string;
  favorites: string[];
  onToggleFavorite: (favKey: string) => void;
  onPlayLayers: (layers: MixLayer[], seconds: number, label: string) => void;
  onAddToMix: (layer: Partial<MixLayer> & { type: SoundType }) => void;
  onStartChakraJourney: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenZen: () => void;
  onOpenHeadphoneCheck: () => void;
}

const CUSTOM_MODES = SOUND_TYPES.filter((t) => t !== 'silence' && t !== 'melody');

export function StudioView({
  initialCategory,
  initialPresetId,
  favorites,
  onToggleFavorite,
  onPlayLayers,
  onAddToMix,
  onStartChakraJourney,
  onNavigate,
  onOpenZen,
  onOpenHeadphoneCheck,
}: StudioViewProps) {
  const [studioTab, setStudioTab] = useState<'presets' | 'custom'>('presets');
  const [category, setCategory] = useState<string>(initialCategory || 'All');
  const [search, setSearch] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('5');
  const [selectedId, setSelectedId] = useState<string>(initialPresetId || PRESETS[0].id);

  const [customMode, setCustomMode] = useState<SoundType>('tone');
  const [customFreq, setCustomFreq] = useState<string>('369');
  const [customBeat, setCustomBeat] = useState<string>('6');
  const [customWave, setCustomWave] = useState<WaveformType>('sine');
  const [customEnd, setCustomEnd] = useState<string>('800');

  useEffect(() => {
    if (initialCategory && PRESET_CATEGORIES.includes(initialCategory)) {
      setStudioTab('presets');
      setCategory(initialCategory);
      if (!initialPresetId) {
        const firstInCat =
          initialCategory === 'All'
            ? PRESETS[0]
            : PRESETS.find((p) => p.cat === initialCategory);
        if (firstInCat) setSelectedId(firstInCat.id);
      }
    }
  }, [initialCategory, initialPresetId]);

  useEffect(() => {
    if (initialPresetId && PRESETS.some((p) => p.id === initialPresetId)) {
      setStudioTab('presets');
      setSelectedId(initialPresetId);
    }
  }, [initialPresetId]);

  const selectedPreset: SoundPreset = useMemo(() => lookupPreset(selectedId), [selectedId]);
  const categoryGuide = CATEGORY_GUIDES[category] || CATEGORY_GUIDES.All;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { All: PRESETS.length };
    for (const p of PRESETS) {
      map[p.cat] = (map[p.cat] || 0) + 1;
    }
    return map;
  }, []);

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRESETS.filter((p) => {
      if (category !== 'All' && p.cat !== category) return false;
      if (!q) return true;
      return `${p.name} ${p.description} ${p.useSummary} ${p.benefitSummary} ${labelHz(p)} ${p.cat}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, search]);

  const studioSeconds = () => {
    const n = Number(minutes);
    return clamp(Number.isFinite(n) && minutes !== '' ? n : 5, 0.1, 30) * 60;
  };

  const buildCustomLayer = (): MixLayer =>
    validateLayer({
      id: uid(),
      name: `Custom ${customMode}`,
      type: customMode,
      f: clamp(Number(customFreq) || 369, 20, 2000),
      beat: clamp(Number(customBeat) || 6, 0.5, 80),
      end: clamp(Number(customEnd) || 800, 20, 2000),
      wave: customWave,
      level: 100,
      pan: 0,
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Sound Studio
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pick a sound category to see what it&rsquo;s best used for, audition any sound in one
            click, or build a custom waveform signal.
          </p>
        </div>

        {/* Studio Mode Tabs */}
        <div
          role="tablist"
          aria-label="Studio workspace mode"
          className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'presets'}
            onClick={() => setStudioTab('presets')}
            className={`min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold text-center leading-tight transition-colors ${
              studioTab === 'presets'
                ? 'bg-white dark:bg-[#182232] text-teal-800 dark:text-teal-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Sound Library ({PRESETS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'custom'}
            onClick={() => setStudioTab('custom')}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold text-center leading-tight transition-colors ${
              studioTab === 'custom'
                ? 'bg-white dark:bg-[#182232] text-teal-800 dark:text-teal-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Custom Signal Synth</span>
          </button>
        </div>
      </div>

      {studioTab === 'presets' ? (
        <div className="space-y-5 animate-view-enter">
          {/* All Category Tabs Visible at a Glance on Desktop (Horizontal scroll on mobile) */}
          <div
            role="tablist"
            aria-label="Sound categories"
            className="flex md:flex-wrap items-center gap-2 overflow-x-auto md:overflow-visible pb-1.5 md:pb-0 custom-scroll"
          >
            {PRESET_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCategory(cat);
                    const firstInCat =
                      cat === 'All' ? PRESETS[0] : PRESETS.find((p) => p.cat === cat);
                    if (firstInCat) setSelectedId(firstInCat.id);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111824] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {cat}{' '}
                  <span className="font-mono text-[11px] opacity-75">
                    ({categoryCounts[cat] ?? 0})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Concise Category Guide Banner: What it is, Best used for, Benefit & Tip */}
          <section
            aria-label={`${category} guide`}
            className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  {category === 'All' ? 'All Sound Families' : category}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {categoryGuide.tagline}
                </p>
              </div>
              {(category === 'Chakras' || category === 'Chakra notes') && (
                <button
                  type="button"
                  onClick={() => onNavigate('chakras')}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-600/30 dark:border-teal-400/30 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:underline whitespace-nowrap"
                >
                  <span>Open Seven Chakras Sanctuary</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-semibold text-teal-800 dark:text-teal-300">
                  <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Best used for</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {categoryGuide.bestFor}
                </p>
              </div>
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-semibold text-teal-800 dark:text-teal-300">
                  <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>How it may help</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {categoryGuide.benefit}
                </p>
              </div>
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Listening tip</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {categoryGuide.listeningTip}
                </p>
              </div>
            </div>
          </section>

          {/* Main Split: Preset Browser + Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Search sounds or uses
                  <div className="relative mt-1.5">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="sleep, focus, stress, 528, rain, bowl..."
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Duration (min)
                  <input
                    type="number"
                    min={0.1}
                    max={30}
                    step={0.1}
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </label>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing {filteredPresets.length} sound{filteredPresets.length === 1 ? '' : 's'} in{' '}
                <strong className="text-slate-700 dark:text-slate-300">{category}</strong>
              </div>

              <div
                className="max-h-[460px] overflow-y-auto custom-scroll divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80"
                role="list"
              >
                {filteredPresets.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching sounds found. Try another category tab or clear search.
                  </p>
                ) : (
                  filteredPresets.map((p) => {
                    const active = p.id === selectedPreset.id;
                    return (
                      <div
                        key={p.id}
                        role="listitem"
                        className={`py-3 px-2 sm:px-2.5 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 rounded-xl transition-colors ${
                          active
                            ? 'bg-teal-50/85 dark:bg-teal-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                              {p.name}
                            </span>
                            <span className="text-xs text-teal-700 dark:text-teal-300 font-mono tabular-nums">
                              {labelHz(p)}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 sm:truncate mt-0.5 leading-snug">
                            {p.useSummary}
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(`preset:${p.id}`)}
                            aria-pressed={favorites.includes(`preset:${p.id}`)}
                            aria-label={
                              favorites.includes(`preset:${p.id}`)
                                ? `Remove ${p.name} from favorites`
                                : `Save ${p.name} to favorites`
                            }
                            className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                              favorites.includes(`preset:${p.id}`)
                                ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-500'
                                : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${favorites.includes(`preset:${p.id}`) ? 'fill-amber-400' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(p.id);
                              onPlayLayers([p], studioSeconds(), p.name);
                            }}
                            aria-label={`Play ${p.name}`}
                            title={`Play ${p.name}`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-teal-700 dark:bg-teal-300 text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            aria-label={`Select ${p.name}`}
                            className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'border border-teal-600/50 dark:border-teal-400/50 bg-white dark:bg-[#182232] text-teal-800 dark:text-teal-200'
                                : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60'
                            }`}
                          >
                            {active ? 'Details' : 'Info'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Selected Sound Inspector */}
            <section className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-6 space-y-4 lg:sticky lg:top-20">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Selected sound · {selectedPreset.cat}
                  </div>
                  <div className="text-2xl sm:text-4xl lg:text-5xl font-mono font-light tracking-tight tabular-nums text-teal-700 dark:text-teal-300 break-words">
                    {labelHz(selectedPreset)}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 pt-1 break-words">
                    {selectedPreset.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(`preset:${selectedPreset.id}`)}
                  aria-pressed={favorites.includes(`preset:${selectedPreset.id}`)}
                  aria-label={
                    favorites.includes(`preset:${selectedPreset.id}`)
                      ? `Unstar ${selectedPreset.name}`
                      : `Star ${selectedPreset.name}`
                  }
                  className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
                    favorites.includes(`preset:${selectedPreset.id}`)
                      ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${favorites.includes(`preset:${selectedPreset.id}`) ? 'fill-amber-400' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {selectedPreset.description}
              </p>

              {/* Short Plain-English Use & Benefit */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 p-4 space-y-2.5">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                    Best used for
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {selectedPreset.useSummary}
                  </p>
                </div>
                <div className="space-y-0.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                  <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                    Potential benefit / feel
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {selectedPreset.benefitSummary}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-300/40 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/15 p-3.5 space-y-1">
                <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Evidence &amp; limitations
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {selectedPreset.evidence}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onPlayLayers([selectedPreset], studioSeconds(), selectedPreset.name)}
                  className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Play</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddToMix(selectedPreset)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add to mixer</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenZen}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/45 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Zen Visual Mode</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHeadphoneCheck}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/45 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Stereo L/R Check</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={onStartChakraJourney}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                  <span>Start seven-chakra journey (35 min)</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* Custom Signal Synthesizer Tab */
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-7 space-y-5 animate-view-enter">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Custom signal synthesizer
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Generate pure tones, binaural, monaural, AM, or isochronic beats, linear sweeps,
              harmonic stacks, colored noise, or procedural instruments.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Synthesis mode
              <select
                value={customMode}
                onChange={(e) => setCustomMode(e.target.value as SoundType)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              >
                {CUSTOM_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Frequency / carrier Hz
              <input
                type="number"
                min={20}
                max={2000}
                step={0.1}
                value={customFreq}
                onChange={(e) => setCustomFreq(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Beat Hz
              <input
                type="number"
                min={0.5}
                max={80}
                step={0.1}
                value={customBeat}
                onChange={(e) => setCustomBeat(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Waveform
              <select
                value={customWave}
                onChange={(e) => setCustomWave(e.target.value as WaveformType)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              >
                <option value="sine">sine</option>
                <option value="triangle">triangle</option>
                <option value="square">square</option>
                <option value="sawtooth">sawtooth</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              End Hz (sweep)
              <input
                type="number"
                min={20}
                max={2000}
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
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
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const layer = buildCustomLayer();
                onPlayLayers([layer], studioSeconds(), layer.name);
              }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Play custom signal</span>
            </button>
            <button
              type="button"
              onClick={() => onAddToMix(buildCustomLayer())}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add to mixer</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
