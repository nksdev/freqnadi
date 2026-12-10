import type { ResearchArticle, SoundPreset, SoundType, ViewId } from './types';

export const SOUND_TYPES: readonly SoundType[] = [
  'tone',
  'binaural',
  'monaural',
  'isochronic',
  'am',
  'sweep',
  'harmonic',
  'white',
  'pink',
  'brown',
  'blue',
  'violet',
  'rain',
  'ocean',
  'wind',
  'stream',
  'fire',
  'bowl',
  'gong',
  'tanpura',
  'bell',
  'melody',
  'silence',
] as const;

export const SOCIAL_LINKS = {
  creatorHandle: 'namanmic',
  instagramUrl: 'https://www.instagram.com/namanmic/',
  linkedinUrl: 'https://www.linkedin.com/in/namanmic/',
} as const;

const BASE_URL =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
    ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
    : '/';

export const ILLUSTRATIONS = {
  heroWaves: `${BASE_URL}src/assets/images/hero_acoustic_waves_1796925450658.jpg`,
  meditationLotus: `${BASE_URL}src/assets/images/meditation_breath_lotus_1796925451586.jpg`,
  labCymatics: `${BASE_URL}src/assets/images/acoustic_lab_cymatics_1796925451007.jpg`,
  discoveryPrism: `${BASE_URL}src/assets/images/discovery_sound_prism_1796925452230.jpg`,
  sevenChakras: `${BASE_URL}src/assets/images/seven_chakras_alignment_1796926521305.jpg`,
} as const;

export interface ChakraSpec {
  id: string;
  order: number;
  name: string;
  sanskrit: string;
  english: string;
  hz: number;
  noteHz: number;
  noteLabel: string;
  seedMantra: string;
  mantraOption: string;
  element: string;
  location: string;
  petals: number;
  accentHex: string;
  description: string;
  bestFor: string;
  benefit: string;
  bestTime: string;
  practiceCue: string;
}

