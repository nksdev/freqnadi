import { useMemo } from 'react';
import { Eye, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { buildScanConfig, formatTime } from '../../lib/audioLogic';
import { ILLUSTRATIONS } from '../../lib/presets';
import type { ScanFeeling, ScanMode, ScanPurpose, ViewId } from '../../lib/types';
import { IllustrationFrame } from '../IllustrationFrame';

export interface DiscoveryFormState {
  start: string;
  end: string;
  step: string;
  dwell: string;
  mode: ScanMode;
  purpose: ScanPurpose;
}

export interface DiscoverySessionState {
  list: number[];
  idx: number;
  running: boolean;
  blind: boolean;
  scanId: string;
  purpose: ScanPurpose;
  dwell: number;
  stateText: string;
  isAudioPlaying: boolean;
}

interface DiscoveryViewProps {
  form: DiscoveryFormState;
  setForm: (next: DiscoveryFormState) => void;
  session: DiscoverySessionState;
  rating: number;
  setRating: (v: number) => void;
  feeling: ScanFeeling;
  setFeeling: (v: ScanFeeling) => void;
  note: string;
  setNote: (v: string) => void;
  onStartScan: () => void;
  onTogglePause: () => void;
  onPrev: () => void;
  onReplay: () => void;
  onNext: () => void;
  onMarkAndSave: () => void;
  onReveal: () => void;
  onNavigate: (view: ViewId) => void;
}

const PURPOSES: ScanPurpose[] = [
  'Relaxation',
  'Focus',
  'Meditation',
  'Sleep ambience',
  'General preference',
];

const FEELINGS: ScanFeeling[] = [
  'Peaceful',
  'Focused',
  'Pleasant',
  'Neutral',
  'Uncomfortable',
];

export function DiscoveryView({
  form,
  setForm,
  session,
  rating,
  setRating,
  feeling,
  setFeeling,
  note,
  setNote,
  onStartScan,
  onTogglePause,
  onPrev,
  onReplay,
  onNext,
  onMarkAndSave,
  onReveal,
  onNavigate,
}: DiscoveryViewProps) {
  const estimate = useMemo(
    () =>
      buildScanConfig({
        start: Number(form.start),
        end: Number(form.end),
        step: Number(form.step),
        dwell: Number(form.dwell),
        mode: form.mode,
      }),
    [form],
  );

  const currentFreq = session.list[session.idx];
  const displayHz =
    currentFreq === undefined
      ? '— Hz'
      : session.blind
        ? 'Hidden tone'
        : currentFreq === 0
          ? 'Silence'
          : `${currentFreq} Hz`;

  const progressPct = session.list.length
    ? Math.round(((session.idx + 1) / session.list.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header + Illustration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Personal Frequency Discovery
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Automatic stepped scanning from 20–2000 Hz with a randomized blind mode and silence
              control. Rate each tone before advancing, or save only your favorites.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Start Hz
              <input
                type="number"
                min={20}
                max={2000}
                step={0.1}
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              End Hz
              <input
                type="number"
                min={20}
                max={2000}
                step={0.1}
                value={form.end}
                onChange={(e) => setForm({ ...form, end: e.target.value })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Constant step Hz
              <input
                type="number"
                min={0.1}
                max={500}
                step={0.1}
                value={form.step}
                onChange={(e) => setForm({ ...form, step: e.target.value })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Seconds per tone
              <input
                type="number"
                min={2}
                max={20}
                value={form.dwell}
                onChange={(e) => setForm({ ...form, dwell: e.target.value })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Mode
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as ScanMode })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="linear">Ascending steps</option>
                <option value="blind">Randomized blind + silence</option>
                <option value="octave">Octave doubling</option>
                <option value="manual">Manual stepped</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Purpose
              <select
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value as ScanPurpose })}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p
            className={`text-xs font-mono tabular-nums ${
              estimate.error
                ? 'text-rose-600 dark:text-rose-400 font-medium'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {estimate.error ||
              `${estimate.list.length} trials · ${formatTime(estimate.list.length * estimate.d)} tone exposure (excludes pauses)`}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartScan}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Start scan</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Pause className="w-4 h-4" aria-hidden="true" />
              <span>{session.isAudioPlaying ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={onPrev}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <span>Next</span>
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 flex">
          <IllustrationFrame
            src={ILLUSTRATIONS.discoveryPrism}
            alt="Acoustic prism refracting pure tones into seafoam and gold frequency arcs"
            title="Frequency Prism"
            aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full w-full min-h-[200px]"
          />
        </div>
      </div>

      {/* Active Trial Console */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="text-xs font-mono text-teal-700 dark:text-teal-300 tabular-nums">
            {session.list.length
              ? `Trial ${session.idx + 1} / ${session.list.length}`
              : 'Awaiting scan'}
          </div>
          <div
            data-testid="scan-frequency-display"
            className="text-4xl sm:text-6xl font-mono font-light tracking-tight tabular-nums text-slate-900 dark:text-teal-300"
          >
            {displayHz}
          </div>
          <div className="max-w-lg mx-auto h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-teal-600 dark:bg-teal-300 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{session.stateText}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            <div className="flex items-center justify-between">
              <span>Preference (1–10)</span>
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                {rating}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-3 w-full"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Experience
            <select
              value={feeling}
              onChange={(e) => setFeeling(e.target.value as ScanFeeling)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {FEELINGS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Observation
            <input
              type="text"
              maxLength={250}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional listening note"
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onMarkAndSave}
            className="min-h-[44px] rounded-xl bg-teal-700 dark:bg-teal-300 px-6 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
          >
            Mark / save &amp; pause
          </button>
          <button
            type="button"
            onClick={onReveal}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>End &amp; reveal blind results</span>
          </button>
        </div>

        <p className="text-xs text-center text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
          Blind results stay hidden until the scan ends or you explicitly reveal them. Equal digital
          amplitude does not mean equal perceived loudness across frequencies.
        </p>
      </section>

      {/* Coarse-to-Fine */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Coarse-to-fine tuning
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Select any saved frequency from your profile to scan its ±5 Hz neighborhood at 0.1 Hz
            precision.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap shrink-0"
        >
          Open frequency profile
        </button>
      </section>
    </div>
  );
}
