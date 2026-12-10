import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateProfile,
  buildChakraJourneyStages,
  buildChakraPlayLayers,
  buildScanConfig,
  computePracticeStats,
  computeRemainingSeconds,
  computeSleepFadeSchedule,
  decodeSharePayload,
  encodeSharePayload,
  encodeTextToFrequencies,
  encodeWavFromChannels,
  estimatePitch,
  evaluatePitchMatch,
  generateMathPattern,
  labelHz,
  searchWorkstation,
  toCsvString,
  validateBackup,
  validateLayer,
  validateMixImport,
  validateRoutineImport,
} from './audioLogic';
import { CATEGORY_GUIDES, CHAKRAS, NAV_MODULES, PRESETS, PRESET_CATEGORIES } from './presets';

test('preset catalog contains all 65 original FreqNadi presets', () => {
  assert.equal(PRESETS.length, 65);
  assert.equal(PRESETS[0].id, 'root');
  assert.equal(PRESETS.some((p) => p.id === 'silence'), true);
  assert.equal(PRESETS.some((p) => p.id === 'sac369'), true);
});

test('buildScanConfig computes linear, octave, blind, and validation errors', () => {
  const linear = buildScanConfig({ start: 100, end: 200, step: 25, dwell: 5, mode: 'linear' });
  assert.equal(linear.error, undefined);
  assert.deepEqual(linear.list, [100, 125, 150, 175, 200]);

  const blind = buildScanConfig({ start: 100, end: 150, step: 50, dwell: 5, mode: 'blind' });
  assert.equal(blind.error, undefined);
  assert.deepEqual(blind.list, [100, 150, 0]); // includes silence control

  const octave = buildScanConfig({ start: 100, end: 800, step: 10, dwell: 5, mode: 'octave' });
  assert.equal(octave.error, undefined);
  assert.deepEqual(octave.list, [100, 200, 400, 800]);

  const reversed = buildScanConfig({ start: 500, end: 100, step: 10, dwell: 5, mode: 'linear' });
  assert.ok(reversed.error);

  const tooMany = buildScanConfig({ start: 100, end: 1000, step: 1, dwell: 5, mode: 'linear' });
  assert.ok(tooMany.error);

  const tooLong = buildScanConfig({ start: 100, end: 600, step: 5, dwell: 15, mode: 'linear' });
  assert.ok(tooLong.error);
});

test('aggregateProfile hides blind trials and averages visible trials by frequency and purpose', () => {
  const ratings = [
    {
      id: '1',
      date: '2026-01-01T00:00:00Z',
      f: 432,
      rating: 8,
      feeling: 'Peaceful',
      note: 'warm',
      purpose: 'Meditation',
      scan: 's1',
      trial: 0,
      hidden: false,
    },
    {
      id: '2',
      date: '2026-01-02T00:00:00Z',
      f: 432,
      rating: 10,
      feeling: 'Peaceful',
      note: 'great',
      purpose: 'Meditation',
      scan: 's2',
      trial: 0,
      hidden: false,
    },
    {
      id: '3',
      date: '2026-01-02T00:00:00Z',
      f: 528,
      rating: 6,
      feeling: 'Neutral',
      note: '',
      purpose: 'Focus',
      scan: 's2',
      trial: 1,
      hidden: false,
    },
    {
      id: '4',
      date: '2026-01-03T00:00:00Z',
      f: 369,
      rating: 10,
      feeling: 'Focused',
      note: 'blind',
      purpose: 'Focus',
      scan: 's3',
      trial: 0,
      hidden: true,
    },
  ];

  const profile = aggregateProfile(ratings);
  assert.equal(profile.length, 2);
  assert.equal(profile[0].f, 432);
  assert.equal(profile[0].avg, 9);
  assert.equal(profile[0].n, 2);
  assert.equal(profile[1].f, 528);
  assert.equal(profile[1].avg, 6);
});

test('encodeTextToFrequencies handles Unicode map and UTF-8 binary FSK', () => {
  const mapped = encodeTextToFrequencies('OM', 'map');
  assert.deepEqual(mapped, [200 + ('O'.codePointAt(0)! % 600), 200 + ('M'.codePointAt(0)! % 600)]);

  const fsk = encodeTextToFrequencies('A', 'fsk');
  assert.equal(fsk.length, 8);
  // ASCII 'A' = 65 = 01000001
  assert.deepEqual(fsk, [400, 800, 400, 400, 400, 400, 400, 800]);
});

