import { PRESETS, SOUND_TYPES } from './presets';
import type {
  FreqNadiDB,
  MathPatternMode,
  MixLayer,
  ProfileAggregate,
  RatingEntry,
  RoutineStage,
  ScanConfigResult,
  ScanMode,
  SoundPreset,
  SoundType,
  SpectralPeak,
  TextEncodeMode,
  WaveformType,
} from './types';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function stamp(): string {
  return new Date().toISOString();
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function labelHz(p: Pick<SoundPreset | MixLayer, 'type' | 'beat' | 'f'>): string {
  if (p.type === 'silence') return 'Silence';
  if (['binaural', 'monaural', 'isochronic', 'am'].includes(p.type)) {
    return `${p.beat} Hz beat`;
  }
  return p.f ? `${Number(p.f.toFixed(3))} Hz` : 'Noise';
}

export function validateLayer(raw: Omit<Partial<MixLayer>, 'type'> & { type?: string }): MixLayer {
  if (!raw || !raw.type || !(SOUND_TYPES as readonly string[]).includes(raw.type)) {
    throw new Error('Unknown sound type');
  }
  const wave: WaveformType =
    raw.wave && ['sine', 'triangle', 'square', 'sawtooth'].includes(raw.wave)
      ? raw.wave
      : 'sine';
  return {
    id: String(raw.id || uid()).slice(0, 80),
    name: String(raw.name || 'Custom').slice(0, 100),
    type: raw.type as SoundType,
    f: clamp(Number(raw.f) || 0, 0, 2000),
    beat: clamp(Number(raw.beat) || 6, 0.5, 80),
    end: clamp(Number(raw.end) || 800, 20, 2000),
    wave,
    level: clamp(Number.isFinite(Number(raw.level)) ? Number(raw.level) : 60, 0, 100),
    pan: clamp(Number(raw.pan) || 0, -1, 1),
  };
}

export function buildScanConfig(params: {
  start: number;
  end: number;
  step: number;
  dwell: number;
  mode: ScanMode;
}): ScanConfigResult {
  const a = clamp(Number.isFinite(params.start) ? params.start : 100, 20, 2000);
  const b = clamp(Number.isFinite(params.end) ? params.end : 1000, 20, 2000);
  const s = clamp(Number.isFinite(params.step) ? params.step : 10, 0.1, 500);
  const d = clamp(Number.isFinite(params.dwell) ? params.dwell : 5, 2, 20);
  const m = params.mode;

  if (b < a) {
    return { list: [], d, m, error: 'End Hz must be greater than or equal to Start Hz.' };
  }

  const list: number[] = [];
  if (m === 'octave') {
    for (let x = a; x <= b + 1e-7; x *= 2) {
      list.push(Number(x.toFixed(3)));
    }
  } else {
    const n = Math.floor((b - a) / s + 1e-7) + 1;
    if (n > 200) {
      return { list: [], d, m, error: 'Maximum 200 tones per scan; increase step size.' };
    }
    for (let i = 0; i < n; i++) {
      list.push(Number((a + i * s).toFixed(3)));
    }
  }

  if (m === 'blind') {
    list.push(0);
  }

  if (list.length * d > 900) {
    return { list: [], d, m, error: 'Maximum 15 minutes of tone exposure; shorten scan or dwell.' };
  }

  return { list, d, m };
}

export function shuffleArray<T>(input: readonly T[], rng: () => number = Math.random): T[] {
  const arr = input.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function aggregateProfile(ratings: readonly RatingEntry[]): ProfileAggregate[] {
  const visible = ratings.filter((r) => !r.hidden);
  const groups = new Map<string, RatingEntry[]>();
  for (const r of visible) {
    const key = `${r.f}|${r.purpose}`;
    const existing = groups.get(key);
    if (existing) {
      existing.push(r);
    } else {
      groups.set(key, [r]);
    }
  }

  return Array.from(groups.values())
    .map((group) => ({
      f: group[0].f,
      purpose: group[0].purpose,
      n: group.length,
      avg: group.reduce((sum, item) => sum + Number(item.rating), 0) / group.length,
      last: group[group.length - 1],
    }))
    .sort((a, b) => b.avg - a.avg);
}

export function encodeTextToFrequencies(text: string, mode: TextEncodeMode): number[] {
  if (mode === 'fsk') {
    const bytes = Array.from(new TextEncoder().encode(text));
    return bytes.flatMap((n) =>
      n
        .toString(2)
        .padStart(8, '0')
        .split('')
        .map((b) => (b === '0' ? 400 : 800)),
    );
  }
  return Array.from(text).map((ch) => 200 + ((ch.codePointAt(0) ?? 0) % 600));
}

export function generateMathPattern(fundamentalHz: number, mode: MathPatternMode): MixLayer[] {
  const f = clamp(Number.isFinite(fundamentalHz) ? fundamentalHz : 108, 20, 1000);
  const ratioMap: Record<MathPatternMode, number[]> = {
    harmonic: [1, 2, 3, 4, 5, 6],
    octave: [1, 2, 4, 8],
    golden: [1, 1.618, 2.618, 4.236],
    fib: [1, 2, 3, 5, 8],
    pyth: [1, 9 / 8, 81 / 64, 4 / 3, 3 / 2, 27 / 16, 243 / 128],
  };

  return ratioMap[mode]
    .map((r) => f * r)
    .filter((hz) => hz <= 2000)
    .slice(0, 8)
    .map((hz, i) =>
      validateLayer({
        name: `${mode} ${i + 1}`,
        type: 'tone',
        f: Number(hz.toFixed(2)),
        level: Math.round(75 / (i + 1)),
      }),
    );
}

export function estimatePitch(samples: Float32Array, sampleRate: number): number {
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
  if (rms < 0.003) return 0;

  const minLag = Math.floor(sampleRate / 800);
  const maxLag = Math.min(Math.floor(sampleRate / 65), Math.floor(samples.length / 3));
  let best = 0;
  let bestLag = 0;
  const cor = new Float32Array(maxLag + 2);

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    let a2 = 0;
    let b2 = 0;
    const limit = Math.min(1600, samples.length - lag);
    for (let i = 0; i < limit; i += 2) {
      const x = samples[i];
      const y = samples[i + lag];
      sum += x * y;
      a2 += x * x;
      b2 += y * y;
    }
    const v = sum / Math.sqrt(a2 * b2 + 1e-12);
    cor[lag] = v;
    if (v > best) {
      best = v;
      bestLag = lag;
    }
  }

  if (best < 0.65 || bestLag === 0) return 0;
  for (let lag = minLag + 1; lag < bestLag; lag++) {
    if (cor[lag] > 0.88 * best && cor[lag] > cor[lag - 1] && cor[lag] >= cor[lag + 1]) {
      bestLag = lag;
      break;
    }
  }
  return sampleRate / bestLag;
}

export function extractSpectralPeaks(
  fftData: Float32Array,
  sampleRate: number,
  fftSize: number,
  maxHz = 3000,
): SpectralPeak[] {
  const maxBin = Math.min(fftData.length - 1, Math.floor((maxHz * fftSize) / sampleRate));
  const peaks: SpectralPeak[] = [];
  for (let i = 1; i < maxBin; i++) {
    if (fftData[i] > -75 && fftData[i] > fftData[i - 1] && fftData[i] >= fftData[i + 1]) {
      peaks.push({ f: (i * sampleRate) / fftSize, db: fftData[i] });
    }
  }
  peaks.sort((a, b) => b.db - a.db);
  return peaks;
}

export function encodeWavFromChannels(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const ch = channels.length;
  const n = channels[0]?.length ?? 0;
  const bytes = 44 + n * ch * 2;
  const ab = new ArrayBuffer(bytes);
  const v = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      v.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  v.setUint32(4, bytes - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true);
  writeStr(36, 'data');
  v.setUint32(40, bytes - 44, true);

  let offset = 44;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < ch; j++) {
      v.setInt16(offset, Math.round(clamp(channels[j][i], -1, 1) * 32767), true);
      offset += 2;
    }
  }

  return ab;
}