export const CHAKRAS: readonly ChakraSpec[] = [
  {
    id: 'root',
    order: 1,
    name: 'Muladhara · Root',
    sanskrit: 'Muladhara',
    english: 'Root',
    hz: 396,
    noteHz: 261.63,
    noteLabel: 'C4',
    seedMantra: 'LAM (लं)',
    mantraOption: 'लं — LAM',
    element: 'Earth',
    location: 'Base of spine',
    petals: 4,
    accentHex: '#E11D48',
    description: 'Grounding; focus on contact with the ground. Seed mantra: LAM (लं).',
    bestFor: 'Grounding, calming restlessness, feeling anchored after a busy day',
    benefit: 'Traditional center of stability and safety; supports slow belly breathing and steady physical presence.',
    bestTime: 'Morning start or evening decompression',
    practiceCue:
      'Sit comfortably and notice the physical weight of your body against the chair or floor. Breathe slowly and steadily into your lower belly.',
  },
  {
    id: 'sacral',
    order: 2,
    name: 'Svadhisthana · Sacral',
    sanskrit: 'Svadhisthana',
    english: 'Sacral',
    hz: 417,
    noteHz: 293.66,
    noteLabel: 'D4',
    seedMantra: 'VAM (वं)',
    mantraOption: 'वं — VAM',
    element: 'Water',
    location: 'Lower abdomen',
    petals: 6,
    accentHex: '#EA580C',
    description: 'Emotions and creativity. Seed mantra: VAM (वं).',
    bestFor: 'Creative flow, emotional unwind, releasing stiffness or tension',
    benefit: 'Associated with adaptability and ease; encourages relaxed awareness of shifting emotions and creative play.',
    bestTime: 'Before creative work or journaling',
    practiceCue:
      'Soften tension in the hips and lower abdomen. Observe passing feelings with fluid curiosity rather than forcing them away.',
  },
  {
    id: 'solar',
    order: 3,
    name: 'Manipura · Solar plexus',
    sanskrit: 'Manipura',
    english: 'Solar Plexus',
    hz: 528,
    noteHz: 329.63,
    noteLabel: 'E4',
    seedMantra: 'RAM (रं)',
    mantraOption: 'रं — RAM',
    element: 'Fire',
    location: 'Upper abdomen',
    petals: 10,
    accentHex: '#CA8A04',
    description: 'Personal agency and willpower. Seed mantra: RAM (रं).',
    bestFor: 'Confidence, mental clarity, steady motivation before deep work',
    benefit: 'Symbolizes inner warmth and personal agency; pairs well with upright posture and energizing breath focus.',
    bestTime: 'Mid-morning or before focused tasks',
    practiceCue:
      'Lengthen your posture gently and bring steady attention to the warmth of your breath expanding at the diaphragm.',
  },
  {
    id: 'heart',
    order: 4,
    name: 'Anahata · Heart',
    sanskrit: 'Anahata',
    english: 'Heart',
    hz: 639,
    noteHz: 349.23,
    noteLabel: 'F4',
    seedMantra: 'YAM (यं)',
    mantraOption: 'यं — YAM',
    element: 'Air',
    location: 'Center of chest',
    petals: 12,
    accentHex: '#059669',
    description: 'Compassion and connection. Seed mantra: YAM (यं).',
    bestFor: 'Compassion practice, gratitude, softening emotional tension',
    benefit: 'Associated with empathy and calm connection; helps invite shoulder relaxation and gentler self-talk.',
    bestTime: 'Afternoon reset or gratitude meditation',
    practiceCue:
      'Relax your shoulders downward and let each exhale soften the chest, cultivating calm goodwill toward yourself and others.',
  },
  {
    id: 'throat',
    order: 5,
    name: 'Vishuddha · Throat',
    sanskrit: 'Vishuddha',
    english: 'Throat',
    hz: 741,
    noteHz: 392,
    noteLabel: 'G4',
    seedMantra: 'HAM (हं)',
    mantraOption: 'हं — HAM',
    element: 'Ether / Space',
    location: 'Throat center',
    petals: 16,
    accentHex: '#0284C7',
    description: 'Expression. Seed mantra: HAM (हं).',
    bestFor: 'Clear communication, vocal humming, jaw and neck relaxation',
    benefit: 'Linked to honest expression and active listening; gentle humming can help release jaw and throat tightness.',
    bestTime: 'Before speaking, singing, or chanting',
    practiceCue:
      'Unclench the jaw and relax the tongue. Listen to the subtle resonance of breath or gentle humming at a natural, unstrained pitch.',
  },
  {
    id: 'third',
    order: 6,
    name: 'Ajna · Third eye',
    sanskrit: 'Ajna',
    english: 'Third Eye',
    hz: 852,
    noteHz: 440,
    noteLabel: 'A4',
    seedMantra: 'OM (ॐ)',
    mantraOption: 'ॐ — OM',
    element: 'Light / Mind',
    location: 'Between eyebrows',
    petals: 2,
    accentHex: '#4F46E5',
    description: 'Contemplation. Seed mantra: OM (ॐ).',
    bestFor: 'Quiet observation, mental stillness, insight and reflection',
    benefit: 'Traditional center of perspective and focus; helps step back from busy mental chatter into calm awareness.',
    bestTime: 'Quiet evening meditation or reflection',
    practiceCue:
      'Rest your gaze softly behind closed eyes without straining the forehead. Notice thoughts arriving and dissolving like ripples.',
  },
  {
    id: 'crown',
    order: 7,
    name: 'Sahasrara · Crown',
    sanskrit: 'Sahasrara',
    english: 'Crown',
    hz: 963,
    noteHz: 493.88,
    noteLabel: 'B4',
    seedMantra: 'OM / Silence',
    mantraOption: 'Silent mantra',
    element: 'Awareness',
    location: 'Crown of head',
    petals: 1000,
    accentHex: '#7C3AED',
    description: 'Spiritual reflection; silence or OM.',
    bestFor: 'Open awareness, silent meditation, closing a contemplative session',
    benefit: 'Represents spacious quietness and letting go of effort; ideal for finishing practice with gentle silence.',
    bestTime: 'End of meditation or quiet reflection',
    practiceCue:
      'Release active effort and rest in open quietness. You may end your session in pure silence as a mindful pause.',
  },
] as const;

