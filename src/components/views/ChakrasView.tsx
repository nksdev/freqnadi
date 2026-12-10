import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  HeartHandshake,
  Maximize2,
  Play,
  Plus,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import type { FreqNadiAudioEngine } from '../../lib/audioEngine';
import { buildChakraJourneyStages, buildChakraPlayLayers, clamp } from '../../lib/audioLogic';
import { CHAKRAS, ILLUSTRATIONS } from '../../lib/presets';
import type {
  ChakraMappingMode,
  ChakraTextureMode,
  MixLayer,
  RoutineStage,
  SoundType,
} from '../../lib/types';
import { IllustrationFrame } from '../IllustrationFrame';
import { VocalTunerPanel } from '../VocalTunerPanel';

interface ChakrasViewProps {
  engine: FreqNadiAudioEngine;
  initialChakraId?: string;
  favorites: string[];
  onToggleFavorite: (favKey: string) => void;
  onPlayLayers: (layers: MixLayer[], seconds: number, label: string) => void;
  onAddToMix: (layer: Partial<MixLayer> & { type: SoundType }) => void;
  onStartGuidedJourney: (stages: RoutineStage[], label: string) => void;
  onPracticeMantra: (mantraOption: string) => void;
  onOpenZen: (accentHex: string) => void;
  onNotify: (msg: string) => void;
}

const TEXTURES: { id: ChakraTextureMode; label: string; hint: string }[] = [
  { id: 'tone', label: 'Pure Sine', hint: 'Clean fundamental tone' },
  { id: 'bowl', label: 'Singing Bowl', hint: 'Resonant metallic partials' },
  { id: 'tanpura', label: 'Tanpura Drone', hint: 'Harmonic overtone drone' },
  { id: 'binaural', label: 'Theta Binaural', hint: '6 Hz stereo beat (headphones)' },
];

const JOURNEY_DURATIONS = [2, 3, 5, 7] as const;

