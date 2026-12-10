import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  AudioLines,
  BookOpen,
  Compass,
  FlaskConical,
  Headphones,
  Home,
  LayoutGrid,
  Maximize2,
  Menu,
  Moon,
  NotebookPen,
  Orbit,
  Search,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Timer,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { CreatorLinks } from './components/CreatorLinks';
import { HeadphoneCheckModal } from './components/HeadphoneCheckModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickFinderModal } from './components/QuickFinderModal';
import { SleepTimerModal } from './components/SleepTimerModal';
import { ZenModeOverlay } from './components/ZenModeOverlay';
import { ChakrasView } from './components/views/ChakrasView';
import { DiscoveryView, type DiscoveryFormState } from './components/views/DiscoveryView';
import { ExperimentView } from './components/views/ExperimentView';
import { HomeView } from './components/views/HomeView';
import { JournalView } from './components/views/JournalView';
import { LabView } from './components/views/LabView';
import { LibraryView } from './components/views/LibraryView';
import { MeditationView } from './components/views/MeditationView';
import { MixerView } from './components/views/MixerView';
import { ProfileView } from './components/views/ProfileView';
import { StudioView } from './components/views/StudioView';
import { FreqNadiAudioEngine } from './lib/audioEngine';
import {
  buildChakraPlayLayers,
  buildScanConfig,
  clamp,
  computeRemainingSeconds,
  decodeSharePayload,
  formatTime,
  shuffleArray,
  stamp,
  uid,
  validateLayer,
} from './lib/audioLogic';
import { CHAKRAS, NAV_MODULES, lookupPreset, type QuickGoal } from './lib/presets';
import { THEME_KEY, downloadBlob, loadDB, saveDB } from './lib/storage';
import type {
  FreqNadiDB,
  MixLayer,
  PlaybackMode,
  RoutineStage,
  SavedMix,
  ScanFeeling,
  ScanPurpose,
  SoundType,
  ViewId,
} from './lib/types';

