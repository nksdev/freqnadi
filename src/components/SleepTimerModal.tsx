import { useState } from 'react';
import { Moon, Timer, VolumeX, X } from 'lucide-react';
import { clamp, formatTime } from '../lib/audioLogic';

interface SleepTimerModalProps {
  open: boolean;
  onClose: () => void;
  remainingSec: number | null;
  fadeSeconds: number;
  onStartTimer: (minutes: number, fadeSec: number) => void;
  onCancelTimer: () => void;
}

const PRESET_MINUTES = [1, 5, 15, 30, 45, 60] as const;
const FADE_OPTIONS = [10, 20, 30] as const;

export function SleepTimerModal({
  open,
  onClose,
  remainingSec,
  fadeSeconds,
  onStartTimer,
  onCancelTimer,
}: SleepTimerModalProps) {
  const [customMin, setCustomMin] = useState<string>('20');
  const [selectedFade, setSelectedFade] = useState<number>(fadeSeconds);

  if (!open) return null;

  const active = remainingSec !== null && remainingSec > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sleep timer with gentle fade-out"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 pt-safe-modal pb-safe animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85dvh] overflow-y-auto custom-scroll rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111824] p-5 sm:p-6 shadow-2xl space-y-5 animate-dialog-pop"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 inline-flex items-center justify-center">
              <Moon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Sleep Timer &amp; Gentle Fade-Out
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Smoothly lowers volume before stopping playback.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sleep timer"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {active && (
          <div className="rounded-xl border border-teal-500/40 bg-teal-50/75 dark:bg-teal-950/40 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-teal-800 dark:text-teal-200">
                Timer running (fades over final {fadeSeconds}s)
              </div>
              <div
                data-testid="sleep-timer-countdown"
                className="text-2xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300 mt-0.5"
              >
                {formatTime(remainingSec)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onCancelTimer();
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-rose-400/50 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              Cancel timer
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Quick durations
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {PRESET_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onStartTimer(m, selectedFade);
                  onClose();
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 hover:border-teal-600/60 dark:hover:border-teal-400/60 text-sm font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 transition-colors"
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Gentle fade-out length
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FADE_OPTIONS.map((sec) => {
              const isSelected = selectedFade === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedFade(sec)}
                  className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {sec}s fade
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="flex-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Custom minutes (1–180)
            <input
              type="number"
              min={1}
              max={180}
              value={customMin}
              onChange={(e) => setCustomMin(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              const mins = clamp(Number(customMin) || 20, 1, 180);
              onStartTimer(mins, selectedFade);
              onClose();
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Set timer</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
          <VolumeX className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Uses real-time audio scheduling so playback and gentle fade-out continue even when your
            phone screen turns off. If a sound is already playing, setting a longer sleep timer
            automatically extends it to match.
          </span>
        </p>
      </div>
    </div>
  );
}