export function ChakrasView({
  engine,
  initialChakraId,
  favorites,
  onToggleFavorite,
  onPlayLayers,
  onAddToMix,
  onStartGuidedJourney,
  onPracticeMantra,
  onOpenZen,
  onNotify,
}: ChakrasViewProps) {
  const [selectedId, setSelectedId] = useState<string>(initialChakraId || CHAKRAS[0].id);
  const [mapping, setMapping] = useState<ChakraMappingMode>('solfeggio');
  const [texture, setTexture] = useState<ChakraTextureMode>('bowl');
  const [minutes, setMinutes] = useState<string>('5');
  const [journeyMinutes, setJourneyMinutes] = useState<number>(3);

  useEffect(() => {
    if (initialChakraId && CHAKRAS.some((c) => c.id === initialChakraId)) {
      setSelectedId(initialChakraId);
    }
  }, [initialChakraId]);

  const chakra = CHAKRAS.find((c) => c.id === selectedId) || CHAKRAS[0];
  const chakraFavKey = `chakra:${chakra.id}`;
  const isChakraStarred = favorites.includes(chakraFavKey);
  const activeHz = mapping === 'note' ? chakra.noteHz : chakra.hz;
  const durationSec = clamp(Number(minutes) || 5, 0.5, 30) * 60;

  const handlePlaySelected = () => {
    const layers = buildChakraPlayLayers(chakra, mapping, texture);
    onPlayLayers(layers, durationSec, `${chakra.sanskrit} · ${activeHz} Hz`);
  };

  const handleAddSelectedToMix = () => {
    const layers = buildChakraPlayLayers(chakra, mapping, texture);
    onAddToMix(layers[0]);
  };

  const handleStartJourney = () => {
    const stages = buildChakraJourneyStages(
      mapping,
      journeyMinutes,
      CHAKRAS.map((c) => c.id),
    );
    onStartGuidedJourney(
      stages,
      `7-Chakra Journey (${mapping === 'note' ? 'Musical Note' : 'Solfeggio'} · ${journeyMinutes * 7} min)`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner with Bespoke Seven Chakras Illustration */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                Dedicated Seven-Chakra Sanctuary · Muladhara to Sahasrara
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
                Explore the Seven Chakras.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                Pick any energy center below to see what it is traditionally used for, choose
                Solfeggio (396–963 Hz) or warmer Musical Notes (C4–B4), shape the sound texture, or
                start an ascending 7-chakra sequence.
              </p>
            </div>

            {/* Mapping Switcher & Quick Journey Launcher */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Chakra frequency mapping"
                  className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapping === 'solfeggio'}
                    onClick={() => setMapping('solfeggio')}
                    className={`min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-center leading-tight transition-colors ${
                      mapping === 'solfeggio'
                        ? 'bg-white dark:bg-[#182232] text-teal-800 dark:text-teal-200 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Solfeggio (396–963 Hz)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapping === 'note'}
                    onClick={() => setMapping('note')}
                    className={`min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-center leading-tight transition-colors ${
                      mapping === 'note'
                        ? 'bg-white dark:bg-[#182232] text-teal-800 dark:text-teal-200 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Musical Note (C4–B4)
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
                <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  {JOURNEY_DURATIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setJourneyMinutes(m)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums transition-colors ${
                        journeyMinutes === m
                          ? 'bg-white dark:bg-[#182232] text-slate-900 dark:text-teal-200 font-semibold shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleStartJourney}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 sm:px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors text-center"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Start 7-Chakra Journey ({journeyMinutes * 7} min)</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <IllustrationFrame
              src={ILLUSTRATIONS.sevenChakras}
              alt="Geometric alignment of the seven chakras from Muladhara to Sahasrara"
              title="Seven Chakras Harmonic Axis"
              aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full w-full min-h-[210px]"
            />
          </div>
        </div>
      </section>

      {/* Main Split: 7-Chakra Interactive Selector Tabs + Active Chakra Sanctuary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 7 Chakra Tabs (Horizontal scrollable on mobile, stacked alignment rail on desktop) */}
        <section
          aria-label="Select a chakra"
          className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-5"
        >
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Seven Energy Centers
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Root → Crown
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Seven chakras"
            className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 custom-scroll"
          >
            {CHAKRAS.map((item) => {
              const active = item.id === chakra.id;
              const starred = favorites.includes(`chakra:${item.id}`);
              const hzVal = mapping === 'note' ? `${item.noteHz} Hz` : `${item.hz} Hz`;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(item.id)}
                  className={`shrink-0 w-[236px] lg:w-full min-h-[64px] text-left rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                    active
                      ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50/70 dark:bg-teal-950/40'
                      : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 mt-1"
                      style={{ backgroundColor: item.accentHex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug flex items-center gap-1.5 flex-wrap">
                        <span>
                          {item.order}. {item.sanskrit}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            · {item.english}
                          </span>
                        </span>
                        {starred && (
                          <Star
                            className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0"
                            aria-label="Favorited"
                          />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {item.bestFor}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-300 whitespace-nowrap shrink-0">
                    {hzVal}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Chakra Inspector & Player */}
        <section
          key={chakra.id}
          className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-7 space-y-5 animate-view-enter"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: chakra.accentHex }}
                  aria-hidden="true"
                />
                <span>
                  Chakra {chakra.order} of 7 · {chakra.element} · {chakra.location}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
                {chakra.sanskrit} · {chakra.english}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seed Mantra:{' '}
                <strong className="text-slate-800 dark:text-slate-200">{chakra.seedMantra}</strong>{' '}
                · Lotus: {chakra.petals} petals · Note: {chakra.noteLabel}
              </p>
            </div>

            <div className="flex items-start gap-3">
              <div className="text-left sm:text-right">
                <div
                  data-testid="active-chakra-hz"
                  className="text-3xl sm:text-4xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300"
                >
                  {activeHz} Hz
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {mapping === 'note' ? `Musical note (${chakra.noteLabel})` : 'Solfeggio mapping'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(chakraFavKey)}
                aria-pressed={isChakraStarred}
                aria-label={isChakraStarred ? `Unstar ${chakra.sanskrit}` : `Star ${chakra.sanskrit}`}
                title={isChakraStarred ? 'Remove from favorites' : 'Save to favorites'}
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
                  isChakraStarred
                    ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-400/50'
                }`}
              >
                <Star className={`w-4 h-4 ${isChakraStarred ? 'fill-amber-400' : ''}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Short Uses & Traditional Benefits at a Glance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/55 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Best used for</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {chakra.bestFor}
              </p>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Best time: {chakra.bestTime}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/55 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Traditional benefit &amp; feel</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {chakra.benefit}
              </p>
            </div>
          </div>

          {/* Contemplative Cue */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/35 p-4 space-y-1">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              How to practice (mindful cue)
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {chakra.practiceCue}
            </p>
          </div>

          {/* Sound Texture & Duration Controls */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Harmonic sound texture
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TEXTURES.map((t) => {
                  const active = texture === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTexture(t.id)}
                      className={`min-h-[52px] rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50/80 dark:bg-teal-950/50'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {t.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                        {t.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-2.5 sm:gap-3">
              <label className="col-span-2 sm:w-32 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Duration (min)
                <input
                  type="number"
                  min={0.5}
                  max={30}
                  step={0.5}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </label>

              <button
                type="button"
                onClick={handlePlaySelected}
                className="col-span-2 sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 sm:px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
              >
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Play {chakra.sanskrit}</span>
              </button>

              <button
                type="button"
                onClick={handleAddSelectedToMix}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add to mixer</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenZen(chakra.accentHex)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
              >
                <Maximize2 className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                <span>Zen Mode</span>
              </button>
            </div>
          </div>

          {/* Live Vocal Hum & Chanting Resonance Guide */}
          <VocalTunerPanel
            engine={engine}
            targetHz={activeHz}
            targetLabel={chakra.sanskrit}
            seedMantra={chakra.seedMantra}
            onNotify={onNotify}
          />

          {/* Seed Mantra Shortcut + Evidence Clarity */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onPracticeMantra(chakra.mantraOption)}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 dark:text-teal-300 hover:underline"
            >
              <span>Practice {chakra.seedMantra} in 108 Japa Counter</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <strong className="font-semibold text-amber-700 dark:text-amber-300">
              Tradition &amp; evidence note:
            </strong>{' '}
            The seven-chakra framework comes from contemplative yogic traditions, while Solfeggio Hz
            and Western musical-note assignments are modern listening conventions—not proven organ
            or biological healing frequencies. Listen at comfortable low volume.
          </p>
        </section>
      </div>
    </div>
  );
}
