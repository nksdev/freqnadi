import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, Orbit, Play, Search, Sparkles, X } from 'lucide-react';
import { labelHz, searchWorkstation } from '../lib/audioLogic';
import { CHAKRAS, NAV_MODULES, PRESETS } from '../lib/presets';
import type { SoundPreset, ViewId } from '../lib/types';

interface QuickFinderModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateView: (view: ViewId) => void;
  onOpenChakra: (chakraId: string) => void;
  onOpenPreset: (preset: SoundPreset) => void;
  onQuickPlayPreset: (preset: SoundPreset) => void;
}

const SUGGESTED_QUERIES = [
  'Sleep',
  'Focus',
  'Heart',
  'Stress',
  'Rain',
  'Singing bowl',
  'Breathing',
  '432',
] as const;

export function QuickFinderModal({
  open,
  onClose,
  onNavigateView,
  onOpenChakra,
  onOpenPreset,
  onQuickPlayPreset,
}: QuickFinderModalProps) {
  const [query, setQuery] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const results = useMemo(
    () => searchWorkstation(query, CHAKRAS, PRESETS, NAV_MODULES),
    [query],
  );

  if (!open) return null;

  const hasResults =
    results.chakras.length > 0 || results.presets.length > 0 || results.modules.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick finder"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-start justify-center p-4 pt-safe-modal sm:pt-16 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111824] shadow-2xl overflow-hidden flex flex-col max-h-[84dvh] animate-dialog-pop"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a chakra, sound, mood, or tool (e.g. sleep, heart, focus, rain)..."
            aria-label="Search chakras, sounds, and tools"
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick finder"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick Topic Shortcuts */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 flex items-center gap-1.5 overflow-x-auto custom-scroll">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0 mr-1">
            Try:
          </span>
          {SUGGESTED_QUERIES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="shrink-0 min-h-[28px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162030] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:text-teal-800 dark:hover:text-teal-200 transition-colors"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Grouped Results */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-5">
          {!hasResults ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No exact match for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try searching by goal (sleep, focus, stress, grounding), chakra name (heart, root,
                third eye), or sound (rain, bowl, 528, alpha).
              </p>
            </div>
          ) : (
            <>
              {results.chakras.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                    <Orbit className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                    <span>{query ? 'Matching Chakras' : 'Seven Chakras'}</span>
                  </div>
                  <div className="space-y-1.5">
                    {results.chakras.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onOpenChakra(c.id);
                          onClose();
                        }}
                        className="w-full text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-teal-600/50 dark:hover:border-teal-400/50 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                            style={{ backgroundColor: c.accentHex }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {c.order}. {c.sanskrit} · {c.english}{' '}
                              <span className="font-mono text-xs font-normal text-teal-700 dark:text-teal-300">
                                ({c.hz} Hz / {c.noteLabel})
                              </span>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                              Use: {c.bestFor}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.presets.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                    <span>{query ? 'Matching Sounds & Frequencies' : 'Popular Ready-to-Play Sounds'}</span>
                  </div>
                  <div className="space-y-1.5">
                    {results.presets.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onOpenPreset(p);
                            onClose();
                          }}
                          className="min-w-0 flex-1 text-left group"
                        >
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors break-words">
                            {p.name}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500 dark:text-slate-400">
                              · {labelHz(p)}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 sm:truncate">
                            {p.useSummary}
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onQuickPlayPreset(p);
                              onClose();
                            }}
                            aria-label={`Play ${p.name}`}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-teal-700 dark:bg-teal-300 px-3 py-1 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
                          >
                            <Play className="w-3 h-3" aria-hidden="true" />
                            <span>Play</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {results.modules.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                    <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                    <span>{query ? 'Matching Tools & Workspaces' : 'Quick Jump to Workspaces'}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.modules.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onNavigateView(m.id as ViewId);
                          onClose();
                        }}
                        className="text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-teal-600/50 dark:hover:border-teal-400/50 p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {m.title}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {m.group}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {m.summary}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
