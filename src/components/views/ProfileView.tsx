import { useMemo, useRef, useState } from 'react';
import { Download, Eye, Sliders, Trash2, Upload } from 'lucide-react';
import { aggregateProfile, validateBackup } from '../../lib/audioLogic';
import { downloadCsv, downloadJson } from '../../lib/storage';
import type { FreqNadiDB, MixLayer, ProfileAggregate, SoundType, ViewId } from '../../lib/types';
import { ConfirmDialog } from '../ConfirmDialog';

interface ProfileViewProps {
  db: FreqNadiDB;
  onAddToMix: (layer: Partial<MixLayer> & { type: SoundType }) => void;
  onConfigureFineScan: (freq: number) => void;
  onDeleteGroup: (freq: number, purpose: string) => void;
  onRevealAll: () => void;
  onRestoreBackup: (nextDb: FreqNadiDB) => void;
  onNotify: (msg: string) => void;
  onNavigate: (view: ViewId) => void;
}

export function ProfileView({
  db,
  onAddToMix,
  onConfigureFineScan,
  onDeleteGroup,
  onRevealAll,
  onRestoreBackup,
  onNotify,
  onNavigate,
}: ProfileViewProps) {
  const [pendingBackup, setPendingBackup] = useState<FreqNadiDB | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const aggregates: ProfileAggregate[] = useMemo(
    () => aggregateProfile(db.ratings),
    [db.ratings],
  );
  const hiddenCount = useMemo(
    () => db.ratings.filter((r) => r.hidden).length,
    [db.ratings],
  );

  const handleExportCsv = () => {
    downloadCsv(
      [
        ['date', 'Hz', 'rating', 'purpose', 'feeling', 'note'],
        ...db.ratings
          .filter((r) => !r.hidden)
          .map((r) => [r.date, r.f, r.rating, r.purpose, r.feeling, r.note]),
      ],
      'freqnadi-ratings.csv',
    );
    onNotify('Exported ratings CSV.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const validated = validateBackup(parsed);
      setPendingBackup(validated);
    } catch (err) {
      onNotify(`Restore failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Personal Frequency Profile
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Average subjective preference ratings grouped by frequency and purpose. Not biological
          resonance or medical diagnostics.
        </p>
      </div>

      {/* Data Tools Bar */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadJson(db, 'freqnadi-backup.json');
              onNotify('Downloaded full local backup (JSON).');
            }}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Backup all data (JSON)</span>
          </button>

          <label className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Restore backup</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {hiddenCount > 0 && (
          <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {hiddenCount} blind trial{hiddenCount === 1 ? '' : 's'} currently hidden until
              revealed.
            </p>
            <button
              type="button"
              onClick={onRevealAll}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-teal-700 dark:bg-teal-300 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reveal all saved trials</span>
            </button>
          </div>
        )}

        {aggregates.length === 0 ? (
          <div className="py-12 text-center space-y-3 border-t border-slate-100 dark:border-slate-800/80">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No revealed frequency ratings yet. Run a listening scan in Discovery to build your
              personal profile.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="min-h-[44px] rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
            >
              Go to Discovery
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
            {aggregates.map((item) => {
              const title = item.f === 0 ? 'Silence' : `${item.f} Hz`;
              return (
                <div key={`${item.f}-${item.purpose}`} className="py-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-base font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {title}{' '}
                        <span className="text-teal-700 dark:text-teal-300">
                          · {item.avg.toFixed(1)}/10
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {item.purpose} · {item.n} trial{item.n === 1 ? '' : 's'} ·{' '}
                        {item.last.feeling}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAddToMix({
                            name: `${title} personal`,
                            type: item.f ? 'tone' : 'silence',
                            f: item.f,
                            level: 60,
                          })
                        }
                        aria-label={`Mix ${title}`}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                      >
                        Mix
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfigureFineScan(item.f)}
                        aria-label={`Fine scan ${title}`}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                      >
                        <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Fine scan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGroup(item.f, item.purpose)}
                        aria-label={`Delete ${title} ${item.purpose}`}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400/60 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-600 dark:bg-teal-300 rounded-full"
                      style={{ width: `${Math.min(100, item.avg * 10)}%` }}
                    />
                  </div>

                  {item.last.note && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.last.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={pendingBackup !== null}
        title="Restore local backup?"
        message="This will replace your current local ratings, mixes, completed sessions, journal entries, and experiment logs with the selected backup file."
        confirmLabel="Replace local data"
        onConfirm={() => {
          if (pendingBackup) {
            onRestoreBackup(pendingBackup);
          }
          setPendingBackup(null);
        }}
        onCancel={() => setPendingBackup(null)}
      />
    </div>
  );
}
