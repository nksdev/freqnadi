import { useState } from 'react';
import { Download, Save, Trash2 } from 'lucide-react';
import { formatTime } from '../../lib/audioLogic';
import { downloadCsv } from '../../lib/storage';
import type { JournalEntry, SessionEntry } from '../../lib/types';

interface JournalViewProps {
  journal: JournalEntry[];
  sessions: SessionEntry[];
  onSaveJournal: (mood: string, text: string) => void;
  onDeleteJournal: (index: number) => void;
  onNotify: (msg: string) => void;
}

const MOODS = ['Calm', 'Neutral', 'Stressed', 'Focused', 'Tired'] as const;

export function JournalView({
  journal,
  sessions,
  onSaveJournal,
  onDeleteJournal,
  onNotify,
}: JournalViewProps) {
  const [mood, setMood] = useState<string>('Calm');
  const [text, setText] = useState<string>('');

  const handleSave = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      onNotify('Write a reflection first.');
      return;
    }
    onSaveJournal(mood, trimmed);
    setText('');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Journal &amp; History
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Log private reflections on how different sounds feel over time, and review your completed
          audio sessions stored strictly in your browser.
        </p>
      </div>

      {/* Composer */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
        <label className="block max-w-xs text-xs font-medium text-slate-600 dark:text-slate-400">
          Mood
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
          >
            {MOODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Reflection
          <textarea
            rows={4}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you notice during listening or silence?"
            className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </label>

        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>Save locally</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Reflections */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Journal entries ({journal.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
            {journal.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                No reflections saved yet.
              </p>
            ) : (
              journal.map((entry, idx) => (
                <div key={`${entry.date}-${idx}`} className="py-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {entry.mood}{' '}
                      <span className="font-normal text-xs text-slate-500 dark:text-slate-400">
                        · {new Date(entry.date).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteJournal(idx)}
                      aria-label={`Delete reflection from ${entry.date}`}
                      className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400/60 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {entry.text}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Completed Sessions */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Completed sessions ({sessions.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                downloadCsv(
                  [
                    ['date', 'label', 'seconds'],
                    ...sessions.map((s) => [s.date, s.label, s.seconds]),
                  ],
                  'freqnadi-sessions.csv',
                );
                onNotify('Exported sessions CSV.');
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80 max-h-[420px] overflow-y-auto custom-scroll">
            {sessions.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                No completed audio sessions yet.
              </p>
            ) : (
              sessions.slice(0, 100).map((s, idx) => (
                <div key={`${s.date}-${idx}`} className="py-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {s.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {formatTime(s.seconds)} · {new Date(s.date).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