export const CATEGORY_GUIDES: Record<string, import('./types').CategoryGuide> = {
  All: {
    category: 'All',
    tagline: 'All 65 locally synthesized frequencies, ambient noise beds, beats, and instruments.',
    bestFor: 'Browsing everything or searching by mood (try "sleep", "focus", "rain", or "heart").',
    benefit: 'Lets you compare pure tones, noise masking, instruments, and silence side-by-side at safe low volume.',
    listeningTip: 'Use the category tabs above to narrow by sound family, or click Play directly on any row to preview.',
  },
  Chakras: {
    category: 'Chakras',
    tagline: 'Seven meditative tones mapped from Root (396 Hz) to Crown (963 Hz).',
    bestFor: 'Structured body-scan meditation, grounding, and contemplative sequences.',
    benefit: 'Provides a familiar 7-step anchor for breath awareness and mindful check-ins from spine base to crown.',
    listeningTip: 'Visit the dedicated Seven Chakras tab for visual alignment, singing-bowl overtones, and seed mantras.',
  },
  'Chakra notes': {
    category: 'Chakra notes',
    tagline: 'Western C-major scale mapping (C4 to B4) assigned to the seven chakras.',
    bestFor: 'Listeners who prefer warmer, lower-pitched musical notes over higher Solfeggio tones.',
    benefit: 'Easy to hum or chant along with comfortably using your natural voice.',
    listeningTip: 'Try layering a chakra note with a quiet Tanpura drone in the Sound Mixer.',
  },
  Solfeggio: {
    category: 'Solfeggio',
    tagline: 'Nine popular modern meditation frequencies spanning 174 Hz to 963 Hz.',
    bestFor: 'Simple single-tone mindfulness, quiet reflection, and personal pitch preference tests.',
    benefit: 'Clean sine tones give the mind a steady, minimal focal point during quiet breathing.',
    listeningTip: 'Keep volume gentle—pure sine waves feel louder than textured noise. Test them blindly in Discover.',
  },
  'Sacred frequencies': {
    category: 'Sacred frequencies',
    tagline: 'Contemplative tones linked to traditional or symbolic numbers (108, 369, 432 Hz, etc.).',
    bestFor: 'Intentional ritual anchors, chanting reference pitches, and personal curiosity.',
    benefit: 'Offers meaningful symbolic focus cues during journaling or quiet seated practice.',
    listeningTip: '108 Hz and 111 Hz are deep, warm tones best heard on headphones or full-range speakers.',
  },
  'Brainwave beats': {
    category: 'Brainwave beats',
    tagline: 'Rhythmic stereo binaural or amplitude-modulated pulses from 2 Hz (Delta) to 40 Hz (Gamma).',
    bestFor: 'Deep focus blocks (Beta/Gamma), meditative drift (Theta/Alpha), or evening wind-down (Delta).',
    benefit: 'Steady rhythmic pulsing can help mask distracting silence and pace attention during work or rest.',
    listeningTip: 'Headphones are required for stereo binaural beats (Delta–Beta); 40 Hz AM works on speakers too.',
  },
  'Earth resonance': {
    category: 'Earth resonance',
    tagline: 'Stereo beats inspired by Earth’s Schumann resonance frequencies (7.83 Hz to 33.8 Hz).',
    bestFor: 'Nature-themed grounding sessions, gentle background rhythm, and ambient layering.',
    benefit: 'Creates a soft, pulsing acoustic floor that pairs naturally with rain, wind, or ocean layers.',
    listeningTip: 'Wear headphones and keep the carrier tone soft underneath nature noise in Sound Mixer.',
  },
  'Noise & nature': {
    category: 'Noise & nature',
    tagline: 'Colored noise (White, Pink, Brown, Blue, Violet) and procedural nature ambience.',
    bestFor: 'Blocking sudden room noise, studying, reading, relaxing, or steady sleep background.',
    benefit: 'Acoustic sound masking smooths out distracting spikes in your environment to support steady focus or rest.',
    listeningTip: 'Pink and Brown noise sound warmer and gentler than White noise for long listening sessions.',
  },
  'Resonant instruments': {
    category: 'Resonant instruments',
    tagline: 'Synthesized Singing Bowl, Gong, Tanpura Drone, and Meditation Bell textures.',
    bestFor: 'Starting/ending meditation, yoga pacing, and warm harmonic background drones.',
    benefit: 'Rich harmonic overtones feel more organic and soothing to many ears than single pure sine tones.',
    listeningTip: 'Pair Tanpura Drone with a Chakra tone or use Meditation Bell to mark session transitions.',
  },
  'Musical tuning': {
    category: 'Musical tuning',
    tagline: 'Identical gentle four-note melody rendered at A4 = 432 Hz, 440 Hz, and 528 Hz.',
    bestFor: 'Comparing musical reference pitches side-by-side with your own ears.',
    benefit: 'Lets you experience subtle differences in musical warmth without relying on hearsay.',
    listeningTip: 'Listen to 432 Hz and 440 Hz back-to-back to see which feels warmer to you personally.',
  },
  'Purpose & silence': {
    category: 'Purpose & silence',
    tagline: 'Ready-to-play everyday presets for Focus, Relaxation, Sleep ambience, and pure Silence.',
    bestFor: 'One-click daily use when you do not want to pick a specific Hz number.',
    benefit: 'Removes decision fatigue with gentle, proven-comfortable ambient choices—including pure silence.',
    listeningTip: 'Silent Meditation is also great as a baseline control to notice how quietness itself feels.',
  },
};

