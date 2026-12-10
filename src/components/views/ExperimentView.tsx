import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadCsv } from '../../lib/storage';
import type { TestEntry } from '../../lib/types';

interface ExperimentViewProps {
  tests: TestEntry[];
  onLogTest: (condition: string, type: string, result: number | string, unit: string) => void;
  onNotify: (msg: string) => void;
}

const STROOP_COLORS = [
  { name: 'RED', hex: '#ef4444' },
  { name: 'GREEN', hex: '#22c55e' },
  { name: 'BLUE', hex: '#3b82f6' },
  { name: 'YELLOW', hex: '#eab308' },
] as const;

export function ExperimentView({ tests, onLogTest, onNotify }: ExperimentViewProps) {
  const [condition, setCondition] = useState<string>('Silence');

  // Reaction time
  const [reactPhase, setReactPhase] = useState<'idle' | 'waiting' | 'ready'>('idle');
  const [reactButtonText, setReactButtonText] = useState<string>('Start trial');
  const [reactResult, setReactResult] = useState<string>('—');
  const reactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactStartRef = useRef<number>(0);

  // Digit recall
  const [digits, setDigits] = useState<string>('');
  const [displayDigits, setDisplayDigits] = useState<string>('—');
  const [memoryReady, setMemoryReady] = useState<boolean>(false);
  const [memoryInput, setMemoryInput] = useState<string>('');
  const [memoryResult, setMemoryResult] = useState<string>('');
  const memTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Colour attention (Stroop)
  const [stActive, setStActive] = useState<boolean>(false);
  const [stCount, setStCount] = useState<number>(0);
  const [stCorrect, setStCorrect] = useState<number>(0);
  const [stWordIdx, setStWordIdx] = useState<number>(0);
  const [stTargetIdx, setStTargetIdx] = useState<number>(0);
  const [stResult, setStResult] = useState<string>('');
  const stStartRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
      if (memTimerRef.current) clearTimeout(memTimerRef.current);
    };
  }, []);

  const handleReactionClick = () => {
    if (reactPhase === 'idle') {
      setReactPhase('waiting');
      setReactButtonText('Wait for green...');
      reactTimerRef.current = setTimeout(() => {
        setReactPhase('ready');
        setReactButtonText('CLICK NOW');
        reactStartRef.current = performance.now();
      }, 1000 + Math.random() * 3000);
    } else if (reactPhase === 'waiting') {
      if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
      setReactPhase('idle');
      setReactButtonText('Too early — retry');
    } else {
      const ms = Math.round(performance.now() - reactStartRef.current);
      setReactPhase('idle');
      setReactButtonText('Start another trial');
      setReactResult(`${ms} ms`);
      onLogTest(condition, 'Reaction', ms, 'ms');
    }
  };

  const handleMemoryStart = () => {
    if (memTimerRef.current) clearTimeout(memTimerRef.current);
    setMemoryReady(false);
    const next = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join('');
    setDigits(next);
    setDisplayDigits(next);
    setMemoryInput('');
    setMemoryResult('Memorize the 6 digits...');
    memTimerRef.current = setTimeout(() => {
      setDisplayDigits('••••••');
      setMemoryReady(true);
      setMemoryResult('Recall the digits now.');
    }, 3000);
  };

  const handleMemoryCheck = () => {
    if (!memoryReady) return;
    setMemoryReady(false);
    const correct = Array.from(digits).filter((ch, i) => ch === memoryInput[i]).length;
    setMemoryResult(`${correct}/6 positions correct (actual: ${digits})`);
    onLogTest(condition, 'Digit recall', correct, 'of 6');
  };

  const nextStroopTrial = (count: number) => {
    setStWordIdx(Math.floor(Math.random() * 4));
    setStTargetIdx(Math.floor(Math.random() * 4));
    setStResult(`Trial ${count + 1}/10 · choose ink color`);
  };

  const handleStroopStart = () => {
    setStCount(0);
    setStCorrect(0);
    stStartRef.current = performance.now();
    setStActive(true);
    nextStroopTrial(0);
  };

  const handleStroopChoice = (idx: number) => {
    if (!stActive) return;
    const nextCorrect = idx === stTargetIdx ? stCorrect + 1 : stCorrect;
    const nextCount = stCount + 1;
    setStCorrect(nextCorrect);
    setStCount(nextCount);

    if (nextCount >= 10) {
      setStActive(false);
      const ms = Math.round((performance.now() - stStartRef.current) / 10);
      setStResult(`${nextCorrect}/10 · ${ms} ms/trial`);
      onLogTest(condition, 'Colour attention accuracy', nextCorrect, 'of 10');
      onLogTest(condition, 'Colour attention mean time', ms, 'ms');
    } else {
      nextStroopTrial(nextCount);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Personal Experiment Lab
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Record simple personal performance observations under different listening conditions.
          These are informal tasks—not validated clinical or cognitive tests.
        </p>
      </div>

      {/* Three Experiment Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Reaction Time */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 flex flex-col justify-between text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Reaction time
          </h3>
          <button
            type="button"
            onClick={handleReactionClick}
            className={`w-full min-h-[120px] rounded-xl font-semibold text-base transition-colors ${
              reactPhase === 'waiting'
                ? 'bg-rose-800 text-rose-50'
                : reactPhase === 'ready'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-teal-500'
            }`}
          >
            {reactButtonText}
          </button>
          <div className="text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
            {reactResult}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Wait for green, then click immediately.
          </p>
        </section>

        {/* Digit Recall */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 flex flex-col justify-between text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Digit recall</h3>
          <button
            type="button"
            onClick={handleMemoryStart}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
          >
            Show 6 digits
          </button>
          <div className="text-3xl font-mono font-semibold tracking-widest tabular-nums text-teal-700 dark:text-teal-300 py-1">
            {displayDigits}
          </div>
          <div className="space-y-2.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={memoryInput}
              onChange={(e) => setMemoryInput(e.target.value)}
              placeholder="Enter 6 digits"
              aria-label="Enter recalled digits"
              className="w-full min-h-[42px] text-center font-mono tracking-widest rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleMemoryCheck}
              className="w-full min-h-[42px] rounded-xl bg-teal-700 dark:bg-teal-300 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
            >
              Check recall
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 min-h-[1.25rem]">
            {memoryResult}
          </p>
        </section>

        {/* Colour Attention */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 flex flex-col justify-between text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Colour attention
          </h3>
          <div
            className="text-3xl font-display font-bold tracking-wide py-2 min-h-[52px]"
            style={{ color: stActive ? STROOP_COLORS[stTargetIdx].hex : undefined }}
          >
            {stActive ? STROOP_COLORS[stWordIdx].name : '—'}
          </div>
          <button
            type="button"
            onClick={handleStroopStart}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
          >
            Start 10 trials
          </button>
          <div className="grid grid-cols-2 gap-2">
            {STROOP_COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => handleStroopChoice(idx)}
                className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 min-h-[1.25rem]">{stResult}</p>
        </section>
      </div>

      {/* Condition Label & History */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="w-full sm:w-auto sm:flex-1 sm:min-w-[220px] block text-xs font-medium text-slate-600 dark:text-slate-400">
            Test condition label (e.g. Silence / 432 Hz / Pink noise)
            <input
              type="text"
              maxLength={100}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                [
                  ['date', 'condition', 'test', 'result', 'unit'],
                  ...tests.map((t) => [t.date, t.condition, t.type, t.result, t.unit]),
                ],
                'freqnadi-tests.csv',
              );
              onNotify('Exported experiment test results CSV.');
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export test results</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
          {tests.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
              No test results recorded yet.
            </p>
          ) : (
            tests.slice(0, 40).map((t, idx) => (
              <div key={`${t.date}-${idx}`} className="py-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {t.type}: {t.result} {t.unit}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.condition} · {new Date(t.date).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
