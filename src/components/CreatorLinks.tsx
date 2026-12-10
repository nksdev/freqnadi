import { ArrowUpRight } from 'lucide-react';
import { SOCIAL_LINKS } from '../lib/presets';

interface CreatorLinksProps {
  compact?: boolean;
}

export function CreatorLinks({ compact = false }: CreatorLinksProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <a
          href={SOCIAL_LINKS.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap"
          aria-label="Instagram @namanmic"
        >
          <span>Instagram · @{SOCIAL_LINKS.creatorHandle}</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
          /
        </span>
        <a
          href={SOCIAL_LINKS.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap"
          aria-label="LinkedIn namanmic"
        >
          <span>LinkedIn</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <a
        href={SOCIAL_LINKS.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3.5 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors min-h-[56px]"
      >
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">Instagram</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            @{SOCIAL_LINKS.creatorHandle}
          </div>
        </div>
        <ArrowUpRight
          className="w-4 h-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </a>

      <a
        href={SOCIAL_LINKS.linkedinUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3.5 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors min-h-[56px]"
      >
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">LinkedIn</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            linkedin.com/in/{SOCIAL_LINKS.creatorHandle}
          </div>
        </div>
        <ArrowUpRight
          className="w-4 h-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </a>
    </div>
  );
}