export interface QuickGoal {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  targetView: ViewId;
  studioCategory?: string;
  presetId?: string;
  chakraId?: string;
  accent: 'teal' | 'amber' | 'indigo' | 'emerald' | 'sky' | 'rose';
}

export const QUICK_GOALS: readonly QuickGoal[] = [
  {
    id: 'goal-chakras',
    title: 'Balance 7 Chakras',
    subtitle: 'Guided Root-to-Crown tones, singing bowls, seed mantras & focus cues.',
    badgeText: '396–963 Hz · C4–B4',
    targetView: 'chakras',
    chakraId: 'root',
    accent: 'emerald',
  },
  {
    id: 'goal-relax',
    title: 'Calm & Unwind',
    subtitle: 'Soft ocean waves, gentle pink noise, and warm singing bowls to decompress.',
    badgeText: 'Noise & nature',
    targetView: 'studio',
    studioCategory: 'Noise & nature',
    presetId: 'ocean',
    accent: 'sky',
  },
  {
    id: 'goal-focus',
    title: 'Deep Focus & Study',
    subtitle: 'Alpha/Beta rhythmic beats or warm pink noise to block room distractions.',
    badgeText: 'Brainwave beats',
    targetView: 'studio',
    studioCategory: 'Brainwave beats',
    presetId: 'beat10',
    accent: 'indigo',
  },
  {
    id: 'goal-sleep',
    title: 'Evening & Sleep Rest',
    subtitle: 'Low-frequency brown noise, soft rain, and 2 Hz Delta ambience for winding down.',
    badgeText: 'Purpose & silence',
    targetView: 'studio',
    studioCategory: 'Purpose & silence',
    presetId: 'sleep',
    accent: 'teal',
  },
  {
    id: 'goal-breath',
    title: 'Guided Breathing & Japa',
    subtitle: 'Slow 6-breaths/min visual pacer and 108-bead mantra counter.',
    badgeText: 'Meditation & Ritual',
    targetView: 'meditation',
    accent: 'amber',
  },
  {
    id: 'goal-discover',
    title: 'Find Your Own Frequency',
    subtitle: 'Run a blind frequency scan to discover which tones genuinely feel best to you.',
    badgeText: 'Blind listening test',
    targetView: 'discovery',
    accent: 'rose',
  },
];

