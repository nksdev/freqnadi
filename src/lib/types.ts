export type ViewId =
  | 'home'
  | 'chakras'
  | 'studio'
  | 'discovery'
  | 'profile'
  | 'mixer'
  | 'meditation'
  | 'lab'
  | 'experiment'
  | 'journal'
  | 'library';

export type ChakraMappingMode = 'solfeggio' | 'note';
export type ChakraTextureMode = 'tone' | 'bowl' | 'tanpura' | 'binaural';

export type SoundType =
  | 'tone'
  | 'binaural'
  | 'monaural'
  | 'isochronic'
  | 'am'
  | 'sweep'
  | 'harmonic'
  | 'white'
  | 'pink'
  | 'brown'
  | 'blue'
  | 'violet'
  | 'rain'
  | 'ocean'
  | 'wind'
  | 'stream'
  | 'fire'
  | 'bowl'
  | 'gong'
  | 'tanpura'
  | 'bell'
  | 'melody'
  | 'silence';

export type WaveformType = 'sine' | 'triangle' | 'square' | 'sawtooth';

export interface SoundPreset {
  id: string;
  name: string;
  cat: string;
  type: SoundType;
  f: number;
  description: string;
  useSummary: string;
  benefitSummary: string;
  evidence: string;
  beat: number;
  wave: WaveformType;
  end: number;
  level: number;
  pan: number;
}

export interface CategoryGuide {
  category: string;
  tagline: string;
  bestFor: string;
  benefit: string;
  listeningTip: string;
}

export interface MixLayer {
  id: string;
  name: string;
  type: SoundType;
  f: number;
  beat: number;
  end: number;
  wave: WaveformType;
  level: number;
  pan: number;
}

export type ScanMode = 'linear' | 'blind' | 'octave' | 'manual';

export type ScanPurpose =
  | 'Relaxation'
  | 'Focus'
  | 'Meditation'
  | 'Sleep ambience'
  | 'General preference';

export type ScanFeeling =
  | 'Peaceful'
  | 'Focused'
  | 'Pleasant'
  | 'Neutral'
  | 'Uncomfortable';

export interface RatingEntry {
  id: string;
  date: string;
  f: number;
  rating: number;
  feeling: ScanFeeling | string;
  note: string;
  purpose: ScanPurpose | string;
  scan: string;
  trial: number;
  hidden: boolean;
}

export interface ProfileAggregate {
  f: number;
  purpose: string;
  n: number;
  avg: number;
  last: RatingEntry;
}

export interface SavedMix {
  name: string;
  layers: MixLayer[];
}

export interface SessionEntry {
  date: string;
  label: string;
  seconds: number;
}

export interface JournalEntry {
  date: string;
  mood: string;
  text: string;
}

export interface TestEntry {
  date: string;
  condition: string;
  type: string;
  result: number | string;
  unit: string;
}

export interface FreqNadiDB {
  ratings: RatingEntry[];
  mixes: SavedMix[];
  sessions: SessionEntry[];
  journal: JournalEntry[];
  tests: TestEntry[];
  favorites: string[];
}

export interface PracticeDayBucket {
  dateKey: string;
  label: string;
  minutes: number;
  sessions: number;
}

export interface PracticeStats {
  streakDays: number;
  weekMinutes: number;
  totalMinutes: number;
  last7Days: PracticeDayBucket[];
}

export interface PitchMatchResult {
  detectedHz: number;
  targetHz: number;
  matchedOctaveHz: number;
  cents: number;
  status: 'silent' | 'in-tune' | 'flat' | 'sharp';
  accuracyPct: number;
}

export type SharePayload =
  | { kind: 'mix'; name: string; layers: MixLayer[] }
  | { kind: 'routine'; name: string; stages: RoutineStage[] };

export interface RoutineStage {
  id: string;
  minutes: number;
}

export type MathPatternMode = 'harmonic' | 'octave' | 'golden' | 'fib' | 'pyth';

export type TextEncodeMode = 'map' | 'fsk';

export type PlaybackMode = 'idle' | 'session' | 'scan' | 'mix' | 'routine' | 'file' | 'text';

export interface ResearchArticle {
  id: string;
  title: string;
  evidenceLevel: string;
  summary: string;
  url: string;
}

export interface SpectralPeak {
  f: number;
  db: number;
}

export interface ScanConfigResult {
  list: number[];
  d: number;
  m: ScanMode;
  error?: string;
}