export function toCsvString(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

export function validateBackup(raw: unknown): FreqNadiDB {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup format');
  }
  const obj = raw as Record<string, unknown>;
  const keys: (keyof FreqNadiDB)[] = ['ratings', 'mixes', 'sessions', 'journal', 'tests'];
  for (const k of keys) {
    if (!Array.isArray(obj[k])) {
      throw new Error(`Invalid backup: missing ${k}`);
    }
  }

  const ratings = obj.ratings as RatingEntry[];
  if (
    ratings.some(
      (r) =>
        !Number.isFinite(r.f) ||
        r.f < 0 ||
        r.f > 2000 ||
        !Number.isFinite(r.rating) ||
        r.rating < 1 ||
        r.rating > 10,
    )
  ) {
    throw new Error('Invalid ratings in backup');
  }

  return {
    ratings,
    mixes: obj.mixes as FreqNadiDB['mixes'],
    sessions: obj.sessions as FreqNadiDB['sessions'],
    journal: obj.journal as FreqNadiDB['journal'],
    tests: obj.tests as FreqNadiDB['tests'],
    favorites: Array.isArray(obj.favorites)
      ? obj.favorites.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

export function validateRoutineImport(raw: unknown): RoutineStage[] {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { stages?: unknown }).stages)) {
    throw new Error('Invalid routine file');
  }
  const stages = (raw as { stages: RoutineStage[] }).stages;
  if (
    stages.length > 20 ||
    stages.some(
      (s) =>
        !PRESETS.some((p) => p.id === s.id) ||
        !Number.isFinite(s.minutes) ||
        s.minutes < 0.1 ||
        s.minutes > 30,
    )
  ) {
    throw new Error('Invalid routine stages or durations');
  }
  return stages;
}