const VIEW_ICONS: Record<ViewId, typeof Home> = {
  home: Home,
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

const MOBILE_PRIMARY_TABS: ViewId[] = ['home', 'chakras', 'studio', 'discovery'];

export default function App() {
  const initialData = useMemo(() => loadDB(), []);
  const [db, setDb] = useState<FreqNadiDB>(initialData.db);
  const [storageAvailable, setStorageAvailable] = useState<boolean>(initialData.storageAvailable);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [viewHistory, setViewHistory] = useState<ViewId[]>([]);
  const [notice, setNotice] = useState<string>('Ready. Start with low device volume.');
  const [volumePct, setVolumePct] = useState<number>(8);
  const [playback, setPlayback] = useState<{
    mode: PlaybackMode;
    label: string;
    isPlaying: boolean;
    endTimeMs: number | null;
  }>({
    mode: 'idle',
    label: '',
    isPlaying: false,
    endTimeMs: null,
  });
  const [playbackRemainingSec, setPlaybackRemainingSec] = useState<number | null>(null);

  // Theme state (defaults to dark, synced with <html>.dark)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) !== 'light';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Responsive drawers, Quick Finder & new local tools
  const [tabletMenuOpen, setTabletMenuOpen] = useState<boolean>(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [quickFinderOpen, setQuickFinderOpen] = useState<boolean>(false);
  const [sleepTimerOpen, setSleepTimerOpen] = useState<boolean>(false);
  const [sleepEndMs, setSleepEndMs] = useState<number | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sleepFadeSec, setSleepFadeSec] = useState<number>(20);
  const [zenOpen, setZenOpen] = useState<boolean>(false);
  const [zenAccentHex, setZenAccentHex] = useState<string>('#2DD4BF');
  const [headphoneCheckOpen, setHeadphoneCheckOpen] = useState<boolean>(false);
  const [stopSignal, setStopSignal] = useState<number>(0);

  const sleepFadeTriggeredRef = useRef<boolean>(false);
  const playbackRef = useRef(playback);
  playbackRef.current = playback;

  // Cross-view deep links (Home goals & Quick Finder -> exact chakra or studio sound)
  const [selectedChakraId, setSelectedChakraId] = useState<string | undefined>(undefined);
  const [studioCategory, setStudioCategory] = useState<string | undefined>(undefined);
  const [studioPresetId, setStudioPresetId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickFinderOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Mixer layers & Meditation routine stages
  const [layers, setLayers] = useState<MixLayer[]>([]);
  const [selectedMantra, setSelectedMantra] = useState<string | undefined>(undefined);
  const [stages, setStages] = useState<RoutineStage[]>([
    { id: 'root', minutes: 5 },
    { id: 'beat6', minutes: 5 },
    { id: 'silence', minutes: 3 },
  ]);

  // Discovery scanner state
  const [scanForm, setScanForm] = useState<DiscoveryFormState>({
    start: '100',
    end: '1000',
    step: '10',
    dwell: '5',
    mode: 'linear',
    purpose: 'Relaxation',
  });
  const [scanList, setScanList] = useState<number[]>([]);
  const [scanIdx, setScanIdx] = useState<number>(0);
  const [scanRunning, setScanRunning] = useState<boolean>(false);
  const [scanBlind, setScanBlind] = useState<boolean>(false);
  const [scanId, setScanId] = useState<string>('');
  const [scanPurpose, setScanPurpose] = useState<ScanPurpose>('Relaxation');
  const [scanDwell, setScanDwell] = useState<number>(5);
  const [scanStateText, setScanStateText] = useState<string>('No active scan');
  const [scanRating, setScanRating] = useState<number>(7);
  const [scanFeeling, setScanFeeling] = useState<ScanFeeling>('Peaceful');
  const [scanNote, setScanNote] = useState<string>('');

  // Refs for scan callbacks to avoid stale closures
  const scanRef = useRef({
    list: scanList,
    idx: scanIdx,
    running: scanRunning,
    blind: scanBlind,
    scanId,
    dwell: scanDwell,
  });
  scanRef.current = {
    list: scanList,
    idx: scanIdx,
    running: scanRunning,
    blind: scanBlind,
    scanId,
    dwell: scanDwell,
  };

  const persistDb = useCallback((updater: (prev: FreqNadiDB) => FreqNadiDB) => {
    setDb((prev) => {
      const next = updater(prev);
      setStorageAvailable(saveDB(next));
      return next;
    });
  }, []);

  // Singleton audio engine
  const engineRef = useRef<FreqNadiAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new FreqNadiAudioEngine({
      onStatus: () => {},
      onPlaybackChange: () => {},
      onSessionComplete: () => {},
    });
  }
  const engine = engineRef.current;

  useEffect(() => {
    engine.setCallbacks({
      onStatus: (m) => setNotice(m),
      onPlaybackChange: (state) => setPlayback(state),
      onSessionComplete: (label, seconds) => {
        persistDb((prev) => ({
          ...prev,
          sessions: [{ date: stamp(), label, seconds }, ...prev.sessions],
        }));
        setNotice(`Completed: ${label}`);
      },
    });
  }, [engine, persistDb]);

  useEffect(() => {
    engine.setMasterVolume(volumePct);
  }, [engine, volumePct]);

  useEffect(() => {
    // Only release microphone on pagehide for privacy; keep audio playing when screen locks or app backgrounds!
    const onPageHide = () => {
      engine.stopMic();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      engine.stopSound(false);
      engine.stopMic();
    };
  }, [engine]);

  // Keep screen awake during full-screen Zen Visual Mode (optional API, releases cleanly when closed)
  useEffect(() => {
    if (!zenOpen) return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const requestLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // unsupported or battery saver blocked
      }
    };
    void requestLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') void requestLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [zenOpen]);

  const activeViewRef = useRef<ViewId>(activeView);
  activeViewRef.current = activeView;
  const viewHistoryRef = useRef<ViewId[]>(viewHistory);
  viewHistoryRef.current = viewHistory;

  const navigate = useCallback((view: ViewId, options?: { fromPopState?: boolean }) => {
    const prev = activeViewRef.current;
    if (view !== prev) {
      if (!options?.fromPopState) {
        setViewHistory((hist) => [...hist.slice(-29), prev]);
        try {
          window.history.pushState({ freqnadiView: view }, '');
        } catch {
          // ignore in sandboxed iframes
        }
      }
      setActiveView(view);
    }
    setTabletMenuOpen(false);
    setMobileSheetOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleGoBack = useCallback(() => {
    if (zenOpen) {
      setZenOpen(false);
      return;
    }
    if (quickFinderOpen) {
      setQuickFinderOpen(false);
      return;
    }
    if (sleepTimerOpen) {
      setSleepTimerOpen(false);
      return;
    }
    if (headphoneCheckOpen) {
      setHeadphoneCheckOpen(false);
      return;
    }
    if (mobileSheetOpen) {
      setMobileSheetOpen(false);
      return;
    }
    if (tabletMenuOpen) {
      setTabletMenuOpen(false);
      return;
    }

    const hist = viewHistoryRef.current;
    if (hist.length > 0) {
      const target = hist[hist.length - 1];
      setViewHistory((prev) => prev.slice(0, -1));
      setActiveView(target);
      window.scrollTo({ top: 0, behavior: 'auto' });
      try {
        window.history.replaceState({ freqnadiView: target }, '');
      } catch {
        // ignore
      }
      return;
    }

    if (activeViewRef.current !== 'home') {
      setActiveView('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
      try {
        window.history.replaceState({ freqnadiView: 'home' }, '');
      } catch {
        // ignore
      }
    }
  }, [
    zenOpen,
    quickFinderOpen,
    sleepTimerOpen,
    headphoneCheckOpen,
    mobileSheetOpen,
    tabletMenuOpen,
  ]);

  // Keep browser Back button & iPhone Safari edge-swipe synced with in-app views
  useEffect(() => {
    try {
      if (!window.history.state?.freqnadiView) {
        window.history.replaceState({ freqnadiView: activeViewRef.current }, '');
      }
    } catch {
      // ignore
    }

    const validViews = new Set<ViewId>(NAV_MODULES.map((m) => m.id));
    const onPopState = (e: PopStateEvent) => {
      const stateView = e.state?.freqnadiView as ViewId | undefined;
      if (stateView && validViews.has(stateView)) {
        setViewHistory((prev) => prev.slice(0, -1));
        setActiveView(stateView);
        setTabletMenuOpen(false);
        setMobileSheetOpen(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      if (activeViewRef.current !== 'home') {
        setActiveView('home');
        setViewHistory([]);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Favorites toggle (stored locally in FreqNadiDB.favorites)
  const favorites = db.favorites ?? [];
  const handleToggleFavorite = useCallback(
    (favKey: string) => {
      let added = false;
      persistDb((prev) => {
        const current = prev.favorites ?? [];
        if (current.includes(favKey)) {
          return { ...prev, favorites: current.filter((k) => k !== favKey) };
        }
        added = true;
        return { ...prev, favorites: [favKey, ...current] };
      });
      setNotice(added ? 'Saved to your favorites.' : 'Removed from favorites.');
    },
    [persistDb],
  );

  // Wall-clock Sleep Timer with native hardware Web Audio fade-out (works even when screen turns off)
  const handleStartSleepTimer = useCallback(
    (minutes: number, fadeSec: number) => {
      const totalSec = Math.max(30, Math.round(minutes * 60));
      const endMs = Date.now() + totalSec * 1000;
      sleepFadeTriggeredRef.current = false;
      setSleepFadeSec(fadeSec);
      setSleepEndMs(endMs);
      setSleepRemainingSec(totalSec);
      engine.scheduleSleepFade(endMs, fadeSec);
      setNotice(
        `Sleep timer active: ${minutes} min (${fadeSec}s gentle fade-out · keeps running with screen off).`,
      );
    },
    [engine],
  );

  const handleCancelSleepTimer = useCallback(() => {
    sleepFadeTriggeredRef.current = false;
    setSleepEndMs(null);
    setSleepRemainingSec(null);
    engine.cancelSleepFade();
    setNotice('Sleep timer cancelled.');
  }, [engine]);

  // Unified drift-free wall-clock ticker for BOTH Playback countdown & Sleep Timer (re-syncs immediately on screen wake)
  useEffect(() => {
    if (!playback.isPlaying && sleepEndMs === null) {
      setPlaybackRemainingSec(null);
      setSleepRemainingSec(null);
      return;
    }

    const syncTimers = () => {
      const now = Date.now();
      engine.syncPlaybackClock();

      if (playbackRef.current.isPlaying && playbackRef.current.endTimeMs) {
        setPlaybackRemainingSec(computeRemainingSeconds(playbackRef.current.endTimeMs, now));
      } else {
        setPlaybackRemainingSec(null);
      }

      if (sleepEndMs !== null) {
        const rem = computeRemainingSeconds(sleepEndMs, now);
        if (rem <= 0) {
          sleepFadeTriggeredRef.current = false;
          setSleepEndMs(null);
          setSleepRemainingSec(null);
          engine.cancelSleepFade();
          if (playbackRef.current.isPlaying) {
            engine.stopSound(false);
          }
          setNotice('Sleep timer complete. Playback gently stopped.');
        } else {
          setSleepRemainingSec(rem);
          if (
            rem <= sleepFadeSec &&
            !sleepFadeTriggeredRef.current &&
            playbackRef.current.isPlaying
          ) {
            sleepFadeTriggeredRef.current = true;
            setNotice(`Sleep timer fading out gently (${rem}s left)...`);
          }
        }
      } else {
        setSleepRemainingSec(null);
      }
    };

    syncTimers();
    const id = window.setInterval(syncTimers, 500);
    document.addEventListener('visibilitychange', syncTimers);
    window.addEventListener('focus', syncTimers);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncTimers);
      window.removeEventListener('focus', syncTimers);
    };
  }, [playback.isPlaying, playback.endTimeMs, sleepEndMs, sleepFadeSec, engine]);

  // Zero-server shareable mix & routine URL hash loader (#share=<token>)
  useEffect(() => {
    const tryLoadShareHash = () => {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#share=')) return;
      const token = hash.slice(7);
      const payload = decodeSharePayload(token);
      if (!payload) {
        setNotice('Could not read shared link — the link may be incomplete.');
        return;
      }
      if (payload.kind === 'mix') {
        engine.stopSound(false);
        setLayers(payload.layers);
        navigate('mixer');
        setNotice(
          `Loaded shared mix "${payload.name}" (${payload.layers.length} layer${payload.layers.length === 1 ? '' : 's'}).`,
        );
      } else {
        setStages(payload.stages);
        navigate('meditation');
        setNotice(
          `Loaded shared routine "${payload.name}" (${payload.stages.length} stage${payload.stages.length === 1 ? '' : 's'}).`,
        );
      }
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore history API errors in sandboxed iframes
      }
    };

    tryLoadShareHash();
    window.addEventListener('hashchange', tryLoadShareHash);
    return () => window.removeEventListener('hashchange', tryLoadShareHash);
  }, [engine, navigate]);

  const handleStopAll = useCallback(() => {
    engine.cancelSleepFade();
    engine.stopSound(true);
    engine.stopMic();
    sleepFadeTriggeredRef.current = false;
    setSleepEndMs(null);
    setSleepRemainingSec(null);
    setPlaybackRemainingSec(null);
    setScanRunning(false);
    if (scanRef.current.list.length > 0) {
      setScanStateText('Stopped');
    }
    setStopSignal((s) => s + 1);
    document.querySelectorAll('audio').forEach((a) => a.pause());
  }, [engine]);

  // Discovery logic
  const finishScan = useCallback(
    (activeScanId?: string) => {
      const targetId = activeScanId ?? scanRef.current.scanId;
      engine.stopSound(false);
      setScanRunning(false);
      setScanBlind(false);
      persistDb((prev) => ({
        ...prev,
        ratings: prev.ratings.map((r) => (r.scan === targetId ? { ...r, hidden: false } : r)),
      }));
      setScanStateText('Scan ended; results available in profile.');
      setNotice('Scan ended. Review personal profile.');
    },
    [engine, persistDb],
  );

  const playTrialAt = useCallback(
    (
      list: number[],
      idx: number,
      auto: boolean,
      blindMode: boolean,
      dwellSec: number,
      currentScanId: string,
    ) => {
      if (!list.length || idx < 0 || idx >= list.length) return;
      setScanIdx(idx);
      setScanRunning(auto);
      const f = list[idx];
      setScanStateText(auto ? 'Scanning' : 'Listening');
      const layer = validateLayer({
        type: f ? 'tone' : 'silence',
        f,
        level: 100,
        wave: 'sine',
        pan: 0,
      });
      engine.playLayers(
        [layer],
        dwellSec,
        blindMode ? `Blind trial ${idx + 1}` : f === 0 ? 'Silence' : `${f} Hz`,
        'scan',
        () => {
          if (auto && scanRef.current.running) {
            if (idx + 1 >= list.length) {
              finishScan(currentScanId);
            } else {
              playTrialAt(list, idx + 1, true, blindMode, dwellSec, currentScanId);
            }
          } else {
            setScanStateText('Trial finished; rate or replay.');
          }
        },
      );
    },
    [engine, finishScan],
  );

  const handleStartScan = () => {
    const cfg = buildScanConfig({
      start: Number(scanForm.start),
      end: Number(scanForm.end),
      step: Number(scanForm.step),
      dwell: Number(scanForm.dwell),
      mode: scanForm.mode,
    });
    if (cfg.error) {
      setNotice(cfg.error);
      return;
    }
    if (scanBlind && scanList.length) {
      finishScan(scanId);
    }
    const isBlind = cfg.m === 'blind';
    const nextList = isBlind ? shuffleArray(cfg.list) : cfg.list.slice();
    const nextScanId = uid();

    setScanList(nextList);
    setScanBlind(isBlind);
    setScanId(nextScanId);
    setScanPurpose(scanForm.purpose);
    setScanDwell(cfg.d);
    setScanIdx(0);
    playTrialAt(nextList, 0, cfg.m !== 'manual', isBlind, cfg.d, nextScanId);
  };

  const handleToggleScanPause = () => {
    if (!scanList.length) return;
    if (playback.mode === 'scan' && playback.isPlaying) {
      engine.stopSound(false);
      setScanRunning(false);
      setScanStateText('Paused');
    } else {
      playTrialAt(scanList, scanIdx, true, scanBlind, scanDwell, scanId);
    }
  };

  const handleMarkAndSave = () => {
    if (!scanList.length) {
      setNotice('Start a scan first.');
      return;
    }
    engine.stopSound(false);
    setScanRunning(false);
    const f = scanList[scanIdx];
    persistDb((prev) => ({
      ...prev,
      ratings: [
        ...prev.ratings.filter((r) => !(r.scan === scanId && r.trial === scanIdx)),
        {
          id: uid(),
          date: stamp(),
          f,
          rating: scanRating,
          feeling: scanFeeling,
          note: scanNote,
          purpose: scanPurpose,
          scan: scanId,
          trial: scanIdx,
          hidden: scanBlind,
        },
      ],
    }));
    setScanStateText('Saved. Next or replay when ready.');
    setScanNote('');
    setNotice(scanBlind ? 'Blind preference saved.' : `Saved ${f} Hz preference.`);
  };

  // Mixer handlers
  const handleAddToMix = (raw: Partial<MixLayer> & { type: SoundType }) => {
    if (layers.length >= 8) {
      setNotice('Maximum 8 layers.');
      return;
    }
    if (playback.mode === 'mix') engine.stopSound(false);
    const next = validateLayer({ ...raw, id: uid() });
    setLayers((prev) => [...prev, next]);
    navigate('mixer');
    setNotice(`Added "${next.name}" to mixer.`);
  };

  const handleUpdateLayer = (index: number, field: 'f' | 'level' | 'pan', value: number) => {
    setLayers((prev) => {
      const next = prev.slice();
      const target = { ...next[index] };
      if (field === 'pan') target.pan = clamp(value, -1, 1);
      else if (field === 'f') target.f = clamp(value, 20, 2000);
      else target.level = clamp(value, 0, 100);
      next[index] = target;

      if (playback.mode === 'mix') {
        if (field === 'f') {
          engine.stopSound(false);
          setNotice('Frequency changed. Replay to hear updated mix.');
        } else {
          engine.updateLiveMixLayer(index, field, target[field], next.length);
        }
      }
      return next;
    });
  };

  const handlePlayRoutine = useCallback(
    (routineStages: RoutineStage[]) => {
      if (!routineStages.length) {
        setNotice('Add stages first.');
        return;
      }
      const copy = routineStages.map((s) => ({ ...s }));
      const totalSeconds = copy.reduce((sum, s) => sum + s.minutes * 60, 0);
      if (totalSeconds > 3600) {
        setNotice('Maximum routine length: 60 minutes.');
        return;
      }
      const runStage = (idx: number) => {
        if (idx >= copy.length) {
          persistDb((prev) => ({
            ...prev,
            sessions: [
              { date: stamp(), label: 'Custom routine', seconds: totalSeconds },
              ...prev.sessions,
            ],
          }));
          setNotice('Completed: Custom routine');
          return;
        }
        const stage = copy[idx];
        const preset = lookupPreset(stage.id);
        engine.playLayers(
          [preset],
          stage.minutes * 60,
          `Stage ${idx + 1}/${copy.length} · ${preset.name}`,
          'routine',
          () => runStage(idx + 1),
        );
      };
      runStage(0);
    },
    [engine, persistDb],
  );

  const handleStartChakraJourney = () => {
    const chakraStages = CHAKRAS.map((c) => ({ id: c.id, minutes: 5 }));
    setStages(chakraStages);
    navigate('meditation');
    handlePlayRoutine(chakraStages);
  };

  const handleSelectGoal = (goal: QuickGoal) => {
    if (goal.chakraId) {
      setSelectedChakraId(goal.chakraId);
    }
    if (goal.studioCategory) {
      setStudioCategory(goal.studioCategory);
    }
    if (goal.presetId) {
      setStudioPresetId(goal.presetId);
    }
    navigate(goal.targetView);
  };

  const currentModule = NAV_MODULES.find((m) => m.id === activeView) || NAV_MODULES[0];
  const groups = ['Explore', 'Practice', 'Analyse', 'Reflect'] as const;

  return (
    <div className="min-h-[100dvh] bg-[#F6F8F9] dark:bg-[#090D14] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 border-r border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#0D131E] z-30">
        <div className="px-5 h-16 flex items-center border-b border-slate-200/90 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-md"
          >
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              namanmic{' '}
              <span className="text-teal-700 dark:text-teal-300">FreqNadi</span>
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary workspaces"
          className="flex-1 overflow-y-auto custom-scroll px-3 py-4 space-y-5"
        >
          {groups.map((group) => (
            <div key={group} className="space-y-1">
              <div className="px-3 text-xs font-medium text-slate-400 dark:text-slate-500">
                {group}
              </div>
              {NAV_MODULES.filter((m) => m.group === group).map((mod) => {
                const Icon = VIEW_ICONS[mod.id];
                const active = activeView === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => navigate(mod.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{mod.title}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200/90 dark:border-slate-800/90 space-y-2.5">
          <PWAInstallButton compact />
          <CreatorLinks compact />
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Local Web Audio · Offline-ready · Not medical
          </p>
        </div>
      </aside>

      {/* Tablet Slide-over Sidebar (md to lg) */}
      {tabletMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setTabletMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[272px] h-full bg-white dark:bg-[#0D131E] border-r border-slate-200 dark:border-slate-800 flex flex-col animate-drawer-left"
          >
            <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                namanmic <span className="text-teal-700 dark:text-teal-300">FreqNadi</span>
              </span>
              <button
                type="button"
                onClick={() => setTabletMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {groups.map((group) => (
                <div key={group} className="space-y-1">
                  <div className="px-3 text-xs font-medium text-slate-400">{group}</div>
                  {NAV_MODULES.filter((m) => m.group === group).map((mod) => {
                    const Icon = VIEW_ICONS[mod.id];
                    const active = activeView === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => navigate(mod.id)}
                        className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                          active
                            ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{mod.title}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <PWAInstallButton compact />
              <CreatorLinks compact />
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-[252px] min-w-0">
        {/* Sticky Top Bar with iOS notch safe-area + real Back navigation */}
        <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D131E]/95 backdrop-blur-md">
          <div className="h-[52px] md:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 min-w-0">
            {/* Left: Back button when inside a sub-view, Brand on Home mobile/tablet, View title on desktop */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setTabletMenuOpen(true)}
                aria-label="Open navigation menu"
                className="hidden md:inline-flex lg:hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>

              {activeView !== 'home' ? (
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    aria-label="Go back"
                    data-testid="header-back-btn"
                    className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    <span className="sm:hidden">{currentModule.shortTitle}</span>
                    <span className="hidden sm:inline">{currentModule.title}</span>
                  </span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="lg:hidden font-display text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
                  >
                    namanmic <span className="text-teal-700 dark:text-teal-300">FreqNadi</span>
                  </button>
                  <span className="hidden lg:inline text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                    {currentModule.title}
                  </span>
                </>
              )}
            </div>

          {/* Center/Right: Quick Finder + Session Tools (md+) + Master Volume (md+) + Stop All + Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setQuickFinderOpen(true)}
              aria-label="Find sounds, chakras, or tools"
              className="min-h-[38px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 px-2.5 sm:px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline whitespace-nowrap">Quick find...</span>
              <span className="hidden xl:inline font-mono text-[10px] text-slate-400 dark:text-slate-500">
                ⌘K
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSleepTimerOpen(true)}
              aria-label="Sleep timer with gentle fade-out"
              title="Sleep timer with gentle fade-out"
              className={`hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                sleepRemainingSec
                  ? 'border-teal-500/60 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-mono tabular-nums'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60'
              }`}
            >
              <Timer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
              {sleepRemainingSec ? (
                <span data-testid="header-sleep-countdown">{formatTime(sleepRemainingSec)}</span>
              ) : (
                <span className="hidden xl:inline">Sleep</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setHeadphoneCheckOpen(true)}
              aria-label="Headphone stereo and comfort check"
              title="Headphone stereo L/R & comfort check"
              className="hidden md:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors shrink-0"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setZenAccentHex('#2DD4BF');
                setZenOpen(true);
              }}
              aria-label="Open full-screen Zen visual mode"
              title="Full-screen Zen visual mode"
              className="hidden md:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors shrink-0"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <label className="hidden md:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Master volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={volumePct}
                onChange={(e) => setVolumePct(Number(e.target.value))}
                aria-label="Master volume"
                className="w-20 lg:w-24"
              />
              <span className="font-mono tabular-nums w-8 text-right text-slate-800 dark:text-slate-200">
                {volumePct}%
              </span>
            </label>

            <button
              type="button"
              onClick={handleStopAll}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                playback.isPlaying
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'border border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-300 hover:border-rose-400/70'
              }`}
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span className="hidden sm:inline">Stop all</span>
              <span className="sm:hidden">Stop</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors shrink-0"
            >
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 pb-safe-lg md:pb-12 min-w-0">
          {/* Live Status / Active Now Playing & Real-Time Countdown Strip */}
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs pb-3 border-b ${
              playback.isPlaying || sleepRemainingSec
                ? 'rounded-xl border border-teal-500/40 bg-teal-50/70 dark:bg-teal-950/35 px-3.5 py-2.5 text-teal-900 dark:text-teal-100'
                : 'text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-800/70'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto sm:flex-1">
              {playback.isPlaying && (
                <span className="inline-flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
                  <span className="w-0.5 h-2 bg-teal-600 dark:bg-teal-300 rounded-full animate-bounce" />
                  <span className="w-0.5 h-3 bg-teal-600 dark:bg-teal-300 rounded-full animate-bounce [animation-delay:120ms]" />
                  <span className="w-0.5 h-1.5 bg-teal-600 dark:bg-teal-300 rounded-full animate-bounce [animation-delay:240ms]" />
                </span>
              )}
              <span className="break-words leading-snug font-medium">{notice}</span>
            </div>

            {playback.isPlaying || sleepRemainingSec ? (
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                <div className="flex items-center gap-1.5">
                  {playback.isPlaying && playbackRemainingSec !== null && (
                    <span
                      data-testid="live-playback-timer"
                      className="font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/70 border border-teal-500/30 text-teal-800 dark:text-teal-200 whitespace-nowrap"
                    >
                      {formatTime(playbackRemainingSec)}
                    </span>
                  )}
                  {sleepRemainingSec !== null ? (
                    <button
                      type="button"
                      onClick={() => setSleepTimerOpen(true)}
                      data-testid="live-sleep-timer"
                      className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded-md bg-teal-700/15 dark:bg-teal-300/15 border border-teal-600/35 dark:border-teal-400/35 text-teal-800 dark:text-teal-200 whitespace-nowrap"
                    >
                      <Timer className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Sleep {formatTime(sleepRemainingSec)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSleepTimerOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 dark:text-teal-200 hover:underline whitespace-nowrap"
                    >
                      <Timer className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Timer</span>
                    </button>
                  )}
                </div>
                {playback.isPlaying && (
                  <div className="flex items-center gap-2.5">
                    <span className="md:hidden font-mono tabular-nums text-[11px] text-teal-800 dark:text-teal-200 whitespace-nowrap">
                      Vol {volumePct}%
                    </span>
                    <button
                      type="button"
                      onClick={handleStopAll}
                      className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline whitespace-nowrap"
                    >
                      Stop
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500 hidden sm:inline shrink-0">
                {storageAvailable ? 'Local storage active' : 'Storage unavailable · export backups'}
              </span>
            )}
          </div>

          <div key={activeView} className="animate-view-enter">
              {activeView === 'home' && (
                <HomeView
                  db={db}
                  favorites={favorites}
                  sleepRemainingSec={sleepRemainingSec}
                  onNavigate={navigate}
                  onSelectGoal={handleSelectGoal}
                  onOpenQuickFinder={() => setQuickFinderOpen(true)}
                  onOpenChakra={(chakraId) => {
                    setSelectedChakraId(chakraId);
                    navigate('chakras');
                  }}
                  onPlayChakra={(chakraId) => {
                    const c = CHAKRAS.find((item) => item.id === chakraId);
                    if (!c) return;
                    setSelectedChakraId(c.id);
                    const lyrs = buildChakraPlayLayers(c, 'solfeggio', 'bowl');
                    engine.playLayers(lyrs, 300, `${c.sanskrit} · ${c.hz} Hz`);
                  }}
                  onOpenPreset={(preset) => {
                    setStudioCategory(preset.cat);
                    setStudioPresetId(preset.id);
                    navigate('studio');
                  }}
                  onQuickPlayPreset={(preset) => {
                    setStudioCategory(preset.cat);
                    setStudioPresetId(preset.id);
                    engine.playLayers([preset], 300, preset.name);
                  }}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenZen={() => {
                    setZenAccentHex('#2DD4BF');
                    setZenOpen(true);
                  }}
                  onOpenSleepTimer={() => setSleepTimerOpen(true)}
                  onOpenHeadphoneCheck={() => setHeadphoneCheckOpen(true)}
                />
              )}

              {activeView === 'chakras' && (
                <ChakrasView
                  engine={engine}
                  initialChakraId={selectedChakraId}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onPlayLayers={(lyrs, sec, label) => engine.playLayers(lyrs, sec, label)}
                  onAddToMix={handleAddToMix}
                  onStartGuidedJourney={(journeyStages, label) => {
                    setStages(journeyStages);
                    setNotice(`Starting ${label}`);
                    handlePlayRoutine(journeyStages);
                  }}
                  onPracticeMantra={(mantraOption) => {
                    setSelectedMantra(mantraOption);
                    navigate('meditation');
                    setNotice(`Selected ${mantraOption} in Mantra & Japa counter.`);
                  }}
                  onOpenZen={(accent) => {
                    setZenAccentHex(accent);
                    setZenOpen(true);
                  }}
                  onNotify={setNotice}
                />
              )}

              {activeView === 'studio' && (
                <StudioView
                  initialCategory={studioCategory}
                  initialPresetId={studioPresetId}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onPlayLayers={(lyrs, sec, label) => engine.playLayers(lyrs, sec, label)}
                  onAddToMix={handleAddToMix}
                  onStartChakraJourney={handleStartChakraJourney}
                  onNavigate={navigate}
                  onOpenZen={() => {
                    setZenAccentHex('#2DD4BF');
                    setZenOpen(true);
                  }}
                  onOpenHeadphoneCheck={() => setHeadphoneCheckOpen(true)}
                />
              )}

              {activeView === 'discovery' && (
                <DiscoveryView
                  form={scanForm}
                  setForm={setScanForm}
                  session={{
                    list: scanList,
                    idx: scanIdx,
                    running: scanRunning,
                    blind: scanBlind,
                    scanId,
                    purpose: scanPurpose,
                    dwell: scanDwell,
                    stateText: scanStateText,
                    isAudioPlaying: playback.mode === 'scan' && playback.isPlaying,
                  }}
                  rating={scanRating}
                  setRating={setScanRating}
                  feeling={scanFeeling}
                  setFeeling={setScanFeeling}
                  note={scanNote}
                  setNote={setScanNote}
                  onStartScan={handleStartScan}
                  onTogglePause={handleToggleScanPause}
                  onPrev={() => {
                    if (scanList.length) {
                      playTrialAt(
                        scanList,
                        Math.max(0, scanIdx - 1),
                        false,
                        scanBlind,
                        scanDwell,
                        scanId,
                      );
                    }
                  }}
                  onReplay={() => {
                    if (scanList.length) {
                      playTrialAt(scanList, scanIdx, false, scanBlind, scanDwell, scanId);
                    }
                  }}
                  onNext={() => {
                    if (!scanList.length) return;
                    if (scanIdx >= scanList.length - 1) {
                      finishScan(scanId);
                    } else {
                      playTrialAt(scanList, scanIdx + 1, false, scanBlind, scanDwell, scanId);
                    }
                  }}
                  onMarkAndSave={handleMarkAndSave}
                  onReveal={() => {
                    if (scanList.length) finishScan(scanId);
                  }}
                  onNavigate={navigate}
                />
              )}

              {activeView === 'profile' && (
                <ProfileView
                  db={db}
                  onAddToMix={handleAddToMix}
                  onConfigureFineScan={(freq) => {
                    if (!freq) {
                      setNotice('Silence has no pitch.');
                      return;
                    }
                    setScanForm((prev) => ({
                      ...prev,
                      start: String(Math.max(20, Number((freq - 5).toFixed(1)))),
                      end: String(Math.min(2000, Number((freq + 5).toFixed(1)))),
                      step: '0.1',
                      mode: 'manual',
                    }));
                    navigate('discovery');
                    setNotice(`Fine scan configured around ${freq} Hz.`);
                  }}
                  onDeleteGroup={(freq, purpose) => {
                    persistDb((prev) => ({
                      ...prev,
                      ratings: prev.ratings.filter((x) => x.f !== freq || x.purpose !== purpose),
                    }));
                    setNotice('Removed frequency rating group.');
                  }}
                  onRevealAll={() => {
                    if (scanBlind) finishScan(scanId);
                    persistDb((prev) => ({
                      ...prev,
                      ratings: prev.ratings.map((r) => ({ ...r, hidden: false })),
                    }));
                    setNotice('All saved trials revealed.');
                  }}
                  onRestoreBackup={(nextDb) => {
                    persistDb(() => nextDb);
                    setNotice('Backup restored locally.');
                  }}
                  onNotify={setNotice}
                  onNavigate={navigate}
                />
              )}

              {activeView === 'mixer' && (
                <MixerView
                  layers={layers}
                  savedMixes={db.mixes}
                  onAddLayer={(raw) => {
                    if (layers.length >= 8) {
                      setNotice('Maximum 8 layers.');
                      return;
                    }
                    if (playback.mode === 'mix') engine.stopSound(false);
                    const next = validateLayer({ ...raw, id: uid() });
                    setLayers((prev) => [...prev, next]);
                    setNotice('Layer added.');
                  }}
                  onRemoveLayer={(index) => {
                    engine.stopSound(false);
                    setLayers((prev) => prev.filter((_, i) => i !== index));
                  }}
                  onUpdateLayer={handleUpdateLayer}
                  onClearLayers={() => {
                    engine.stopSound(false);
                    setLayers([]);
                  }}
                  onPlayComposite={(seconds) => {
                    if (!layers.length) {
                      setNotice('Add layers first.');
                      return;
                    }
                    engine.playLayers(layers, seconds, 'Personal composite', 'mix');
                  }}
                  onExportWav={async (seconds) => {
                    try {
                      setNotice('Rendering local WAV...');
                      const dur = Math.min(120, seconds);
                      const blob = await engine.renderMixToWav(layers, dur);
                      downloadBlob(blob, 'freqnadi-mix.wav', 'audio/wav');
                      setNotice(`WAV rendered (${Math.round(dur)} seconds).`);
                    } catch (e) {
                      setNotice(`WAV error: ${e instanceof Error ? e.message : String(e)}`);
                    }
                  }}
                  onSaveMix={(name) => {
                    if (!layers.length) {
                      setNotice('No layers to save.');
                      return;
                    }
                    const nextMix: SavedMix = {
                      name,
                      layers: layers.map((l) => validateLayer(l)),
                    };
                    persistDb((prev) => ({
                      ...prev,
                      mixes: [...prev.mixes, nextMix],
                    }));
                    setNotice(`Saved mixer "${name}".`);
                  }}
                  onLoadMix={(mix) => {
                    engine.stopSound(false);
                    setLayers(mix.layers.slice(0, 8).map((l) => validateLayer(l)));
                    setNotice(`Loaded mixer "${mix.name}".`);
                  }}
                  onDeleteMix={(index) => {
                    persistDb((prev) => ({
                      ...prev,
                      mixes: prev.mixes.filter((_, i) => i !== index),
                    }));
                    setNotice('Deleted saved mixer.');
                  }}
                  onImportMix={(imported) => {
                    engine.stopSound(false);
                    setLayers(imported);
                    setNotice('Mixer imported.');
                  }}
                  onNotify={setNotice}
                />
              )}

              {activeView === 'meditation' && (
                <MeditationView
                  stages={stages}
                  setStages={setStages}
                  onPlayRoutine={handlePlayRoutine}
                  onNotify={setNotice}
                  onNavigate={navigate}
                  stopSignal={stopSignal}
                  initialMantra={selectedMantra}
                />
              )}

              {activeView === 'lab' && (
                <LabView
                  engine={engine}
                  isDark={isDark}
                  onLoadLayersToMixer={(nextLayers, message) => {
                    engine.stopSound(false);
                    setLayers(nextLayers);
                    navigate('mixer');
                    setNotice(message);
                  }}
                  onNotify={setNotice}
                />
              )}

              {activeView === 'experiment' && (
                <ExperimentView
                  tests={db.tests}
                  onLogTest={(condition, type, result, unit) => {
                    persistDb((prev) => ({
                      ...prev,
                      tests: [{ date: stamp(), condition, type, result, unit }, ...prev.tests],
                    }));
                  }}
                  onNotify={setNotice}
                />
              )}

              {activeView === 'journal' && (
                <JournalView
                  journal={db.journal}
                  sessions={db.sessions}
                  onSaveJournal={(mood, text) => {
                    persistDb((prev) => ({
                      ...prev,
                      journal: [{ date: stamp(), mood, text }, ...prev.journal],
                    }));
                    setNotice('Journal saved locally.');
                  }}
                  onDeleteJournal={(index) => {
                    persistDb((prev) => ({
                      ...prev,
                      journal: prev.journal.filter((_, i) => i !== index),
                    }));
                    setNotice('Journal entry deleted.');
                  }}
                  onNotify={setNotice}
                />
              )}

              {activeView === 'library' && <LibraryView />}
          </div>

          {/* Quiet Footer */}
          <footer className="mt-12 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div>
              namanmic FreqNadi · v1.0 · No AI / local processing · Not a medical device.
            </div>
            <CreatorLinks compact />
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< md, safe-area aware for iPhone Home Indicator) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[60px] pt-1.5 pb-safe bg-white/95 dark:bg-[#0D131E]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800/90 grid grid-cols-5 items-center"
      >
        {MOBILE_PRIMARY_TABS.map((id) => {
          const mod = NAV_MODULES.find((m) => m.id === id)!;
          const Icon = VIEW_ICONS[id];
          const active = activeView === id && !mobileSheetOpen;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-none">{mod.shortTitle}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-label="More tools and audio settings"
          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
            mobileSheetOpen || !MOBILE_PRIMARY_TABS.includes(activeView)
              ? 'text-teal-700 dark:text-teal-300 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutGrid className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-[11px] leading-none">More</span>
        </button>
      </nav>

      {/* Mobile Bottom Sheet Drawer (All Workspaces + Master Volume + Socials) */}
      {mobileSheetOpen && (
        <div
          onClick={() => setMobileSheetOpen(false)}
          className="md:hidden fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#111824] border-t border-slate-200 dark:border-slate-800 p-5 pb-safe space-y-5 animate-sheet-up"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />

            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                All Workspaces &amp; Audio
              </h3>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close drawer"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Mobile Master Volume */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Master volume</span>
                </span>
                <span className="font-mono tabular-nums text-teal-700 dark:text-teal-300">
                  {volumePct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={volumePct}
                onChange={(e) => setVolumePct(Number(e.target.value))}
                aria-label="Mobile master volume"
                className="w-full"
              />
            </div>

            {/* Mobile Session Tools (Zen Mode, Sleep Timer, Headphone Check, Install Offline App) */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setZenAccentHex('#2DD4BF');
                    setZenOpen(true);
                  }}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 px-2 py-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Maximize2 className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Zen Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setSleepTimerOpen(true);
                  }}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 px-2 py-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Timer className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span className={sleepRemainingSec ? 'font-mono tabular-nums' : ''}>
                    {sleepRemainingSec ? formatTime(sleepRemainingSec) : 'Sleep Timer'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setHeadphoneCheckOpen(true);
                  }}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 px-2 py-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Headphones className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Stereo L/R</span>
                </button>
              </div>
              <PWAInstallButton compact />
            </div>

            {/* Full Workspace Grid (no clipped labels on iPhone) */}
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_MODULES.map((mod) => {
                const Icon = VIEW_ICONS[mod.id];
                const active = activeView === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => navigate(mod.id)}
                    className={`min-h-[52px] flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium leading-snug transition-colors ${
                      active
                        ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50/80 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="break-words">{mod.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 pb-4 border-t border-slate-200 dark:border-slate-800">
              <CreatorLinks />
            </div>
          </div>
        </div>
      )}

      {/* Unified Quick Finder Modal (Cmd/Ctrl+K or Search button) */}
      <QuickFinderModal
        open={quickFinderOpen}
        onClose={() => setQuickFinderOpen(false)}
        onNavigateView={navigate}
        onOpenChakra={(chakraId) => {
          setSelectedChakraId(chakraId);
          navigate('chakras');
        }}
        onOpenPreset={(preset) => {
          setStudioCategory(preset.cat);
          setStudioPresetId(preset.id);
          navigate('studio');
        }}
        onQuickPlayPreset={(preset) => {
          setStudioCategory(preset.cat);
          setStudioPresetId(preset.id);
          engine.playLayers([preset], 300, preset.name);
        }}
      />

      {/* Sleep Timer with Gentle Fade-Out */}
      <SleepTimerModal
        open={sleepTimerOpen}
        onClose={() => setSleepTimerOpen(false)}
        remainingSec={sleepRemainingSec}
        fadeSeconds={sleepFadeSec}
        onStartTimer={handleStartSleepTimer}
        onCancelTimer={handleCancelSleepTimer}
      />

      {/* Full-Screen Zen Visual Immersion Mode */}
      <ZenModeOverlay
        open={zenOpen}
        onClose={() => setZenOpen(false)}
        engine={engine}
        activeLabel={playback.label}
        isPlaying={playback.isPlaying}
        accentHex={zenAccentHex}
        volumePct={volumePct}
        onVolumeChange={setVolumePct}
        onStopAll={handleStopAll}
        sleepRemainingSec={sleepRemainingSec}
        onOpenSleepTimer={() => setSleepTimerOpen(true)}
      />

      {/* Headphone Stereo (L/R) & Ear Comfort Check */}
      <HeadphoneCheckModal
        open={headphoneCheckOpen}
        onClose={() => setHeadphoneCheckOpen(false)}
        engine={engine}
      />

      {/* Offline Status Toast when disconnected */}
      <OfflineIndicator />
    </div>
  );
}
