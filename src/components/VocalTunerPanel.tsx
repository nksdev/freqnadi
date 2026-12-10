import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, ShieldCheck } from 'lucide-react';
import type { FreqNadiAudioEngine } from '../lib/audioEngine';
import { estimatePitch, evaluatePitchMatch } from '../lib/audioLogic';
import type { PitchMatchResult } from '../lib/types';

interface VocalTunerPanelProps {
  engine: FreqNadiAudioEngine;
  targetHz: number;
  targetLabel: string;
  seedMantra: string;
  onNotify: (msg: string) => void;
}

export function VocalTunerPanel({
  engine,
  targetHz,
  targetLabel,
  seedMantra,
  onNotify,
}: VocalTunerPanelProps) {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<PitchMatchResult>(() => evaluatePitchMatch(0, targetHz));
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setResult((prev) => evaluatePitchMatch(prev.detectedHz, targetHz));
  }, [targetHz]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (listening) {
        engine.stopMic();
      }
    };
  }, [engine, listening]);

  const stopListening = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    engine.stopMic();
    setListening(false);
    setResult(evaluatePitchMatch(0, targetHz));
  };

  const startListening = async () => {
    try {
      await engine.startMic();
      setListening(true);
      onNotify(`Vocal tuner listening locally for ${targetLabel} (${targetHz} Hz).`);

      const tick = () => {
        const analyser = engine.getActiveAnalyser();
        if (analyser) {
          const buf = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(buf);
          const detected = estimatePitch(buf, engine.getSampleRate());
          setResult(evaluatePitchMatch(detected, targetHz));
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      setListening(false);
      onNotify(`Microphone unavailable: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  // Position indicator along -50..+50 cents bar (0%..100%)
  const markerPct = result.status === 'silent' ? 50 : Math.min(96, Math.max(4, 50 + result.cents));

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live Vocal Hum &amp; Chanting Pitch Guide
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Hum <strong className="text-slate-800 dark:text-slate-200">{seedMantra}</strong> or play
            a singing bowl—matches any comfortable octave of{' '}
            <span className="font-mono text-teal-700 dark:text-teal-300">{targetHz} Hz</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            listening
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'border border-teal-600/50 dark:border-teal-400/50 bg-white dark:bg-[#162030] text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-950/50'
          }`}
        >
          {listening ? (
            <>
              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Stop tuner</span>
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Start mic tuner</span>
            </>
          )}
        </button>
      </div>

      {/* Pitch Gauge */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {result.status === 'silent'
              ? listening
                ? 'Listening... hum gently'
                : 'Ready to listen'
              : `Your pitch: ${result.detectedHz} Hz (octave target ${result.matchedOctaveHz} Hz)`}
          </span>
          <span
            className={`font-semibold ${
              result.status === 'in-tune'
                ? 'text-emerald-700 dark:text-emerald-300'
                : result.status === 'silent'
                  ? 'text-slate-400 dark:text-slate-500'
                  : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {result.status === 'silent'
              ? '—'
              : result.status === 'in-tune'
                ? `Resonant match (${result.accuracyPct}%)`
                : result.status === 'flat'
                  ? `Slightly low (${result.cents}¢)`
                  : `Slightly high (+${result.cents}¢)`}
          </span>
        </div>

        <div className="relative h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          {/* Center sweet-spot band */}
          <div className="absolute inset-y-0 left-[38%] right-[38%] bg-emerald-500/20" />
          <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-slate-400 dark:bg-slate-600" />
          {/* Live needle marker */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-950 transition-all duration-100 ${
              result.status === 'in-tune'
                ? 'bg-emerald-500'
                : result.status === 'silent'
                  ? 'bg-slate-400'
                  : 'bg-amber-500'
            }`}
            style={{ left: `${markerPct}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-400 dark:text-slate-500">
          <span>Lower</span>
          <span>Centered</span>
          <span>Higher</span>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300 shrink-0" aria-hidden="true" />
        <span>100% local browser mic analysis — zero audio is recorded or uploaded.</span>
      </p>
    </div>
  );
}