export function validateMixImport(raw: unknown): MixLayer[] {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { layers?: unknown }).layers)) {
    throw new Error('Invalid mixer JSON');
  }
  const layers = (raw as { layers: Partial<MixLayer>[] }).layers;
  if (layers.length > 8) {
    throw new Error('Invalid layer count (maximum 8)');
  }
  return layers.map(validateLayer);
}

export function buildChakraPlayLayers(
  chakra: { id: string; name: string; hz: number; noteHz: number },
  mapping: 'solfeggio' | 'note',
  texture: 'tone' | 'bowl' | 'tanpura' | 'binaural',
): MixLayer[] {
  const freq = mapping === 'note' ? chakra.noteHz : chakra.hz;
  if (texture === 'binaural') {
    return [
      validateLayer({
        name: `${chakra.name} · carrier`,
        type: 'binaural',
        f: freq,
        beat: 6,
        level: 75,
        pan: 0,
      }),
    ];
  }
  return [
    validateLayer({
      name: `${chakra.name} (${mapping === 'note' ? 'note' : 'Solfeggio'})`,
      type: texture,
      f: freq,
      level: 80,
      pan: 0,
    }),
  ];
}

export function buildChakraJourneyStages(
  mapping: 'solfeggio' | 'note',
  minutesPerChakra: number,
  chakraIds: readonly string[],
): RoutineStage[] {
  const mins = clamp(Number.isFinite(minutesPerChakra) ? minutesPerChakra : 5, 0.5, 10);
  return chakraIds.map((id) => ({
    id: mapping === 'note' ? `${id}-note` : id,
    minutes: mins,
  }));
}

export interface SearchableChakra {
  id: string;
  order: number;
  name: string;
  sanskrit: string;
  english: string;
  hz: number;
  noteHz: number;
  noteLabel: string;
  seedMantra: string;
  element: string;
  bestFor: string;
  benefit: string;
}

export interface SearchableModule {
  id: string;
  title: string;
  shortTitle: string;
  summary: string;
  group: string;
}