function buildPresets(): SoundPreset[] {
  const list: SoundPreset[] = [];
  const add = (
    id: string,
    name: string,
    cat: string,
    type: SoundType,
    f: number,
    description: string,
    useSummary: string,
    benefitSummary: string,
    evidence: string,
    extra: Partial<SoundPreset> = {},
  ) => {
    list.push({
      id,
      name,
      cat,
      type,
      f,
      description,
      useSummary,
      benefitSummary,
      evidence,
      beat: 6,
      wave: 'sine',
      end: 800,
      level: 60,
      pan: 0,
      ...extra,
    });
  };

  const spiritual = 'Traditional symbolism / modern mapping; no proven chakra-specific medical effect.';
  for (const c of CHAKRAS) {
    add(
      c.id,
      c.name,
      'Chakras',
      'tone',
      c.hz,
      c.description,
      c.bestFor,
      c.benefit,
      spiritual,
    );
    add(
      `${c.id}-note`,
      `${c.name} (note mapping)`,
      'Chakra notes',
      'tone',
      c.noteHz,
      c.description,
      `${c.bestFor} (warmer ${c.noteLabel} pitch).`,
      `Musical note alternative (${c.noteLabel}) that is easier to hum along with during ${c.english.toLowerCase()} focus.`,
      'Alternative modern musical-note convention, not a universal ancient system.',
    );
  }

  const solfeggio: [number, string, string, string][] = [
    [174, 'Relaxation', 'Deep low-pitch wind-down and body scan', 'Warm low hum often preferred for settling physical tension at low volume.'],
    [285, 'Restoration symbolism', 'Quiet recovery breaks and stillness', 'Gentle mid-low anchor tone used in restorative mindfulness sessions.'],
    [396, 'Grounding', 'Stress release and Root center anchoring', 'Steady grounding tone popular for calming busy thoughts after work.'],
    [417, 'Change', 'Fresh starts, journaling, and emotional reset', 'Smooth mid-range tone used during reflective transitions and habit resets.'],
    [528, 'Transformation', 'Heartfelt calm, focus, and clarity meditation', 'Bright, popular meditation tone often paired with slow breathing or gratitude.'],
    [639, 'Connection', 'Compassion, empathy, and heart-centered pause', 'Clear harmonic tone traditionally linked with calm relational awareness.'],
    [741, 'Expression', 'Mental clearing and uncluttered focus', 'Crisp upper-mid tone used for short focused resets and vocal mindfulness.'],
    [852, 'Intuition', 'Quiet contemplation and inner observation', 'Higher resonant tone favored for short stillness and Third Eye focus.'],
    [963, 'Contemplation', 'Spacious awareness and closing meditation', 'Airy high tone best played softly for brief meditative reflection.'],
  ];
  for (const [f, n, useSummary, benefitSummary] of solfeggio) {
    add(
      `sol${f}`,
      `${f} Hz · ${n}`,
      'Solfeggio',
      'tone',
      f,
      'Popular modern meditation association.',
      useSummary,
      benefitSummary,
      'Spiritual / subjective listening preference; unproven therapeutic specificity.',
    );
  }

  const sacredUses: Record<number, [string, string]> = {
    108: ['Mantra chanting reference & deep meditation', 'Warm bass tone matching the classic 108 Japa meditation tradition.'],
    111: ['Quiet resonant humming & stillness', 'Deep, soothing low pitch comfortable for vocal humming practice.'],
    222: ['Balanced midday pause & calm breathing', 'Smooth low-mid tone for steady, unhurried breath pacing.'],
    333: ['Creative reflection & journaling', 'Gentle mid-range focus tone for writing or quiet planning.'],
    369: ['Intentional focus & curiosity listening', 'Popular symbolic anchor tone for structured focus blocks.'],
    432: ['Warm relaxation & alternative pitch listening', 'Slightly lower than standard A440; many listeners describe it as mellow.'],
    444: ['Clear alertness & steady mindfulness', 'Bright, centered reference tone for active mindful listening.'],
    555: ['Transition breaks & habit resets', 'Crisp contemplative tone for short 3–5 minute reset pauses.'],
    777: ['Quiet reflective listening', 'Upper-mid pure tone best kept soft during short contemplation.'],
    888: ['Brief bright focus cue', 'High pure tone for short attentive listening sessions.'],
    999: ['Closing bell-like pure tone', 'Very bright high pitch—keep volume extra low and sessions brief.'],
  };
  for (const f of [108, 111, 222, 333, 369, 432, 444, 555, 777, 888, 999]) {
    const [useSummary, benefitSummary] = sacredUses[f];
    add(
      `sac${f}`,
      `${f} Hz · Sacred number`,
      'Sacred frequencies',
      'tone',
      f,
      'Use as an optional contemplative tone.',
      useSummary,
      benefitSummary,
      'Numerological or spiritual association; no established unique physiological benefit.',
    );
  }

  const beats: [number, string, string, string][] = [
    [2, 'Delta · sleep ambience', 'Pre-sleep wind-down and deep rest (headphones)', 'Slow 2 Hz stereo pulse associated with quiet, sleepy relaxation routines.'],
    [6, 'Theta · meditation', 'Deep meditation, daydreaming, and creative drift (headphones)', 'Gentle 6 Hz rhythm widely used to quiet active mental chatter during meditation.'],
    [10, 'Alpha · relaxed attention', 'Calm reading, light study, and stress-free flow (headphones)', 'Steady 10 Hz beat helps maintain awake, relaxed focus without urgency.'],
    [16, 'Beta · focus exploration', 'Active study, problem-solving, and daytime alertness (headphones)', 'Brisk 16 Hz rhythmic pulse used by listeners seeking crisp task engagement.'],
    [40, 'Gamma · research', 'Short high-focus sprints and curiosity experiments', 'Rapid 40 Hz amplitude pulse (works on headphones or speakers) studied in sensory research.'],
  ];
  for (const [b, n, useSummary, benefitSummary] of beats) {
    add(
      `beat${b}`,
      n,
      'Brainwave beats',
      b === 40 ? 'am' : 'binaural',
      200,
      `Audible carrier with ${b} Hz modulation or stereo difference.`,
      useSummary,
      benefitSummary,
      'Experimental: EEG bands are measurable; entrainment and benefits are not guaranteed.',
      { beat: b },
    );
  }

  const earthUses: Record<number, [string, string]> = {
    7.83: ['Grounding meditation & calm alpha-theta border (headphones)', 'Fundamental Schumann-inspired 7.83 Hz pulse; popular for calm grounding.'],
    14.3: ['Relaxed alertness & steady desk focus (headphones)', 'Second harmonic pulse offering a gentle, slightly livelier background rhythm.'],
    20.8: ['Focused study & daytime clarity (headphones)', 'Mid-beta inspired stereo beat for structured work sessions.'],
    27.3: ['Active thinking & short focus sprints (headphones)', 'Brisk upper-beta beat best kept subtle underneath nature noise.'],
    33.8: ['High-tempo curiosity & soundscape layering (headphones)', 'Fast shimmering pulse suited for brief experimental listening.'],
  };
  for (const b of [7.83, 14.3, 20.8, 27.3, 33.8]) {
    const [useSummary, benefitSummary] = earthUses[b];
    add(
      `earth${b}`,
      `Earth-inspired ${b} Hz`,
      'Earth resonance',
      'binaural',
      200,
      'Stereo beat inspired by Schumann electromagnetic resonances.',
      useSummary,
      benefitSummary,
      'Physical resonance exists; acoustic reproduction is not the electromagnetic phenomenon or a treatment.',
      { beat: b },
    );
  }

  const noiseDetails: Record<string, [string, string]> = {
    white: ['Masking chatter, office noise, or sudden household sounds', 'Even full-spectrum static that creates a consistent acoustic curtain.'],
    pink: ['Studying, reading, and comfortable long-session sound masking', 'Balanced, softer than white noise—resembles steady distant rainfall.'],
    brown: ['Deep focus, calming racing thoughts, and sleep background', 'Warm, deep rumble like a distant waterfall; very gentle on sensitive ears.'],
    blue: ['Light crisp sound masking and bright focus ambience', 'Airy higher-frequency hiss useful in small amounts or mixed softly.'],
    violet: ['Bright high-frequency masking at very low volume', 'Crisp upper-spectrum texture; keep volume low for comfort.'],
    rain: ['Cozy study sessions, reading, and evening relaxation', 'Soft procedural rainfall ambience that reduces jarring silence.'],
    ocean: ['Slow breathing sync, relaxation, and stress relief', 'Gentle rolling wave cadence naturally encourages unhurried exhales.'],
    wind: ['Spacious background calm while writing or resting', 'Soft breezy texture that keeps a quiet room feeling open and peaceful.'],
    stream: ['Daytime work, reading, and refreshing nature atmosphere', 'Light flowing water texture that supports steady, pleasant concentration.'],
    fire: ['Cozy evening wind-down, journaling, and warm comfort', 'Soft crackling hearth ambience ideal for quiet nighttime routines.'],
  };
  const noises: SoundType[] = [
    'white',
    'pink',
    'brown',
    'blue',
    'violet',
    'rain',
    'ocean',
    'wind',
    'stream',
    'fire',
  ];
  for (const t of noises) {
    const [useSummary, benefitSummary] = noiseDetails[t];
    add(
      t,
      t[0].toUpperCase() + t.slice(1),
      'Noise & nature',
      t,
      0,
      `Procedurally synthesized ${t} sound; nature sounds are approximations.`,
      useSummary,
      benefitSummary,
      'Noise masking / ambience; outcomes vary by person and environment.',
    );
  }

  const instruments: [SoundType, string, number, string, string][] = [
    ['bowl', 'Singing bowl', 220, 'Mindfulness anchor, yoga cooldown, and chakra practice', 'Warm shimmering metallic overtones help draw attention cleanly into the present moment.'],
    ['gong', 'Gong', 110, 'Deep grounding pauses and dramatic sound baths', 'Rich low resonant swells create an enveloping contemplative atmosphere.'],
    ['tanpura', 'Tanpura drone', 130.81, 'Mantra chanting, vocal warmups, and steady meditation backdrop', 'Continuous Indian classical harmonic drone that anchors voice and breath effortlessly.'],
    ['bell', 'Meditation bell', 440, 'Starting or ending practice and gentle mindfulness reminders', 'Clear, bright chime that smoothly signals transitions without startling the ears.'],
  ];
  for (const [t, n, f, useSummary, benefitSummary] of instruments) {
    add(
      t,
      n,
      'Resonant instruments',
      t,
      f,
      'Synthesized instrument approximation using partials and envelopes.',
      useSummary,
      benefitSummary,
      'Traditional listening practice; not a recording or validated therapy.',
    );
  }

  const tuningDetails: Record<number, [string, string]> = {
    432: ['Relaxed musical listening & A4=432 vs A4=440 comparison', 'Slightly warmer, lower-tuned arpeggio that many listeners find soothing.'],
    440: ['Standard concert-pitch musical reference', 'Familiar modern concert tuning for direct side-by-side comparison.'],
    528: ['Bright uplifting melody comparison', 'Higher-pitched arpeggio tuned around 528 Hz for subjective taste testing.'],
  };
  for (const f of [432, 440, 528]) {
    const [useSummary, benefitSummary] = tuningDetails[f];
    add(
      `tune${f}`,
      `Original melody · A4 ${f}`,
      'Musical tuning',
      'melody',
      f,
      'Same original four-note arpeggio, with adjusted reference pitch.',
      useSummary,
      benefitSummary,
      'Small music-tuning studies exist; not equivalent to a pure tone.',
    );
  }

  add(
    'silence',
    'Silent meditation',
    'Purpose & silence',
    'silence',
    0,
    'Quiet reflection or a control condition.',
    'Pure quiet meditation, mindful breaks, or baseline comparison',
    'Gives your ears a complete rest and lets you notice natural quietness without stimulation.',
    'No sound emitted.',
  );
  add(
    'focus',
    'Focus background',
    'Purpose & silence',
    'pink',
    0,
    'Use quiet pink noise while working if you prefer it.',
    'Deep work, reading, coding, and blocking office chatter',
    'Smooth pink noise reduces jarring distractions so attention stays steady longer.',
    'Individual response varies.',
  );
  add(
    'relax',
    'Gentle relaxation',
    'Purpose & silence',
    'ocean',
    0,
    'Soft synthesized waves for mindful listening.',
    'Unwinding after work, stress breaks, and slow breathing',
    'Rhythmic wave swells naturally invite deeper, slower exhales.',
    'Context-dependent; no guaranteed relaxation.',
  );
  add(
    'sleep',
    'Sleep ambience',
    'Purpose & silence',
    'brown',
    0,
    'Low, steady background sound. Stop before sleep if preferred.',
    'Bedtime wind-down and masking nighttime traffic or creaks',
    'Deep, velvety brown noise softens sudden noises without harsh high tones.',
    'Not a treatment for insomnia.',
  );

  return list;
}

