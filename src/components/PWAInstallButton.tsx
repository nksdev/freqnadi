import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install FreqNadi offline app"
        className={
          compact
            ? 'w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-600/35 dark:border-teal-400/35 bg-teal-50/70 dark:bg-teal-950/40 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/80 dark:hover:bg-teal-950/70 transition-colors'
            : 'min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-600/40 dark:border-teal-400/40 bg-teal-50/70 dark:bg-teal-950/40 px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/80 dark:hover:bg-teal-950/70 transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'Install Offline App' : isIOS ? 'Install on iPhone / iPad' : 'Install Offline App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install FreqNadi offline"
          onClick={() => setShowGuide(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 pt-safe-modal pb-safe animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[85dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111824] p-5 sm:p-6 shadow-2xl space-y-4 animate-dialog-pop"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 inline-flex items-center justify-center">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Install FreqNadi Offline
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Works in airplane mode · Zero cloud
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button in Safari&rsquo;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch FreqNadi full-screen offline.
                </li>
              </ol>
            ) : (
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  FreqNadi includes a local offline service worker so all 65 sounds, chakras,
                  and mixers work without internet.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  In Chrome, Edge, or Android, open your browser menu (⋮) and choose{' '}
                  <strong className="text-slate-800 dark:text-slate-200">Install app</strong> or{' '}
                  <strong className="text-slate-800 dark:text-slate-200">Add to Home screen</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-teal-700 dark:bg-teal-300 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
