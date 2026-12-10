import {
  Activity,
  ArrowRight,
  AudioLines,
  BookOpen,
  Compass,
  Flame,
  FlaskConical,
  Headphones,
  Moon,
  NotebookPen,
  Orbit,
  Play,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Timer,
  UserCheck,
  Waves,
  Wind,
} from 'lucide-react';
import { computePracticeStats, formatTime, labelHz } from '../../lib/audioLogic';
import {
  CHAKRAS,
  ILLUSTRATIONS,
  NAV_MODULES,
  PRESETS,
  QUICK_GOALS,
  SOCIAL_LINKS,
  type QuickGoal,
} from '../../lib/presets';
import type { FreqNadiDB, SoundPreset, ViewId } from '../../lib/types';
import { CreatorLinks } from '../CreatorLinks';
import { IllustrationFrame } from '../IllustrationFrame';

interface HomeViewProps {
  db: FreqNadiDB;
  favorites: string[];
  sleepRemainingSec: number | null;
  onNavigate: (view: ViewId) => void;
  onSelectGoal: (goal: QuickGoal) => void;
  onOpenQuickFinder: () => void;
  onOpenChakra: (chakraId: string) => void;
  onPlayChakra: (chakraId: string) => void;
  onOpenPreset: (preset: SoundPreset) => void;
  onQuickPlayPreset: (preset: SoundPreset) => void;
  onToggleFavorite: (favKey: string) => void;
  onOpenZen: () => void;
  onOpenSleepTimer: () => void;
  onOpenHeadphoneCheck: () => void;
}

const GOAL_ICONS: Record<string, typeof Orbit> = {
  'goal-chakras': Orbit,
  'goal-relax': Waves,
  'goal-focus': Headphones,
  'goal-sleep': Moon,
  'goal-breath': Wind,
  'goal-discover': Compass,
};

const GOAL_ACCENTS: Record<QuickGoal['accent'], string> = {
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
  sky: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
  indigo: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
  teal: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
  rose: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
};

const MODULE_ICONS: Partial<Record<ViewId, typeof Orbit>> = {
  chakras: Orbit,
  studio: AudioLines,
  discovery: Compass,
  profile: UserCheck,
  mixer: Sliders,
  meditation: Sparkles,
  lab: Activity,
  experiment: FlaskConical,
  journal: NotebookPen,
  library: BookOpen,
};

const SOUND_GUIDE_CARDS = [
  {
    title: 'Seven Chakras (396–963 Hz / C4–B4)',
    use: 'Body-scan meditation, grounding, and mantra practice.',
    benefit: 'Offers a clear 7-step structure from Root to Crown with singing-bowl or tanpura textures.',
    actionLabel: 'Explore 7 Chakras',
    target: 'chakras' as ViewId,
  },
  {
    title: 'Brainwave Beats (2–40 Hz)',
    use: 'Relaxation (Delta/Theta), study flow (Alpha/Beta), or 40 Hz curiosity.',
    benefit: 'Rhythmic stereo pulses help pace focus or unwind during quiet headphone listening.',
    actionLabel: 'Browse Beats',
    target: 'studio' as ViewId,
    studioCategory: 'Brainwave beats',
  },
  {
    title: 'Noise & Nature (Pink, Brown, Rain, Ocean)',
    use: 'Blocking distracting room sounds, working, reading, or bedtime rest.',
    benefit: 'Smooth sound masking reduces startling ambient spikes so focus and rest stay steadier.',
    actionLabel: 'Browse Nature & Noise',
    target: 'studio' as ViewId,
    studioCategory: 'Noise & nature',
  },
  {
    title: 'Solfeggio & Resonant Instruments',
    use: 'Minimal single-tone stillness, chanting backdrop, or yoga cooldown.',
    benefit: 'Clean tones, Tanpura drones, and singing bowls give attention a warm, gentle anchor.',
    actionLabel: 'Browse Instruments',
    target: 'studio' as ViewId,
    studioCategory: 'Resonant instruments',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Pick a goal or scan',
    detail: 'Start from a mood below, explore the 7 Chakras, or run a 20–2000 Hz blind frequency scan.',
  },
  {
    step: '02',
    title: 'Listen & rate honestly',
    detail: 'Keep device volume comfortable and note what actually feels soothing or focused to your ears.',
  },
  {
    step: '03',
    title: 'Mix & save locally',
    detail: 'Layer up to 8 tones, nature sounds, or drones in Sound Mixer and export 44.1 kHz WAV audio.',
  },
];

