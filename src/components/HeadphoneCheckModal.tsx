import { useState } from 'react';
import { CheckCircle2, Headphones, ShieldCheck, Volume2, X } from 'lucide-react';
import type { FreqNadiAudioEngine } from '../lib/audioEngine';

interface HeadphoneCheckModalProps {
  open: boolean;
  onClose: () => void;
  engine: FreqNadiAudioEngine;
}

const COMFORT_FREQS = [
  { hz: 150, label: '150 Hz · Warm Bass', note: 'Should feel gentle and full, not rattling.' },
  { hz: 440, label: '440 Hz · Natural Mid', note: 'Reference vocal/concert pitch—set comfortable volume here.' },
  { hz: 1200, label: '1200 Hz · Bright High', note: 'Ears are more sensitive here—lower volume if sharp.' },
] as const;

export function HeadphoneCheckModal({ open, onClose, engine }: HeadphoneCheckModalProps) {
  const [activeChannel, setActiveChannel] = useState<'left' | 'right' | 'center' | 'binaural' | null>(null);
  const [checkedLeft, setCheckedLeft] = useState(false);
  const [checkedRight, setCheckedRight] = useState(false);

  if (!open) return null;

  const triggerChannel = async (ch: 'left' | 'right' | 'center' | 'binaural') => {
    setActiveChannel(ch);
    if (ch === 'left') setCheckedLeft(true);
    if (ch === 'right') setCheckedRight(true);
    await engine.playStereoCheck(ch, 440);
    setTimeout(() => {
      setActiveChannel((cur) => (cur === ch ? null : cur));
    }, ch === 'binaural' ? 3000 : 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Headphone stereo and comfort check"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 pt-safe-modal pb-safe animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111824] p-5 sm:p-6 shadow-2xl space-y-5 max-h-[85dvh] overflow-y-auto custom-scroll animate-dialog-pop"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 inline-flex items-center justify-center">
              <Headphones className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Headphone Stereo &amp; Comfort Check
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verify Left/Right ear separation for binaural beats and safe listening comfort.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close headphone check"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step 1: Left / Center / Right Stereo Separation */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              1. Left &amp; Right Ear Separation
            </span>
            {checkedLeft && checkedRight && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stereo tested</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => triggerChannel('left')}
              className={`min-h-[64px] rounded-xl border p-3 text-center transition-colors ${
                activeChannel === 'left'
                  ? 'border-teal-600 dark:border-teal-300 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200 hover:border-teal-500/60'
              }`}
            >
              <div className="text-lg font-mono font-bold">L</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Test Left Ear</div>
            </button>

            <button
              type="button"
              onClick={() => triggerChannel('center')}
              className={`min-h-[64px] rounded-xl border p-3 text-center transition-colors ${
                activeChannel === 'center'
                  ? 'border-teal-600 dark:border-teal-300 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200 hover:border-teal-500/60'
              }`}
            >
              <div className="text-lg font-mono font-bold">L+R</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Test Center</div>
            </button>

            <button
              type="button"
              onClick={() => triggerChannel('right')}
              className={`min-h-[64px] rounded-xl border p-3 text-center transition-colors ${
                activeChannel === 'right'
                  ? 'border-teal-600 dark:border-teal-300 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200 hover:border-teal-500/60'
              }`}
            >
              <div className="text-lg font-mono font-bold">R</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Test Right Ear</div>
            </button>
          </div>

          <button
            type="button"
            onClick={() => triggerChannel('binaural')}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-600/40 dark:border-teal-400/40 bg-teal-50/60 dark:bg-teal-950/35 px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/70 dark:hover:bg-teal-950/60 transition-colors"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Preview 6 Hz Stereo Binaural Beat (3s)</span>
          </button>
        </div>

        {/* Step 2: Ear Comfort & Balance Check */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            2. Ear Comfort &amp; Frequency Balance Check
          </div>
          <div className="space-y-2">
            {COMFORT_FREQS.map((item) => (
              <div
                key={item.hz}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.note}</div>
                </div>
                <button
                  type="button"
                  onClick={() => engine.playStereoCheck('center', item.hz)}
                  className="shrink-0 min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162030] text-xs font-semibold text-teal-700 dark:text-teal-300 hover:border-teal-500/60 transition-colors"
                >
                  Play 1.5s
                </button>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            This is a quick listening comfort check—not a medical hearing test. If stereo channels
            sound merged, disable &ldquo;Mono Audio&rdquo; in your phone or OS accessibility
            settings before using binaural beats.
          </span>
        </p>
      </div>
    </div>
  );
}
