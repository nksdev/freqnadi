import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Link2,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { clamp, encodeSharePayload, formatTime, validateRoutineImport } from '../../lib/audioLogic';
import { BREATH_PATTERNS, CHAKRAS, ILLUSTRATIONS, MANTRAS, PRESETS } from '../../lib/presets';
import { downloadJson } from '../../lib/storage';
import type { RoutineStage, ViewId } from '../../lib/types';
import { IllustrationFrame } from '../IllustrationFrame';

interface MeditationViewProps {
  stages: RoutineStage[];
  setStages: (next: RoutineStage[]) => void;
  onPlayRoutine: (stages: RoutineStage[]) => void;
  onNotify: (msg: string) => void;
  onNavigate: (view: ViewId) => void;
  stopSignal: number;
  initialMantra?: string;
}

type MeditationTab = 'all' | 'breath' | 'japa' | 'routine';

export function MeditationView({
  stages,
  setStages,
  onPlayRoutine,
  onNotify,
  onNavigate,
  stopSignal,
  initialMantra,
}: MeditationViewProps) {
  const [medTab, setMedTab] = useState<MeditationTab>(initialMantra ? 'japa' : 'all');
  const [breathPattern, setBreathPattern] = useState<string>('5,5');
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathScale, setBreathScale] = useState<number>(1);
  const [breathPhase, setBreathPhase] = useState<string>('Ready');
  const [breathElapsed, setBreathElapsed] = useState<number>(0);

  const [mantra, setMantra] = useState<string>(initialMantra || MANTRAS[0]);
  const [japaCount, setJapaCount] = useState<number>(0);

  useEffect(() => {
    if (initialMantra) {
      setMantra(initialMantra);
      setMedTab('japa');
    }
  }, [initialMantra]);

  const breathIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const stopBreath = () => {
    if (breathIntervalRef.current) {
      clearInterval(breathIntervalRef.current);
      breathIntervalRef.current = null;
    }
    setBreathRunning(false);
    setBreathScale(1);
    setBreathPhase('Ready');
  };

  useEffect(() => {
    if (stopSignal > 0) {
      stopBreath();
    }
  }, [stopSignal]);

  useEffect(() => {
    if (!breathRunning) return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const acquireLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // unsupported or blocked
      }
    };
    void acquireLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquireLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (wakeLock) wakeLock.release().catch(() => {});
    };
  }, [breathRunning]);

  useEffect(() => {
    return () => {
      if (breathIntervalRef.current) clearInterval(breathIntervalRef.current);
    };
  }, []);

  const startBreath = () => {
    stopBreath();
    const [inhale, exhale] = breathPattern.split(',').map(Number);
    const startMs = Date.now();
    setBreathRunning(true);

    const tick = () => {
      const t = (Date.now() - startMs) / 1000;
      if (t >= 300) {
        stopBreath();
        setBreathPhase('Done');
        setBreathElapsed(300);
        return;
      }
      const cycle = t % (inhale + exhale);
      const ratio = cycle < inhale ? cycle / inhale : 1 - (cycle - inhale) / exhale;
      setBreathScale(1 + ratio * 0.45);
      setBreathPhase(cycle < inhale ? 'Inhale' : 'Exhale');
      setBreathElapsed(t);
    };

    tick();
    breathIntervalRef.current = setInterval(tick, 90);
  };

  const handleJapaAdd = () => {
    setJapaCount((prev) => {
      const next = Math.min(108, prev + 1);
      if (next === 108) onNotify('108 repetitions complete.');
      return next;
    });
  };

  const totalMinutes = Number(stages.reduce((acc, s) => acc + s.minutes, 0).toFixed(1));
  const japaProgress = (japaCount / 108) * 100;
  const ringCircumference = 2 * Math.PI * 52;
  const ringOffset = ringCircumference - (japaProgress / 100) * ringCircumference;

  const handleImportRoutine = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const validated = validateRoutineImport(parsed);
      setStages(validated);
      onNotify('Routine loaded.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err));
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleCopyRoutineLink = async () => {
    if (!stages.length) {
      onNotify('Add stages first to create a share link.');
      return;
    }
    const token = encodeSharePayload({
      kind: 'routine',
      name: `Routine (${totalMinutes} min)`,
      stages,
    });
    const url = `${window.location.origin}${window.location.pathname}#share=${token}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        window.location.hash = `share=${token}`;
      }
      onNotify(`Shareable routine link copied (${stages.length} stage${stages.length === 1 ? '' : 's'}).`);
    } catch {
      window.location.hash = `share=${token}`;
      onNotify('Share link placed in address bar — copy URL to share.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Meditation Illustration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 flex flex-col justify-center space-y-2">
          <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
            Mindful practice · Paced breath · Mantra · Sequential sound
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Meditation &amp; Ritual
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Pair gentle slow-paced breathing with a 108-count mantra japa tracker or assemble a
            custom multi-stage sound and silence routine up to 60 minutes long.
          </p>
        </div>

        <div className="lg:col-span-5 flex">
          <IllustrationFrame
            src={ILLUSTRATIONS.meditationLotus}
            alt="Serene geometric breathing ripples and sacred lotus harmonic waveforms"
            title="Mindful Breathing Harmonics"
            aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full w-full min-h-[180px]"
          />
        </div>
      </div>

      {/* Meditation Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Meditation tool tabs"
        className="flex items-center gap-2 overflow-x-auto pb-1 custom-scroll"
      >
        {(
          [
            ['all', 'All Practice'],
            ['breath', 'Breathing Pacer'],
            ['japa', 'Mantra & Japa (108)'],
            ['routine', 'Session Builder'],
          ] as [MeditationTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={medTab === id}
            onClick={() => setMedTab(id)}
            className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              medTab === id
                ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111824] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Breathing Pacer + Japa Counter */}
      {(medTab === 'all' || medTab === 'breath' || medTab === 'japa') && (
        <div
          className={`grid grid-cols-1 ${medTab === 'all' ? 'md:grid-cols-2' : 'max-w-xl mx-auto'} gap-6`}
        >
          {/* Breathing Pacer */}
          {(medTab === 'all' || medTab === 'breath') && (
            <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 flex flex-col items-center text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Breathing pacer
          </h3>

          <label className="w-full max-w-xs text-left block text-xs font-medium text-slate-600 dark:text-slate-400">
            Pattern
            <select
              value={breathPattern}
              onChange={(e) => setBreathPattern(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {BREATH_PATTERNS.map((bp) => (
                <option key={bp.value} value={bp.value}>
                  {bp.label}
                </option>
              ))}
            </select>
          </label>

          <div className="h-48 w-full flex items-center justify-center relative">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center font-semibold text-sm text-slate-950 transition-transform duration-100 ease-linear shadow-lg shadow-teal-500/20"
              style={{
                transform: `scale(${breathScale})`,
                background: 'radial-gradient(circle at 35% 35%, #ccfbf1, #2dd4bf 60%, #0f766e 100%)',
              }}
              aria-live="polite"
            >
              {breathPhase}
            </div>
          </div>

          <div className="text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
            {formatTime(breathElapsed)}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={startBreath}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>{breathRunning ? 'Restart 5 min' : 'Start 5 min'}</span>
            </button>
            <button
              type="button"
              onClick={stopBreath}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Stop</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Breathe gently. Stop if lightheaded. No forced breath holding.
          </p>
        </section>
          )}

          {/* Mantra / Japa Counter */}
          {(medTab === 'all' || medTab === 'japa') && (
            <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 flex flex-col items-center text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Mantra / japa counter
          </h3>

          <label className="w-full max-w-xs text-left block text-xs font-medium text-slate-600 dark:text-slate-400">
            Practice
            <select
              value={mantra}
              onChange={(e) => setMantra(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {MANTRAS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <div className="relative h-48 flex items-center justify-center">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="7"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-teal-600 dark:stroke-teal-300 transition-all duration-200"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                data-testid="japa-count"
                className="text-4xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100"
              >
                {japaCount}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">of 108</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleJapaAdd}
              className="min-h-[44px] rounded-xl bg-teal-700 dark:bg-teal-300 px-6 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
            >
              Count repetition
            </button>
            <button
              type="button"
              onClick={() => setJapaCount(0)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Chant naturally, or repeat silently. No fixed vocal pitch is required.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline"
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record and analyse voice in Acoustic Lab</span>
          </button>
        </section>
          )}
        </div>
      )}

      {/* Custom Session Builder */}
      {(medTab === 'all' || medTab === 'routine') && (
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Custom session builder
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Create sequential sound or silence stages (up to 20 stages, max 60 min total).
            </p>
          </div>
          <div className="text-sm font-mono font-medium tabular-nums text-teal-700 dark:text-teal-300">
            Total: {totalMinutes} min
          </div>
        </div>

        <div className="space-y-2.5">
          {stages.map((st, idx) => (
            <div
              key={`${st.id}-${idx}`}
              className="grid grid-cols-1 sm:grid-cols-[1fr_110px_44px] gap-2.5 items-center"
            >
              <select
                aria-label={`Stage ${idx + 1} sound`}
                value={st.id}
                onChange={(e) => {
                  const next = stages.slice();
                  next[idx] = { ...st, id: e.target.value };
                  setStages(next);
                }}
                className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <input
                  aria-label={`Stage ${idx + 1} minutes`}
                  type="number"
                  min={0.1}
                  max={30}
                  step={0.1}
                  value={st.minutes}
                  onChange={(e) => {
                    const next = stages.slice();
                    next[idx] = { ...st, minutes: clamp(Number(e.target.value) || 0.1, 0.1, 30) };
                    setStages(next);
                  }}
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs text-slate-500 sm:hidden">min</span>
              </div>

              <button
                type="button"
                aria-label={`Remove stage ${idx + 1}`}
                onClick={() => setStages(stages.filter((_, i) => i !== idx))}
                className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-400/60 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              if (stages.length >= 20) {
                onNotify('Maximum 20 stages.');
                return;
              }
              setStages([...stages, { id: 'silence', minutes: 3 }]);
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add stage</span>
          </button>

          <button
            type="button"
            onClick={() => setStages(CHAKRAS.map((c) => ({ id: c.id, minutes: 5 })))}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            <span>Load 7 chakras</span>
          </button>

          <button
            type="button"
            onClick={() => onPlayRoutine(stages)}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Start routine</span>
          </button>

          <button
            type="button"
            disabled={stages.length === 0}
            onClick={handleCopyRoutineLink}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Link2 className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <span>Copy share link</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadJson({ stages }, 'freqnadi-routine.json');
              onNotify('Exported routine JSON.');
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
              onChange={handleImportRoutine}
              className="sr-only"
            />
          </label>
        </div>
      </section>
      )}
    </div>
  );
}