export const PRESETS: readonly SoundPreset[] = buildPresets();

export const PRESET_CATEGORIES: readonly string[] = [
  'All',
  ...Array.from(new Set(PRESETS.map((p) => p.cat))),
];

export function lookupPreset(id: string): SoundPreset {
  return PRESETS.find((x) => x.id === id) || PRESETS[0];
}

export const MANTRAS: readonly string[] = [
  'ॐ — OM',
  'लं — LAM',
  'वं — VAM',
  'रं — RAM',
  'यं — YAM',
  'हं — HAM',
  'सोऽहम् — So Hum',
  'Silent mantra',
];

export const BREATH_PATTERNS = [
  { value: '5,5', label: '5 in / 5 out · 6 breaths/min', inhale: 5, exhale: 5 },
  { value: '4,6', label: '4 in / 6 out · extended exhale', inhale: 4, exhale: 6 },
  { value: '3,3', label: '3 in / 3 out · gentle pace', inhale: 3, exhale: 3 },
] as const;

export const RESEARCH_ARTICLES: readonly ResearchArticle[] = [
  {
    id: 'chakras',
    title: 'Chakras and seed sounds',
    evidenceLevel: 'Traditional / spiritual',
    summary:
      'The seven-chakra mapping is one widely used modern presentation of varied yogic traditions. Solfeggio numbers and musical-note assignments are modern conventions, not proven organ or chakra frequencies. Mantras can be used at a comfortable natural vocal pitch.',
    url: '',
  },
  {
    id: 'binaural',
    title: 'Binaural beats',
    evidenceLevel: 'Mixed evidence · 2023 review',
    summary:
      'Two slightly different audible frequencies presented separately to each ear can create a beat percept. A systematic review of EEG studies found inconsistent evidence for brainwave entrainment. Headphones are required for stereo separation.',
    url: 'https://doi.org/10.1371/journal.pone.0286023',
  },
  {
    id: 'gamma40',
    title: '40 Hz sensory stimulation',
    evidenceLevel: 'Experimental · 2025 meta-analysis',
    summary:
      'Research on combined auditory and visual stimulation in Alzheimer’s disease does not establish cognitive benefit. This app generates audio-only rhythmic modulation, not the clinical intervention.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41381439/',
  },
  {
    id: 'tuning432',
    title: 'Music at 432 vs 440 Hz',
    evidenceLevel: 'Preliminary · 2019 crossover pilot',
    summary:
      'Small studies compare musical tuning and physiological or subjective outcomes. A single 432 Hz tone is not music tuned to A4 = 432 Hz.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31031095/',
  },
  {
    id: 'breathing',
    title: 'Slow paced breathing',
    evidenceLevel: 'Research-supported physiological relationship · 2022 review',
    summary:
      'Slow breathing can increase heart-rate variability during or around practice. Six breaths per minute is an approximate pacing option, not a universal optimal rate.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35623448/',
  },
  {
    id: 'nature',
    title: 'Natural soundscapes',
    evidenceLevel: 'Research-supported context-dependent outcomes · 2021 synthesis',
    summary:
      'A research synthesis found benefits of natural sound exposure for some health and affect outcomes. Procedural noise approximations here are not identical to field recordings.',
    url: 'https://doi.org/10.1073/pnas.2013097118',
  },
  {
    id: 'schumann',
    title: 'Earth resonance',
    evidenceLevel: 'Established electromagnetic phenomenon',
    summary:
      'Schumann resonance modes arise in the Earth–ionosphere cavity. Acoustic beat presets merely borrow numerical frequencies; they do not recreate electromagnetic fields or proven healing effects.',
    url: 'https://doi.org/10.1029/2011GL049668',
  },
  {
    id: 'safety',
    title: 'Audio safety',
    evidenceLevel: 'Practical precaution',
    summary:
      'Use low hardware volume. A digital slider is not a dB SPL meter. Do not try to hear inaudible sounds by increasing volume, and stop if you experience discomfort. No flashing-light stimulation is included.',
    url: 'https://www.who.int/activities/making-listening-safe',
  },
  {
    id: 'methods',
    title: 'Personal preference vs proof',
    evidenceLevel: 'Research methods',
    summary:
      'Hide labels, randomize trial order, include silence, repeat on separate days, record playback hardware and keep loudness comfortable. Rating differences can reflect expectation, loudness, fatigue or context. This is not a controlled clinical study.',
    url: '',
  },
];