export function searchWorkstation<
  C extends SearchableChakra,
  P extends {
    id: string;
    name: string;
    cat: string;
    f: number;
    beat: number;
    type: string;
    description: string;
    useSummary: string;
    benefitSummary: string;
  },
  M extends SearchableModule,
>(
  rawQuery: string,
  chakras: readonly C[],
  presets: readonly P[],
  modules: readonly M[],
): { chakras: C[]; presets: P[]; modules: M[] } {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      chakras: chakras.slice(0, 4),
      presets: presets.filter((p) =>
        ['rain', 'ocean', 'beat6', 'beat10', 'bowl', 'sleep'].includes(p.id),
      ),
      modules: modules.filter((m) =>
        ['chakras', 'studio', 'meditation', 'discovery', 'mixer'].includes(m.id),
      ),
    };
  }

  const matchesAll = (haystack: string) => {
    const low = haystack.toLowerCase();
    return tokens.every((t) => low.includes(t));
  };

  return {
    chakras: chakras.filter((c) =>
      matchesAll(
        `${c.order} ${c.name} ${c.sanskrit} ${c.english} ${c.hz} ${c.noteHz} ${c.noteLabel} ${c.seedMantra} ${c.element} ${c.bestFor} ${c.benefit} chakra`,
      ),
    ),
    presets: presets
      .filter((p) =>
        matchesAll(
          `${p.name} ${p.cat} ${p.f} ${p.beat} ${p.type} ${p.description} ${p.useSummary} ${p.benefitSummary}`,
        ),
      )
      .slice(0, 12),
    modules: modules.filter((m) =>
      matchesAll(`${m.title} ${m.shortTitle} ${m.summary} ${m.group}`),
    ),
  };
}

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computePracticeStats(
  sessions: readonly { date: string; seconds: number }[],
  now: Date = new Date(),
): import('./types').PracticeStats {
  const dayMap = new Map<string, { seconds: number; count: number }>();
  let totalSeconds = 0;

  for (const s of sessions) {
    const sec = Number.isFinite(s.seconds) && s.seconds > 0 ? s.seconds : 0;
    totalSeconds += sec;
    const dt = new Date(s.date);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toDayKey(dt);
    const cur = dayMap.get(key) || { seconds: 0, count: 0 };
    cur.seconds += sec;
    cur.count += 1;
    dayMap.set(key, cur);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const last7Days: import('./types').PracticeDayBucket[] = [];
  let weekSeconds = 0;

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = toDayKey(d);
    const entry = dayMap.get(key);
    const sec = entry ? entry.seconds : 0;
    weekSeconds += sec;
    last7Days.push({
      dateKey: key,
      label: dayNames[d.getDay()],
      minutes: Number((sec / 60).toFixed(1)),
      sessions: entry ? entry.count : 0,
    });
  }

  // Consecutive streak ending today (or yesterday if not yet practiced today)
  let streakDays = 0;
  const todayKey = toDayKey(now);
  const startOffset = dayMap.has(todayKey) ? 0 : 1;
  for (let offset = startOffset; offset < 365; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = toDayKey(d);
    if (dayMap.has(key)) {
      streakDays += 1;
    } else {
      break;
    }
  }

  return {
    streakDays,
    weekMinutes: Math.round(weekSeconds / 60),
    totalMinutes: Math.round(totalSeconds / 60),
    last7Days,
  };
}