test('generateMathPattern respects ratios and 2000 Hz ceiling', () => {
  const layers = generateMathPattern(108, 'harmonic');
  assert.equal(layers.length, 6);
  assert.equal(layers[0].f, 108);
  assert.equal(layers[5].f, 648);

  const highOctave = generateMathPattern(600, 'octave');
  assert.deepEqual(
    highOctave.map((l) => l.f),
    [600, 1200],
  );
});

test('estimatePitch accurately detects 220 Hz sine wave and rejects silence', () => {
  const sampleRate = 44100;
  const buf = new Float32Array(4096);
  for (let i = 0; i < buf.length; i++) {
    buf[i] = Math.sin((2 * Math.PI * 220 * i) / sampleRate) * 0.5;
  }
  const detected = estimatePitch(buf, sampleRate);
  assert.ok(Math.abs(detected - 220) < 2, `expected ~220 Hz, got ${detected}`);

  const silent = new Float32Array(4096);
  assert.equal(estimatePitch(silent, sampleRate), 0);
});

test('encodeWavFromChannels produces valid stereo 16-bit PCM WAV binary', () => {
  const left = new Float32Array([0, 0.5, -0.5, 1]);
  const right = new Float32Array([0, -0.5, 0.5, -1]);
  const ab = encodeWavFromChannels([left, right], 44100);
  assert.equal(ab.byteLength, 44 + 4 * 2 * 2);

  const view = new DataView(ab);
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11),
  );
  assert.equal(riff, 'RIFF');
  assert.equal(wave, 'WAVE');
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 44100);
});

test('validators and CSV helper enforce schema bounds safely', () => {
  assert.throws(() => validateLayer({ type: 'invalid-mode' }));
  const valid = validateLayer({ type: 'tone', f: 5000, level: 120, pan: -5 });
  assert.equal(valid.f, 2000);
  assert.equal(valid.level, 100);
  assert.equal(valid.pan, -1);

  assert.equal(labelHz({ type: 'binaural', beat: 7.83, f: 200 }), '7.83 Hz beat');
  assert.equal(labelHz({ type: 'silence', beat: 0, f: 0 }), 'Silence');

  assert.throws(() => validateBackup({ ratings: [] }));
  assert.throws(() => validateRoutineImport({ stages: [{ id: 'nope', minutes: 5 }] }));
  assert.throws(() => validateMixImport({ layers: Array(9).fill({ type: 'tone', f: 440 }) }));

  const csv = toCsvString([
    ['Hz', 'note'],
    [432, 'calm "warm" tone'],
  ]);
  assert.equal(csv, '"Hz","note"\n"432","calm ""warm"" tone"');
});

test('Seven Chakras synthesis and journey stage builders map Solfeggio and musical notes accurately', () => {
  assert.equal(CHAKRAS.length, 7);
  const rootSolfeggio = buildChakraPlayLayers(CHAKRAS[0], 'solfeggio', 'bowl');
  assert.equal(rootSolfeggio[0].f, 396);
  assert.equal(rootSolfeggio[0].type, 'bowl');

  const heartNote = buildChakraPlayLayers(CHAKRAS[3], 'note', 'binaural');
  assert.equal(heartNote[0].f, 349.23);
  assert.equal(heartNote[0].type, 'binaural');
  assert.equal(heartNote[0].beat, 6);

  const stages = buildChakraJourneyStages(
    'note',
    3,
    CHAKRAS.map((c) => c.id),
  );
  assert.equal(stages.length, 7);
  assert.equal(stages[0].id, 'root-note');
  assert.equal(stages[6].id, 'crown-note');
  assert.equal(stages[0].minutes, 3);
});

test('searchWorkstation matches chakras, sounds, and tools across uses/benefits and all categories have guides', () => {
  for (const cat of PRESET_CATEGORIES) {
    assert.ok(CATEGORY_GUIDES[cat], `Missing CategoryGuide for ${cat}`);
    assert.ok(CATEGORY_GUIDES[cat].bestFor.length > 5);
    assert.ok(CATEGORY_GUIDES[cat].benefit.length > 5);
  }
  for (const p of PRESETS) {
    assert.ok(p.useSummary.length > 5, `Missing useSummary on ${p.id}`);
    assert.ok(p.benefitSummary.length > 5, `Missing benefitSummary on ${p.id}`);
  }
  for (const c of CHAKRAS) {
    assert.ok(c.bestFor.length > 5, `Missing bestFor on ${c.id}`);
    assert.ok(c.benefit.length > 5, `Missing benefit on ${c.id}`);
  }

  const heart = searchWorkstation('heart', CHAKRAS, PRESETS, NAV_MODULES);
  assert.equal(heart.chakras.some((c) => c.id === 'heart'), true);

  const sleep = searchWorkstation('sleep', CHAKRAS, PRESETS, NAV_MODULES);
  assert.equal(sleep.presets.some((p) => p.id === 'sleep' || p.id === 'beat2'), true);

  const breathing = searchWorkstation('breathing', CHAKRAS, PRESETS, NAV_MODULES);
  assert.equal(breathing.modules.some((m) => m.id === 'meditation'), true);
});