export interface ModuleOverview {
  id: ViewId;
  title: string;
  shortTitle: string;
  summary: string;
  group: 'Explore' | 'Practice' | 'Analyse' | 'Reflect';
}

export const NAV_MODULES: readonly ModuleOverview[] = [
  {
    id: 'home',
    title: 'Overview',
    shortTitle: 'Overview',
    summary: 'Your personal dashboard, application guide, workflow, and quick stats.',
    group: 'Explore',
  },
  {
    id: 'chakras',
    title: 'Seven Chakras',
    shortTitle: 'Chakras',
    summary: 'Dedicated seven-chakra explorer with Solfeggio and musical-note mappings, seed mantras, harmonic textures, and guided journeys.',
    group: 'Explore',
  },
  {
    id: 'studio',
    title: 'Sound Studio',
    shortTitle: 'Studio',
    summary: '65 curated presets across chakras, Solfeggio, beats, noise, instruments, plus custom signal synthesis.',
    group: 'Explore',
  },
  {
    id: 'discovery',
    title: 'Discover Frequencies',
    shortTitle: 'Discover',
    summary: 'Automated stepped scans (20–2000 Hz, down to 0.1 Hz) with randomized blind trials and silence controls.',
    group: 'Explore',
  },
  {
    id: 'profile',
    title: 'My Frequency Profile',
    shortTitle: 'Profile',
    summary: 'Average ratings grouped by frequency and purpose, coarse-to-fine scanning, CSV export, and JSON backup.',
    group: 'Explore',
  },
  {
    id: 'mixer',
    title: 'Sound Mixer',
    shortTitle: 'Mixer',
    summary: 'Layer up to 8 sounds with independent frequency, level, stereo pan, compressor, and 44.1 kHz WAV export.',
    group: 'Practice',
  },
  {
    id: 'meditation',
    title: 'Meditation & Ritual',
    shortTitle: 'Meditation',
    summary: 'Guided slow-breathing pacer, 108-count mantra japa counter, and multi-stage routine builder.',
    group: 'Practice',
  },
  {
    id: 'lab',
    title: 'Acoustic Lab',
    shortTitle: 'Lab',
    summary: 'Real-time waveform, FFT spectrum, rolling spectrogram, vocal pitch, peak capture, text FSK, and standing waves.',
    group: 'Analyse',
  },
  {
    id: 'experiment',
    title: 'Experiment Lab',
    shortTitle: 'Experiments',
    summary: 'Informal personal reaction time, 6-digit recall, and colour attention (Stroop) trials under labeled conditions.',
    group: 'Analyse',
  },
  {
    id: 'journal',
    title: 'Journal & History',
    shortTitle: 'Journal',
    summary: 'Private local reflections by mood alongside your completed audio session history and CSV export.',
    group: 'Reflect',
  },
  {
    id: 'library',
    title: 'Research & About',
    shortTitle: 'Library',
    summary: 'Evidence summaries with peer-reviewed links, safety limits, full app guide, and creator channels.',
    group: 'Reflect',
  },
];