export function evaluatePitchMatch(
  detectedHz: number,
  targetHz: number,
): import('./types').PitchMatchResult {
  if (!Number.isFinite(detectedHz) || detectedHz < 45 || !Number.isFinite(targetHz) || targetHz <= 0) {
    return {
      detectedHz: 0,
      targetHz,
      matchedOctaveHz: targetHz,
      cents: 0,
      status: 'silent',
      accuracyPct: 0,
    };
  }

  // Fold targetHz to the closest octave harmonic to the user's natural vocal pitch
  const octaves = Math.round(Math.log2(detectedHz / targetHz));
  const matchedOctaveHz = Number((targetHz * Math.pow(2, octaves)).toFixed(2));
  const cents = Math.round(1200 * Math.log2(detectedHz / matchedOctaveHz));
  const clampedCents = clamp(cents, -50, 50);
  const absCents = Math.abs(clampedCents);

  const status: import('./types').PitchMatchResult['status'] =
    absCents <= 12 ? 'in-tune' : clampedCents < 0 ? 'flat' : 'sharp';
  const accuracyPct = Math.max(0, Math.round(100 - absCents * 2));

  return {
    detectedHz: Number(detectedHz.toFixed(1)),
    targetHz,
    matchedOctaveHz,
    cents: clampedCents,
    status,
    accuracyPct,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const binary = atob(norm + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function encodeSharePayload(payload: import('./types').SharePayload): string {
  const compact =
    payload.kind === 'mix'
      ? {
          k: 'm',
          n: payload.name.slice(0, 60),
          l: payload.layers.slice(0, 8).map((x) => ({
            n: x.name.slice(0, 40),
            t: x.type,
            f: x.f,
            b: x.beat,
            w: x.wave,
            e: x.end,
            v: x.level,
            p: x.pan,
          })),
        }
      : {
          k: 'r',
          n: payload.name.slice(0, 60),
          s: payload.stages.slice(0, 20).map((s) => ({ i: s.id, m: s.minutes })),
        };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeSharePayload(token: string): import('./types').SharePayload | null {
  try {
    if (!token || token.length > 4096) return null;
    const bytes = base64UrlToBytes(token.trim());
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    if (parsed.k === 'm' && Array.isArray(parsed.l)) {
      const rawLayers = parsed.l.slice(0, 8).map((item: unknown) => {
        const obj = item as Record<string, unknown>;
        return validateLayer({
          name: typeof obj.n === 'string' ? obj.n : 'Shared layer',
          type: typeof obj.t === 'string' ? obj.t : 'tone',
          f: Number(obj.f),
          beat: Number(obj.b),
          wave: obj.w as MixLayer['wave'],
          end: Number(obj.e),
          level: Number(obj.v),
          pan: Number(obj.p),
        });
      });
      if (rawLayers.length === 0) return null;
      return {
        kind: 'mix',
        name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim() : 'Shared Mix',
        layers: rawLayers,
      };
    }

    if (parsed.k === 'r' && Array.isArray(parsed.s)) {
      const rawStages = parsed.s.map((item: unknown) => {
        const obj = item as Record<string, unknown>;
        return {
          id: typeof obj.i === 'string' ? obj.i : '',
          minutes: Number(obj.m),
        };
      });
      const validated = validateRoutineImport({ stages: rawStages });
      if (validated.length === 0) return null;
      return {
        kind: 'routine',
        name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim() : 'Shared Routine',
        stages: validated,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function computeRemainingSeconds(endTimeMs: number | null, nowMs: number = Date.now()): number {
  if (endTimeMs === null || !Number.isFinite(endTimeMs)) return 0;
  const diffMs = endTimeMs - nowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / 1000);
}

export interface SleepFadeSchedule {
  remainingSec: number;
  fadeDelaySec: number;
  fadeDurationSec: number;
  isExpired: boolean;
}

export function computeSleepFadeSchedule(
  endTimeMs: number,
  fadeSeconds: number,
  nowMs: number = Date.now(),
): SleepFadeSchedule {
  const remainingSec = Math.max(0, (endTimeMs - nowMs) / 1000);
  if (remainingSec <= 0.05) {
    return {
      remainingSec: 0,
      fadeDelaySec: 0,
      fadeDurationSec: 0,
      isExpired: true,
    };
  }
  const safeFade = clamp(fadeSeconds, 1, 60);
  const fadeDurationSec = Math.min(safeFade, remainingSec);
  const fadeDelaySec = Math.max(0, remainingSec - fadeDurationSec);
  return {
    remainingSec,
    fadeDelaySec,
    fadeDurationSec,
    isExpired: false,
  };
}