test('computePracticeStats computes consecutive streak days and rolling 7-day minutes', () => {
  const now = new Date('2026-12-10T12:00:00');
  const stats = computePracticeStats(
    [
      { date: '2026-12-10T09:00:00', seconds: 600 },
      { date: '2026-12-09T18:00:00', seconds: 300 },
      { date: '2026-12-08T08:00:00', seconds: 900 },
      { date: '2026-12-05T08:00:00', seconds: 600 },
    ],
    now,
  );
  assert.equal(stats.streakDays, 3);
  assert.equal(stats.weekMinutes, 40);
  assert.equal(stats.last7Days.length, 7);
  assert.equal(stats.last7Days[6].minutes, 10);
});

test('evaluatePitchMatch handles octave folding, flat/sharp cents, and silence', () => {
  assert.equal(evaluatePitchMatch(0, 396).status, 'silent');
  // 198 Hz is exactly 1 octave below 396 Hz -> in-tune!
  const octaveMatch = evaluatePitchMatch(198, 396);
  assert.equal(octaveMatch.status, 'in-tune');
  assert.equal(octaveMatch.cents, 0);
  assert.equal(octaveMatch.matchedOctaveHz, 198);

  const flat = evaluatePitchMatch(256, 261.63);
  assert.equal(flat.status, 'flat');
  assert.ok(flat.cents < -12);

  const sharp = evaluatePitchMatch(267, 261.63);
  assert.equal(sharp.status, 'sharp');
  assert.ok(sharp.cents > 12);
});

test('encodeSharePayload and decodeSharePayload safely round-trip mixes and routines and reject bad tokens', () => {
  const mixToken = encodeSharePayload({
    kind: 'mix',
    name: 'Evening Calm',
    layers: [
      validateLayer({ name: 'Rain', type: 'rain', f: 0, level: 55, pan: -0.2 }),
      validateLayer({ name: 'Heart 639', type: 'bowl', f: 639, level: 45, pan: 0.2 }),
    ],
  });
  const decodedMix = decodeSharePayload(mixToken);
  assert.ok(decodedMix && decodedMix.kind === 'mix');
  assert.equal(decodedMix.name, 'Evening Calm');
  assert.equal(decodedMix.layers.length, 2);
  assert.equal(decodedMix.layers[1].f, 639);

  const routineToken = encodeSharePayload({
    kind: 'routine',
    name: 'Chakra Reset',
    stages: [
      { id: 'root', minutes: 3 },
      { id: 'heart', minutes: 5 },
    ],
  });
  const decodedRoutine = decodeSharePayload(routineToken);
  assert.ok(decodedRoutine && decodedRoutine.kind === 'routine');
  assert.equal(decodedRoutine.stages.length, 2);
  assert.equal(decodedRoutine.stages[1].id, 'heart');

  assert.equal(decodeSharePayload('not-valid-base64!!!'), null);
  assert.equal(decodeSharePayload(''), null);
});

test('computeRemainingSeconds and computeSleepFadeSchedule stay accurate across screen sleep jumps', () => {
  const start = 1_700_000_000_000;
  const end = start + 15 * 60 * 1000; // 15 minutes

  // 10 minutes pass while screen is off (no JS interval ticks)
  assert.equal(computeRemainingSeconds(end, start + 10 * 60 * 1000), 300);
  assert.equal(computeRemainingSeconds(end, end + 5000), 0);
  assert.equal(computeRemainingSeconds(null, start), 0);

  // Hardware fade schedule with 20s fade when 5 min remain
  const sched = computeSleepFadeSchedule(end, 20, start + 10 * 60 * 1000);
  assert.equal(sched.isExpired, false);
  assert.equal(sched.remainingSec, 300);
  assert.equal(sched.fadeDelaySec, 280);
  assert.equal(sched.fadeDurationSec, 20);

  // Inside the fade window (only 8s left, fade requested 20s)
  const late = computeSleepFadeSchedule(end, 20, end - 8000);
  assert.equal(late.isExpired, false);
  assert.equal(late.fadeDelaySec, 0);
  assert.equal(late.fadeDurationSec, 8);

  // Past end time
  const expired = computeSleepFadeSchedule(end, 20, end + 1000);
  assert.equal(expired.isExpired, true);
  assert.equal(expired.remainingSec, 0);
});