export function HomeView({
  db,
  favorites,
  sleepRemainingSec,
  onNavigate,
  onSelectGoal,
  onOpenQuickFinder,
  onOpenChakra,
  onPlayChakra,
  onOpenPreset,
  onQuickPlayPreset,
  onToggleFavorite,
  onOpenZen,
  onOpenSleepTimer,
  onOpenHeadphoneCheck,
}: HomeViewProps) {
  const interactiveModules = NAV_MODULES.filter((m) => m.id !== 'home');
  const practiceStats = computePracticeStats(db.sessions);
  const maxDayMin = Math.max(5, ...practiceStats.last7Days.map((d) => d.minutes));

  const favoriteItems = favorites
    .map((key) => {
      if (key.startsWith('chakra:')) {
        const id = key.slice(7);
        const c = CHAKRAS.find((item) => item.id === id);
        if (!c) return null;
        return {
          key,
          kind: 'chakra' as const,
          title: `${c.sanskrit} · ${c.english}`,
          meta: `${c.hz} Hz · ${c.seedMantra}`,
          accentHex: c.accentHex,
          chakraId: c.id,
        };
      }
      if (key.startsWith('preset:')) {
        const id = key.slice(7);
        const p = PRESETS.find((item) => item.id === id);
        if (!p) return null;
        return {
          key,
          kind: 'preset' as const,
          title: p.name,
          meta: `${labelHz(p)} · ${p.cat}`,
          preset: p,
        };
      }
      return null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="space-y-8">
      {/* Hero Section with Instant Quick Search */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-8 lg:p-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wider text-teal-700 dark:text-teal-300">
                Private Local Sound &amp; Chakra Sanctuary · Sound / Self / Science
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.1] text-balance">
                Discover your own frequency.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                Explore the Seven Chakras, 65 calming and focus sounds, guided breathing, blind
                frequency tests, and an 8-layer sound mixer—all running privately on your device
                with clear, honest guidance.
              </p>
            </div>

            {/* Friendly Search Bar Trigger right in the Hero */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={onOpenQuickFinder}
                className="w-full max-w-lg min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 hover:border-teal-600/60 dark:hover:border-teal-400/60 px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 min-w-0">
                  <Search
                    className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="leading-snug">
                    Search any chakra, sound, or mood (sleep, focus, rain)...
                  </span>
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                  ⌘K
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('chakras')}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
                >
                  <Orbit className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Explore Seven Chakras</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <span>Browse 65 Sounds</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('discovery')}
                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <span>Blind Discovery</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <IllustrationFrame
              src={ILLUSTRATIONS.heroWaves}
              alt="Minimalist editorial illustration of acoustic standing waves and resonant harmonic rings"
              title="Acoustic Wave Harmonics"
              aspectClass="aspect-[16/9] lg:aspect-auto lg:h-full w-full min-h-[210px]"
            />
          </div>
        </div>
      </section>

      {/* Start by Goal — Effortless Locate-by-Need Navigation */}
      <section aria-label="Start by goal" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              What would you like to do right now?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Pick a goal to jump directly to the right sounds, chakras, or practice tool.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_GOALS.map((goal) => {
            const Icon = GOAL_ICONS[goal.id] || Sparkles;
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => onSelectGoal(goal)}
                className="group text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center ${GOAL_ACCENTS[goal.accent]}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {goal.badgeText}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      {goal.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {goal.subtitle}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                  <span>Open now</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Favorites, Practice Streak & Session Comfort Tools */}
      <section aria-label="Favorites and practice streak" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Starred Favorites */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" aria-hidden="true" />
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Your Favorites
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {favoriteItems.length} saved
              </span>
            </div>

            {favoriteItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/35 p-5 text-center space-y-2.5">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Star any chakra or sound preset to pin it here for one-tap playback.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('chakras')}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:border-teal-500/60 transition-colors"
                  >
                    Browse 7 Chakras
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:border-teal-500/60 transition-colors"
                  >
                    Browse 65 Sounds
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[240px] overflow-y-auto custom-scroll pr-0.5">
                {favoriteItems.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-3 flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        item.kind === 'chakra'
                          ? onOpenChakra(item.chakraId)
                          : onOpenPreset(item.preset)
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        {item.kind === 'chakra' && (
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.accentHex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.meta}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          item.kind === 'chakra'
                            ? onPlayChakra(item.chakraId)
                            : onQuickPlayPreset(item.preset)
                        }
                        aria-label={`Play favorite ${item.title}`}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-teal-700 dark:bg-teal-300 text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.key)}
                        aria-label={`Remove ${item.title} from favorites`}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Listening & Comfort Utilities */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenZen}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
              <span>Zen Visual Mode</span>
            </button>
            <button
              type="button"
              onClick={onOpenSleepTimer}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
            >
              <Timer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
              <span className={sleepRemainingSec ? 'font-mono tabular-nums' : ''}>
                {sleepRemainingSec ? `Sleep: ${formatTime(sleepRemainingSec)}` : 'Sleep Timer'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenHeadphoneCheck}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
            >
              <Headphones className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
              <span>Stereo L/R Check</span>
            </button>
          </div>
        </div>

        {/* Practice Streak & 7-Day Activity */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Practice Streak
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% private local listening history
              </p>
            </div>
            <div className="text-right">
              <div
                data-testid="practice-streak-days"
                className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300 leading-none"
              >
                {practiceStats.streakDays}d
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {practiceStats.weekMinutes}m this week
              </div>
            </div>
          </div>

          {/* 7-Day Bar Chart */}
          <div className="space-y-2">
            <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
              {practiceStats.last7Days.map((day) => {
                const heightPct = day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxDayMin) * 100)) : 8;
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                    title={`${day.label}: ${day.minutes} min (${day.sessions} session${day.sessions === 1 ? '' : 's'})`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[26px] rounded-t-md transition-all ${
                          day.minutes > 0
                            ? 'bg-teal-600 dark:bg-teal-300'
                            : 'bg-slate-200/80 dark:bg-slate-800'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
              <span>Last 7 days</span>
              <span className="font-mono tabular-nums">
                Total: {practiceStats.totalMinutes} min ({db.sessions.length} sessions)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Sound & Chakra Uses & Benefits Cheat-Sheet */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Quick guide: Chakras &amp; sound uses
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Short plain-English overview of how each sound family is used and how it may support
              your session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-sm font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
          >
            Read full research &amp; safety
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SOUND_GUIDE_CARDS.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-4 sm:p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    Best used for:
                  </strong>{' '}
                  {card.use}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    Benefit / feel:
                  </strong>{' '}
                  {card.benefit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (card.studioCategory) {
                    onSelectGoal({
                      id: card.title,
                      title: card.title,
                      subtitle: card.use,
                      badgeText: card.studioCategory,
                      targetView: 'studio',
                      studioCategory: card.studioCategory,
                      accent: 'teal',
                    });
                  } else {
                    onNavigate(card.target);
                  }
                }}
                className="self-start min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
              >
                <span>{card.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-start gap-3">
          <ShieldCheck
            className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              Honest listening &amp; safety:
            </strong>{' '}
            Start with low device volume and stop if you feel any discomfort. Chakra and Solfeggio
            frequencies are contemplative and subjective listening tools—not medical treatments.
          </p>
        </div>
      </section>

      {/* Live Local Stats & 3-Step Quick How-To */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          aria-label="Workspace statistics"
          className="lg:col-span-5 grid grid-cols-3 gap-2.5 sm:gap-3"
        >
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-3 sm:p-4 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors flex flex-col justify-between gap-1.5 sm:gap-2"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              Rated trials
            </p>
            <p className="text-xl sm:text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {db.ratings.length}
            </p>
            <span className="text-[11px] sm:text-xs font-medium text-teal-700 dark:text-teal-300">
              Profile →
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-3 sm:p-4 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors flex flex-col justify-between gap-1.5 sm:gap-2"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              Presets
            </p>
            <p className="text-xl sm:text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {PRESETS.length}
            </p>
            <span className="text-[11px] sm:text-xs font-medium text-teal-700 dark:text-teal-300">
              Studio →
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-3 sm:p-4 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors flex flex-col justify-between gap-1.5 sm:gap-2"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              Sessions
            </p>
            <p className="text-xl sm:text-3xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {db.sessions.length}
            </p>
            <span className="text-[11px] sm:text-xs font-medium text-teal-700 dark:text-teal-300">
              Journal →
            </span>
          </button>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="space-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {item.step}.
                </span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Modules Directory */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
            All 10 tools in one place
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Jump directly to any workspace—everything runs locally via Web Audio.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {interactiveModules.map((mod) => {
            const Icon = MODULE_ICONS[mod.id] || Sparkles;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-4 sm:p-5 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      <Icon className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
                      <span>{mod.title}</span>
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {mod.group}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.summary}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300">
                  <span>Open</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Creator & Connect Section */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Created by {SOCIAL_LINKS.creatorHandle}
            </p>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Connect with {SOCIAL_LINKS.creatorHandle}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            FreqNadi v1.0 · Local Web Audio Engine · Not a medical device
          </p>
        </div>
        <CreatorLinks />
      </section>
    </div>
  );
}
