import {
  clamp,
  computeSleepFadeSchedule,
  encodeWavFromChannels,
  formatTime,
} from './audioLogic';
import type { MixLayer, PlaybackMode } from './types';

interface LiveVoice {
  g: GainNode;
  pan?: StereoPannerNode;
  nodes: AudioScheduledSourceNode[];
  all: AudioNode[];
}

export interface EngineCallbacks {
  onStatus: (message: string) => void;
  onPlaybackChange: (state: {
    mode: PlaybackMode;
    label: string;
    isPlaying: boolean;
    endTimeMs: number | null;
  }) => void;
  onSessionComplete: (label: string, seconds: number) => void;
}

export class FreqNadiAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private live: LiveVoice[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private sleepStopTimer: ReturnType<typeof setTimeout> | null = null;
  private epoch = 0;
  private mode: PlaybackMode = 'idle';
  private activeLabel = '';
  private activeLayers: MixLayer[] = [];
  private activeOnEnd?: () => void;
  private playbackEndMs: number | null = null;
  private playbackDurationSec = 0;
  private masterVolumePct = 8;

  // Sleep timer hardware scheduling state
  private sleepEndMs: number | null = null;
  private sleepFadeSec = 15;

  // Background audio keep-alive anchor (iOS Safari / Android Chrome lock-screen persistence)
  private keepAliveAudio: HTMLAudioElement | null = null;
  private keepAliveUrl: string | null = null;
  private visibilityListenerBound = false;

  private micStream: MediaStream | null = null;
  private micNode: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private recorder: MediaRecorder | null = null;
  private loadedBuffer: AudioBuffer | null = null;
  private labMode: 'output' | 'mic' = 'output';

  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.bindVisibilityRecovery();
  }

  public setCallbacks(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public getMode(): PlaybackMode {
    return this.mode;
  }

  public getLabMode(): 'output' | 'mic' {
    return this.labMode;
  }

  public getPlaybackEndMs(): number | null {
    return this.playbackEndMs;
  }

  public getSampleRate(): number {
    return this.ctx?.sampleRate ?? 44100;
  }

  public getActiveAnalyser(): AnalyserNode | null {
    return this.labMode === 'mic' ? this.micAnalyser : this.analyser;
  }

  public hasLoadedBuffer(): boolean {
    return this.loadedBuffer !== null;
  }

  public isRecording(): boolean {
    return this.recorder?.state === 'recording';
  }

  private volumeGain(): number {
    return (this.masterVolumePct / 100) * 0.12;
  }

  private bindVisibilityRecovery() {
    if (this.visibilityListenerBound || typeof document === 'undefined') return;
    this.visibilityListenerBound = true;
    document.addEventListener('visibilitychange', () => {
      this.syncPlaybackClock();
      if (this.mode !== 'idle') {
        this.resumeIfInterrupted();
      }
    });
  }

  private configureAudioSession() {
    if (typeof navigator === 'undefined') return;
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Unsupported browser or restricted context
    }
  }

  private ensureKeepAliveAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.keepAliveAudio) {
      try {
        // Generate a tiny 2-second near-silent stereo PCM WAV so iOS/Android keep the media session alive in background
        const sampleRate = 8000;
        const len = sampleRate * 2;
        const left = new Float32Array(len);
        const right = new Float32Array(len);
        const wav = encodeWavFromChannels([left, right], sampleRate);
        const blob = new Blob([wav], { type: 'audio/wav' });
        this.keepAliveUrl = URL.createObjectURL(blob);

        const audio = new Audio(this.keepAliveUrl);
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0.01;
        audio.setAttribute('playsinline', 'true');
        audio.setAttribute('webkit-playsinline', 'true');
        this.keepAliveAudio = audio;
      } catch {
        return null;
      }
    }
    return this.keepAliveAudio;
  }

  private startBackgroundAnchor(label: string) {
    this.configureAudioSession();
    const audio = this.ensureKeepAliveAudio();
    if (audio) {
      try {
        if (audio.paused) {
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              // Autoplay blocked outside direct gesture; Web Audio still runs
            });
          }
        }
      } catch {
        // ignore
      }
    }

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        if (typeof MediaMetadata !== 'undefined') {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: label || 'FreqNadi Sound Session',
            artist: 'namanmic FreqNadi',
            album: 'Local Sound & Chakra Sanctuary',
          });
        }
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('stop', () => {
          this.stopSound(true);
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          this.stopSound(true);
        });
      } catch {
        // ignore unsupported mediaSession actions
      }
    }
  }

  private stopBackgroundAnchor() {
    if (this.keepAliveAudio) {
      try {
        this.keepAliveAudio.pause();
        this.keepAliveAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }
  }

  private resumeIfInterrupted() {
    if (!this.ctx || this.mode === 'idle') return;
    if (this.playbackEndMs !== null && Date.now() >= this.playbackEndMs) return;
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      this.ctx.resume().catch(() => {
        // ignore if OS blocks resume until next user interaction
      });
    }
    if (this.keepAliveAudio && this.keepAliveAudio.paused) {
      const p = this.keepAliveAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // ignore
        });
      }
    }
  }

  public setMasterVolume(pct: number) {
    this.masterVolumePct = clamp(pct, 0, 100);
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.volumeGain(), t, 0.035);
      if (this.sleepEndMs !== null && this.mode !== 'idle') {
        this.applyHardwareSleepFade();
      }
    }
  }

  public async ensureContext(): Promise<AudioContext> {
    this.configureAudioSession();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volumeGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 8192;
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.ctx.onstatechange = () => {
        if (this.mode !== 'idle') {
          this.resumeIfInterrupted();
        }
      };
    }
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  public syncPlaybackClock() {
    if (this.mode === 'idle') return;
    const now = Date.now();
    if (this.sleepEndMs !== null && now >= this.sleepEndMs) {
      this.sleepEndMs = null;
      this.stopSound(false);
      this.restoreMasterGain();
      this.callbacks.onStatus('Sleep timer complete. Playback faded out gently.');
      return;
    }
    if (this.playbackEndMs !== null && now >= this.playbackEndMs) {
      const finishedLabel = this.activeLabel;
      const finishedSec = this.playbackDurationSec;
      const onEnd = this.activeOnEnd;
      this.stopSound(false);
      if (onEnd) {
        onEnd();
      } else if (finishedLabel && finishedSec > 0) {
        this.callbacks.onSessionComplete(finishedLabel, finishedSec);
      }
    }
  }

  private restoreMasterGain() {
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      try {
        this.master.gain.cancelScheduledValues(t);
        this.master.gain.setValueAtTime(this.volumeGain(), t);
      } catch {
        // ignore
      }
    }
  }

  private applyHardwareSleepFade() {
    if (this.sleepStopTimer) {
      clearTimeout(this.sleepStopTimer);
      this.sleepStopTimer = null;
    }
    if (this.sleepEndMs === null || !this.ctx || !this.master || this.live.length === 0) {
      return;
    }

    const sched = computeSleepFadeSchedule(this.sleepEndMs, this.sleepFadeSec, Date.now());
    if (sched.isExpired) {
      this.sleepEndMs = null;
      this.stopSound(false);
      this.restoreMasterGain();
      this.callbacks.onStatus('Sleep timer complete. Playback faded out gently.');
      return;
    }

    const t = this.ctx.currentTime;
    const baseGain = Math.max(0.0002, this.volumeGain());
    const fadeStart = t + sched.fadeDelaySec;
    const fadeEnd = t + sched.remainingSec;

    try {
      this.master.gain.cancelScheduledValues(t);
      if (sched.fadeDelaySec > 0.05) {
        this.master.gain.setValueAtTime(baseGain, t);
        this.master.gain.setValueAtTime(baseGain, fadeStart);
      } else {
        const currentRatio = sched.remainingSec / Math.max(1, this.sleepFadeSec);
        this.master.gain.setValueAtTime(Math.max(0.0002, baseGain * clamp(currentRatio, 0.05, 1)), t);
      }
      this.master.gain.linearRampToValueAtTime(0.0001, fadeEnd);
    } catch {
      // ignore
    }

    const token = this.epoch;
    this.sleepStopTimer = setTimeout(() => {
      if (token !== this.epoch) return;
      if (this.sleepEndMs !== null && Date.now() + 250 >= this.sleepEndMs) {
        this.sleepEndMs = null;
        this.stopSound(false);
        this.restoreMasterGain();
        this.callbacks.onStatus('Sleep timer complete. Playback faded out gently.');
      }
    }, Math.ceil(sched.remainingSec * 1000) + 120);
  }

  public scheduleSleepFade(endTimeMs: number, fadeSeconds = 15) {
    this.sleepEndMs = endTimeMs;
    this.sleepFadeSec = clamp(fadeSeconds, 5, 60);

    // If a session or mix is playing and ends before the sleep timer, seamlessly extend it so the sound lasts until sleep fade-out!
    if (
      (this.mode === 'session' || this.mode === 'mix') &&
      this.activeLayers.length > 0 &&
      this.playbackEndMs !== null &&
      endTimeMs > this.playbackEndMs + 1500
    ) {
      const targetSec = clamp(Math.ceil((endTimeMs - Date.now()) / 1000), 10, 180 * 60);
      void this.playLayers(
        this.activeLayers,
        targetSec,
        this.activeLabel,
        this.mode,
        this.activeOnEnd,
      );
      return;
    }

    this.applyHardwareSleepFade();
  }

  public cancelSleepFade() {
    this.sleepEndMs = null;
    if (this.sleepStopTimer) {
      clearTimeout(this.sleepStopTimer);
      this.sleepStopTimer = null;
    }
    this.restoreMasterGain();
  }

  public stopSound(announce = true) {
    this.epoch++;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.sleepStopTimer) {
      clearTimeout(this.sleepStopTimer);
      this.sleepStopTimer = null;
    }
    if (this.ctx) {
      const t = this.ctx.currentTime;
      for (const v of this.live) {
        try {
          v.g.gain.cancelScheduledValues(t);
          v.g.gain.setTargetAtTime(0, t, 0.012);
          for (const n of v.nodes) {
            try {
              n.stop(t + 0.07);
            } catch {
              // already stopped
            }
          }
          setTimeout(() => {
            v.all.forEach((n) => {
              try {
                n.disconnect();
              } catch {
                // ignore
              }
            });
          }, 120);
        } catch {
          // ignore
        }
      }
      this.restoreMasterGain();
    }
    this.stopBackgroundAnchor();
    this.live = [];
    this.activeLayers = [];
    this.activeOnEnd = undefined;
    this.playbackEndMs = null;
    this.playbackDurationSec = 0;
    this.mode = 'idle';
    this.activeLabel = '';
    this.callbacks.onPlaybackChange({
      mode: 'idle',
      label: '',
      isPlaying: false,
      endTimeMs: null,
    });
    if (announce) {
      this.callbacks.onStatus('Playback stopped.');
    }
  }

  public fadeOutAndStop(fadeSeconds = 12) {
    const dur = clamp(fadeSeconds, 2, 45);
    this.scheduleSleepFade(Date.now() + dur * 1000, dur);
    this.callbacks.onStatus(`Sleep timer: gently fading out (${Math.round(dur)}s)...`);
  }

  public async playStereoCheck(
    channel: 'left' | 'right' | 'center' | 'binaural',
    freqHz = 440,
  ): Promise<void> {
    this.stopSound(false);
    const token = this.epoch;
    try {
      await this.ensureContext();
      if (token !== this.epoch || !this.master) return;
      const dur = channel === 'binaural' ? 3.0 : 1.5;
      const freq = clamp(freqHz, 80, 2000);

      if (channel === 'binaural') {
        await this.playLayers(
          [
            {
              id: 'stereo-binaural',
              name: 'Stereo 6 Hz Binaural Test',
              type: 'binaural',
              f: 220,
              beat: 6,
              end: 220,
              wave: 'sine',
              level: 75,
              pan: 0,
            },
          ],
          dur,
          'Stereo binaural preview (L 220 Hz / R 226 Hz)',
        );
        return;
      }

      const panVal = channel === 'left' ? -1 : channel === 'right' ? 1 : 0;
      const label =
        channel === 'left'
          ? `Left Ear Check (${freq} Hz)`
          : channel === 'right'
            ? `Right Ear Check (${freq} Hz)`
            : `Center Balance Check (${freq} Hz)`;

      await this.playLayers(
        [
          {
            id: `stereo-${channel}`,
            name: label,
            type: 'tone',
            f: freq,
            beat: 6,
            end: freq,
            wave: 'sine',
            level: 72,
            pan: panVal,
          },
        ],
        dur,
        label,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.callbacks.onStatus(`Audio error: ${msg}`);
    }
  }

  private buildLayerGraph(
    c: BaseAudioContext,
    target: AudioNode,
    p: MixLayer,
    start: number,
    dur: number,
    scale = 1,
  ): LiveVoice {
    const nodes: AudioScheduledSourceNode[] = [];
    const all: AudioNode[] = [];
    const g = c.createGain();
    const pan = c.createStereoPanner();
    all.push(g, pan);
    g.connect(pan);
    pan.pan.value = p.pan || 0;
    pan.connect(target);

    const level = (scale * (p.level ?? 60)) / 100;
    const fade = Math.min(0.06, dur / 3);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(level, start + fade);
    g.gain.setValueAtTime(level, Math.max(start + fade, start + dur - fade));
    g.gain.linearRampToValueAtTime(0, start + dur);

    const osc = (
      freq: number,
      amp = 1,
      where: AudioNode = g,
      wave: OscillatorType = 'sine',
      s = start,
      d = dur,
    ) => {
      const o = c.createOscillator();
      const a = c.createGain();
      o.type = wave;
      o.frequency.value = clamp(freq, 20, Math.min(16000, c.sampleRate * 0.45));
      a.gain.value = amp;
      o.connect(a);
      a.connect(where);
      o.start(s);
      o.stop(s + d + 0.005);
      nodes.push(o);
      all.push(o, a);
      return o;
    };

    const stereo = (freq: number, panPos: number) => {
      const q = c.createStereoPanner();
      q.pan.value = panPos;
      q.connect(g);
      all.push(q);
      osc(freq, 0.65, q);
    };

    const lfo = (rate: number, depth: number, param: AudioParam) => {
      const o = c.createOscillator();
      const a = c.createGain();
      o.frequency.value = rate;
      a.gain.value = depth;
      o.connect(a);
      a.connect(param);
      o.start(start);
      o.stop(start + dur + 0.005);
      nodes.push(o);
      all.push(o, a);
    };

    const f = clamp(p.f || 200, 20, 2000);
    const b = clamp(p.beat || 6, 0.5, 80);
    const type = p.type;

    if (type === 'binaural') {
      stereo(f, -1);
      stereo(f + b, 1);
    } else if (type === 'monaural') {
      osc(f, 0.5);
      osc(f + b, 0.5);
    } else if (type === 'am' || type === 'isochronic') {
      const a = c.createGain();
      a.gain.value = 0.5;
      a.connect(g);
      all.push(a);
      if (type === 'am') {
        lfo(b, 0.5, a.gain);
      } else {
        const l = c.createOscillator();
        const d = c.createGain();
        l.type = 'square';
        l.frequency.value = b;
        d.gain.value = 0.45;
        l.connect(d);
        d.connect(a.gain);
        l.start(start);
        l.stop(start + dur + 0.005);
        nodes.push(l);
        all.push(l, d);
      }
      osc(f, 1, a);
    } else if (type === 'sweep') {
      const o = osc(f);
      o.frequency.setValueAtTime(f, start);
      o.frequency.linearRampToValueAtTime(p.end || 800, start + dur);
    } else if (type === 'harmonic') {
      [0.55, 0.25, 0.13, 0.07].forEach((amp, i) => osc(f * (i + 1), amp));
    } else if (['bowl', 'gong', 'bell', 'tanpura'].includes(type)) {
      const ratios =
        type === 'tanpura'
          ? [1, 2, 3, 4]
          : type === 'gong'
            ? [1, 1.49, 2.12, 3.07]
            : [1, 2.01, 2.76, 4.08];
      const env = c.createGain();
      env.connect(g);
      all.push(env);
      env.gain.value = 0.8;
      if (type !== 'tanpura') {
        lfo(0.18, 0.18, env.gain);
      }
      ratios.forEach((r, i) => osc(f * r, [0.48, 0.24, 0.13, 0.07][i], env));
    } else if (type === 'melody') {
      const seq = [-12, -5, 0, 4, 0, -5];
      for (let t = 0; t < dur && t < 1800; t += 2) {
        const d = Math.min(1.7, dur - t);
        if (d < 0.03) break;
        const e = c.createGain();
        e.connect(g);
        all.push(e);
        e.gain.setValueAtTime(0, start + t);
        e.gain.linearRampToValueAtTime(0.5, start + t + Math.min(0.08, d / 3));
        e.gain.exponentialRampToValueAtTime(0.001, start + t + d);
        osc(f * 2 ** (seq[Math.round(t / 2) % seq.length] / 12), 0.7, e, 'sine', start + t, d);
      }
    } else if (type === 'tone') {
      osc(f, 1, g, p.wave || 'sine');
    } else if (type !== 'silence') {
      const len = c.sampleRate * 3;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const a = buf.getChannelData(0);
      let last = 0;
      let prev = 0;
      let low = 0;
      let lp = 0;
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        low = 0.97 * low + 0.03 * w;
        lp = 0.999 * lp + 0.001 * w;
        let val = w * 0.5;
        if (type === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          val = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
        if (type === 'rain' || type === 'stream') val = 0.4 * w + 1.2 * low;
        if (type === 'brown' || type === 'ocean' || type === 'wind') {
          last = (last + 0.02 * w) / 1.02;
          val = last * 2.5;
        }
        if (type === 'blue') val = (w - prev) * 0.35;
        if (type === 'violet') val = (w - 2 * prev + last) * 0.2;
        if (type === 'fire') val = low * 1.3 + (Math.random() < 0.0008 ? w * 0.5 : 0);
        if (type === 'violet') last = prev;
        prev = w;
        a[i] = clamp(val, -0.85, 0.85);
      }
      const n = c.createBufferSource();
      n.buffer = buf;
      n.loop = true;
      const ng = c.createGain();
      ng.gain.value = type === 'ocean' ? 0.55 : 0.75;
      ng.connect(g);
      n.connect(ng);
      if (type === 'ocean' || type === 'wind') {
        lfo(type === 'ocean' ? 0.12 : 0.23, 0.25, ng.gain);
      }
      n.start(start);
      n.stop(start + dur + 0.005);
      nodes.push(n);
      all.push(n, ng);
    }

    return { nodes, all, g, pan };
  }

  public async playLayers(
    layers: MixLayer[],
    seconds: number,
    label: string,
    kind: PlaybackMode = 'session',
    onEnd?: () => void,
  ): Promise<void> {
    // Start keep-alive <audio> synchronously inside user gesture before any await!
    this.startBackgroundAnchor(label);
    this.stopSound(false);
    // Re-engage anchor immediately after stopSound resets state
    this.startBackgroundAnchor(label);

    const token = this.epoch;
    try {
      const c = await this.ensureContext();
      if (token !== this.epoch || !this.master) return;

      // If a sleep timer is already active and user starts a session/mix, cover the sleep timer duration
      let effectiveSeconds = seconds;
      if (
        (kind === 'session' || kind === 'mix') &&
        this.sleepEndMs !== null &&
        this.sleepEndMs > Date.now() + 2000
      ) {
        const sleepRemSec = Math.ceil((this.sleepEndMs - Date.now()) / 1000);
        effectiveSeconds = Math.max(seconds, sleepRemSec);
      }

      const t = c.currentTime + 0.035;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 12;
      comp.connect(this.master);
      const norm = 1 / Math.max(1, layers.length);
      this.live = layers.map((p) => this.buildLayerGraph(c, comp, p, t, effectiveSeconds, norm));
      if (this.live.length > 0) {
        this.live[0].all.push(comp);
      }

      this.mode = kind;
      this.activeLabel = label;
      this.activeLayers = layers.map((l) => ({ ...l }));
      this.activeOnEnd = onEnd;
      this.playbackDurationSec = effectiveSeconds;
      this.playbackEndMs = Date.now() + Math.round(effectiveSeconds * 1000);

      this.restoreMasterGain();
      if (this.sleepEndMs !== null) {
        this.applyHardwareSleepFade();
      }

      this.callbacks.onPlaybackChange({
        mode: kind,
        label,
        isPlaying: true,
        endTimeMs: this.playbackEndMs,
      });
      this.callbacks.onStatus(`Playing ${label}`);

      this.timer = setTimeout(() => {
        if (token !== this.epoch) return;
        this.syncPlaybackClock();
      }, effectiveSeconds * 1000 + 120);
    } catch (e) {
      this.stopSound(false);
      const msg = e instanceof Error ? e.message : String(e);
      this.callbacks.onStatus(`Audio error: ${msg}`);
    }
  }

  public updateLiveMixLayer(index: number, field: 'level' | 'pan', value: number, totalLayers: number) {
    if (this.mode !== 'mix' || !this.live[index] || !this.ctx) return;
    const bus = this.live[index];
    const t = this.ctx.currentTime;
    if (field === 'pan' && bus.pan) {
      bus.pan.pan.setTargetAtTime(value, t, 0.04);
    } else if (field === 'level') {
      bus.g.gain.cancelScheduledValues(t);
      bus.g.gain.setTargetAtTime(value / 100 / Math.max(1, totalLayers), t, 0.04);
    }
  }

  public async renderMixToWav(layers: MixLayer[], seconds: number): Promise<Blob> {
    const dur = Math.min(120, Math.max(1, seconds));
    const rate = 44100;
    const offline = new OfflineAudioContext(2, Math.ceil(dur * rate), rate);
    const g = offline.createGain();
    const comp = offline.createDynamicsCompressor();
    g.gain.value = this.volumeGain();
    comp.threshold.value = -12;
    comp.ratio.value = 12;
    comp.connect(g);
    g.connect(offline.destination);
    layers.forEach((p) => this.buildLayerGraph(offline, comp, p, 0, dur, 1 / layers.length));
    const rendered = await offline.startRendering();
    const channels = Array.from({ length: rendered.numberOfChannels }, (_, i) =>
      rendered.getChannelData(i),
    );
    return new Blob([encodeWavFromChannels(channels, rendered.sampleRate)], {
      type: 'audio/wav',
    });
  }

  public async playEncodedSequence(freqs: number[], symbolSec: number): Promise<void> {
    this.startBackgroundAnchor(`Text sonification (${freqs.length} symbols)`);
    this.stopSound(false);
    this.startBackgroundAnchor(`Text sonification (${freqs.length} symbols)`);
    const token = this.epoch;
    try {
      const c = await this.ensureContext();
      if (token !== this.epoch || !this.master) return;
      const t = c.currentTime + 0.035;
      const comp = c.createGain();
      comp.gain.value = 0.7;
      comp.connect(this.master);
      this.live = freqs.map((f, i) =>
        this.buildLayerGraph(
          c,
          comp,
          {
            id: `sym-${i}`,
            name: 'Symbol',
            type: 'tone',
            f,
            beat: 6,
            end: 800,
            wave: 'sine',
            level: 85,
            pan: 0,
          },
          t + i * symbolSec,
          symbolSec * 0.95,
          1,
        ),
      );
      if (this.live.length > 0) {
        this.live[0].all.push(comp);
      }
      const totalSec = freqs.length * symbolSec;
      this.mode = 'text';
      this.activeLabel = `Text sonification (${freqs.length} symbols)`;
      this.playbackDurationSec = totalSec;
      this.playbackEndMs = Date.now() + Math.round(totalSec * 1000);
      this.callbacks.onPlaybackChange({
        mode: 'text',
        label: this.activeLabel,
        isPlaying: true,
        endTimeMs: this.playbackEndMs,
      });
      this.callbacks.onStatus(`Playing ${freqs.length} encoded symbols (${formatTime(totalSec)})`);
      this.timer = setTimeout(() => {
        if (token === this.epoch) {
          this.stopSound(false);
          this.callbacks.onStatus('Text playback complete.');
        }
      }, totalSec * 1000 + 120);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.callbacks.onStatus(`Audio error: ${msg}`);
    }
  }

  public async startMic(): Promise<MediaStream> {
    if (this.micStream) return this.micStream;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone requires a supported secure browser context.');
    }
    const c = await this.ensureContext();
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.micNode = c.createMediaStreamSource(this.micStream);
    this.micAnalyser = c.createAnalyser();
    this.micAnalyser.fftSize = 8192;
    this.micNode.connect(this.micAnalyser);
    this.labMode = 'mic';
    return this.micStream;
  }

  public stopMic() {
    if (this.recorder && this.recorder.state === 'recording') {
      this.recorder.stop();
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
    }
    if (this.micNode) {
      try {
        this.micNode.disconnect();
      } catch {
        // ignore
      }
    }
    this.micStream = null;
    this.micNode = null;
    this.micAnalyser = null;
    this.labMode = 'output';
  }

  public async startRecording(
    onFinished: (item: { url: string; filename: string; mime: string }) => void,
  ): Promise<void> {
    if (this.recorder?.state === 'recording') return;
    const stream = await this.startMic();
    if (typeof window.MediaRecorder === 'undefined') {
      throw new Error('MediaRecorder unavailable in this browser.');
    }
    const chunks: BlobPart[] = [];
    const r = new MediaRecorder(stream);
    this.recorder = r;
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      const mime = r.mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      onFinished({ url, filename: `freqnadi-voice.${ext}`, mime });
    };
    r.start();
    setTimeout(() => {
      if (r.state === 'recording') r.stop();
    }, 120000);
  }

  public stopRecording() {
    if (this.recorder?.state === 'recording') {
      this.recorder.stop();
    }
  }

  public async decodeAudioFile(file: File): Promise<{ duration: number }> {
    if (file.size > 30 * 1024 * 1024) {
      throw new Error('Maximum file size is 30 MB.');
    }
    const c = await this.ensureContext();
    const buf = await c.decodeAudioData(await file.arrayBuffer());
    this.loadedBuffer = buf;
    return { duration: buf.duration };
  }

  public async playLoadedFile(): Promise<void> {
    if (!this.loadedBuffer) {
      throw new Error('Choose an audio file first.');
    }
    this.startBackgroundAnchor('Local audio playback');
    this.stopSound(false);
    this.startBackgroundAnchor('Local audio playback');
    const token = this.epoch;
    const c = await this.ensureContext();
    if (token !== this.epoch || !this.master) return;
    this.stopMic();
    const n = c.createBufferSource();
    const g = c.createGain();
    const t = c.currentTime;
    n.buffer = this.loadedBuffer;
    g.gain.value = 0.45;
    n.connect(g);
    g.connect(this.master);
    const dur = Math.min(120, this.loadedBuffer.duration);
    n.start(t);
    n.stop(t + dur);
    this.live = [{ g, nodes: [n], all: [n, g] }];
    this.mode = 'file';
    this.activeLabel = 'Local audio playback';
    this.playbackDurationSec = dur;
    this.playbackEndMs = Date.now() + Math.round(dur * 1000);
    this.callbacks.onPlaybackChange({
      mode: 'file',
      label: 'Local audio playback',
      isPlaying: true,
      endTimeMs: this.playbackEndMs,
    });
    this.timer = setTimeout(() => {
      if (token === this.epoch) this.stopSound(true);
    }, dur * 1000);
    this.callbacks.onStatus('Playing local audio file.');
  }
}
