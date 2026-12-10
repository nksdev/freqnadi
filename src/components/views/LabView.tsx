import { useEffect, useRef, useState } from 'react';
import { Download, Mic, MicOff, Play, Radio, Square, Upload, Waves } from 'lucide-react';
import type { FreqNadiAudioEngine } from '../../lib/audioEngine';
import {
  clamp,
  encodeTextToFrequencies,
  estimatePitch,
  extractSpectralPeaks,
  formatTime,
  generateMathPattern,
  validateLayer,
} from '../../lib/audioLogic';
import { downloadCsv } from '../../lib/storage';
import type { MathPatternMode, MixLayer, SpectralPeak, TextEncodeMode } from '../../lib/types';

interface RecordingItem {
  id: string;
  url: string;
  filename: string;
}

interface LabViewProps {
  engine: FreqNadiAudioEngine;
  isDark: boolean;
  onLoadLayersToMixer: (layers: MixLayer[], message: string) => void;
  onNotify: (msg: string) => void;
}

type LabSubTab = 'fft' | 'sonification' | 'harmonics';

export function LabView({ engine, isDark, onLoadLayersToMixer, onNotify }: LabViewProps) {
  const [labTab, setLabTab] = useState<LabSubTab>('fft');
  const [sourceLabel, setSourceLabel] = useState<string>('Source: generated audio');
  const [peakText, setPeakText] = useState<string>('—');
  const [pitchText, setPitchText] = useState<string>('—');
  const [rmsText, setRmsText] = useState<string>('—');
  const [partialsText, setPartialsText] = useState<string>('');
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [loadedFileLabel, setLoadedFileLabel] = useState<string>('');

  const [textInput, setTextInput] = useState<string>('OM');
  const [textMode, setTextMode] = useState<TextEncodeMode>('map');
  const [symbolMs, setSymbolMs] = useState<string>('120');
  const [textPreview, setTextPreview] = useState<string>('');

  const [mathFreq, setMathFreq] = useState<string>('108');
  const [mathMode, setMathMode] = useState<MathPatternMode>('harmonic');
  const [cymaticMode, setCymaticMode] = useState<number>(4);

  const scopeRef = useRef<HTMLCanvasElement | null>(null);
  const spectrumRef = useRef<HTMLCanvasElement | null>(null);
  const spectrogramRef = useRef<HTMLCanvasElement | null>(null);
  const cymaticRef = useRef<HTMLCanvasElement | null>(null);

  const lastFftRef = useRef<Float32Array | null>(null);
  const lastRateRef = useRef<number>(44100);
  const peaksRef = useRef<SpectralPeak[]>([]);

  // Draw standing-wave Chladni simulation
  useEffect(() => {
    const canvas = cymaticRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    const n = cymaticMode;

    g.fillStyle = isDark ? '#0B111B' : '#F1F5F9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = isDark ? '#5EEAD4' : '#0F766E';

    for (let x = 0; x < w; x += 2) {
      for (let y = 0; y < h; y += 2) {
        const u = (x / w) * Math.PI;
        const v = (y / h) * Math.PI;
        const z =
          Math.sin(n * u) * Math.sin((n + 1) * v) - Math.sin((n + 1) * u) * Math.sin(n * v);
        if (Math.abs(z) < 0.045) {
          g.fillRect(x, y, 1.5, 1.5);
        }
      }
    }
  }, [cymaticMode, isDark, labTab]);

  // Live FFT / Waveform / Rolling Spectrogram loop
  useEffect(() => {
    const drawFrame = () => {
      const an = engine.getActiveAnalyser();
      const scope = scopeRef.current;
      const spec = spectrumRef.current;
      const sg = spectrogramRef.current;

      const bgColor = isDark ? '#0B111B' : '#F8FAFC';
      const gridColor = isDark ? '#1E293B' : '#CBD5E1';
      const accentColor = isDark ? '#5EEAD4' : '#0F766E';
      const textColor = isDark ? '#94A3B8' : '#475569';

      if (!an) {
        // Draw idle reference baselines so canvases look calibrated even before pressing Play
        if (scope) {
          const g = scope.getContext('2d');
          if (g) {
            g.fillStyle = bgColor;
            g.fillRect(0, 0, scope.width, scope.height);
            g.strokeStyle = gridColor;
            g.beginPath();
            g.moveTo(0, scope.height / 2);
            g.lineTo(scope.width, scope.height / 2);
            g.stroke();
          }
        }
        if (spec) {
          const q = spec.getContext('2d');
          if (q) {
            q.fillStyle = bgColor;
            q.fillRect(0, 0, spec.width, spec.height);
            q.fillStyle = textColor;
            q.font = '12px JetBrains Mono, monospace';
            for (let i = 0; i <= 3; i++) {
              q.fillText(`${i * 1000} Hz`, Math.min(spec.width - 58, (i * spec.width) / 3 + 4), spec.height - 5);
            }
          }
        }
        if (sg) {
          const sc = sg.getContext('2d');
          if (sc) {
            sc.fillStyle = bgColor;
            sc.fillRect(0, 0, sg.width, sg.height);
          }
        }
        return;
      }

      const timeData = new Float32Array(an.fftSize);
      const freqData = new Float32Array(an.frequencyBinCount);
      an.getFloatTimeDomainData(timeData);
      an.getFloatFrequencyData(freqData);
      const sampleRate = engine.getSampleRate();

      lastFftRef.current = freqData;
      lastRateRef.current = sampleRate;

      // Waveform oscilloscope
      if (scope) {
        const g = scope.getContext('2d');
        if (g) {
          const w = scope.width;
          const h = scope.height;
          g.fillStyle = bgColor;
          g.fillRect(0, 0, w, h);
          g.strokeStyle = gridColor;
          g.beginPath();
          g.moveTo(0, h / 2);
          g.lineTo(w, h / 2);
          g.stroke();

          g.strokeStyle = accentColor;
          g.lineWidth = 1.6;
          g.beginPath();
          for (let i = 0; i < w; i++) {
            const v = timeData[Math.floor((i / w) * timeData.length)];
            const y = h / 2 - v * h * 0.48;
            if (i === 0) g.moveTo(i, y);
            else g.lineTo(i, y);
          }
          g.stroke();
        }
      }

      // FFT Spectrum 0 - 3000 Hz
      const maxBin = Math.min(
        freqData.length - 1,
        Math.floor((3000 * an.fftSize) / sampleRate),
      );

      let maxDb = -Infinity;
      let maxIdx = 0;
      if (spec) {
        const q = spec.getContext('2d');
        if (q) {
          const sw = spec.width;
          const sh = spec.height;
          q.fillStyle = bgColor;
          q.fillRect(0, 0, sw, sh);
          q.fillStyle = accentColor;
          for (let i = 1; i <= maxBin; i++) {
            const v = freqData[i];
            if (v > maxDb) {
              maxDb = v;
              maxIdx = i;
            }
            const barH = clamp((v + 100) / 85, 0, 1) * (sh - 22);
            q.fillRect((i / maxBin) * sw, sh - 22 - barH, Math.max(1.5, sw / maxBin), barH);
          }
          q.fillStyle = textColor;
          q.font = '12px JetBrains Mono, monospace';
          for (let i = 0; i <= 3; i++) {
            q.fillText(`${i * 1000} Hz`, Math.min(sw - 58, (i * sw) / 3 + 4), sh - 5);
          }
        }
      }

      // Rolling Spectrogram
      if (sg) {
        const sc = sg.getContext('2d');
        if (sc) {
          sc.drawImage(sg, -3, 0);
          for (let y = 0; y < sg.height; y++) {
            const bin = Math.round((1 - y / (sg.height - 1)) * maxBin);
            const v = clamp((freqData[bin] + 100) / 85, 0, 1);
            if (isDark) {
              sc.fillStyle = `rgb(${Math.round(11 + v * 130)},${Math.round(17 + v * 217)},${Math.round(27 + v * 185)})`;
            } else {
              sc.fillStyle = `rgb(${Math.round(248 - v * 233)},${Math.round(250 - v * 132)},${Math.round(252 - v * 142)})`;
            }
            sc.fillRect(sg.width - 3, y, 3, 1);
          }
        }
      }

      let sumSq = 0;
      for (let i = 0; i < timeData.length; i++) sumSq += timeData[i] * timeData[i];
      const rms = Math.sqrt(sumSq / timeData.length);

      setPeakText(maxDb > -90 ? `${((maxIdx * sampleRate) / an.fftSize).toFixed(1)} Hz` : '—');
      setRmsText(rms > 1e-8 ? `${(20 * Math.log10(rms)).toFixed(1)} dBFS` : '—');
      const pitch = estimatePitch(timeData, sampleRate);
      setPitchText(pitch ? `${pitch.toFixed(1)} Hz` : '—');
      peaksRef.current = extractSpectralPeaks(freqData, sampleRate, an.fftSize, 3000);
    };

    drawFrame();
    const id = setInterval(drawFrame, 220);
    return () => clearInterval(id);
  }, [engine, isDark]);

  const handleOutputAnalyse = async () => {
    engine.stopMic();
    setSourceLabel('Source: generated audio');
    try {
      await engine.ensureContext();
      onNotify('Output analyser ready.');
    } catch (e) {
      onNotify(e instanceof Error ? e.message : String(e));
    }
  };

  const handleMicStart = async () => {
    try {
      await engine.startMic();
      setSourceLabel('Source: microphone (not monitored through speakers)');
      onNotify('Microphone enabled.');
    } catch (e) {
      onNotify(e instanceof Error ? e.message : String(e));
    }
  };

  const handleMicStop = () => {
    engine.stopMic();
    setIsRecording(false);
    setSourceLabel('Source: generated audio');
    onNotify('Microphone stopped.');
  };

  const handleRecStart = async () => {
    try {
      await engine.startRecording((item) => {
        setRecordings((prev) => [{ id: String(Date.now()), ...item }, ...prev]);
        setIsRecording(false);
        onNotify('Recording available locally.');
      });
      setIsRecording(true);
      setSourceLabel('Source: microphone (recording locally)');
      onNotify('Recording voice. Stop within 2 minutes.');
    } catch (e) {
      onNotify(`Recording error: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleRecStop = () => {
    engine.stopRecording();
    setIsRecording(false);
  };

  const handleExportFft = () => {
    const fft = lastFftRef.current;
    if (!fft) {
      onNotify('No spectrum captured yet. Play sound or enable microphone first.');
      return;
    }
    const sr = lastRateRef.current;
    downloadCsv(
      [
        ['Hz', 'dBFS FFT'],
        ...Array.from(fft, (v, i) => [(i * sr) / (fft.length * 2), v]),
      ],
      'freqnadi-spectrum.csv',
    );
    onNotify('Exported FFT spectrum CSV.');
  };

  const handleCapturePartials = () => {
    const p = peaksRef.current.filter((x) => x.f >= 20 && x.f <= 2000).slice(0, 8);
    if (!p.length) {
      onNotify('No measurable peaks. Generate or record sound first.');
      return;
    }
    setPartialsText(`Captured: ${p.map((x) => `${x.f.toFixed(1)} Hz`).join(', ')}`);
    const nextLayers = p.map((x) =>
      validateLayer({
        name: 'Spectral partial',
        type: 'tone',
        f: Number(x.f.toFixed(2)),
        level: Math.round(100 * 10 ** ((x.db - p[0].db) / 20)),
      }),
    );
    onLoadLayersToMixer(
      nextLayers,
      'Approximate partials loaded into mixer; not full voice reconstruction.',
    );
  };

  const handleAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { duration } = await engine.decodeAudioFile(file);
      const label = `${file.name} · ${formatTime(duration)}`;
      setLoadedFileLabel(label);
      onNotify(`Loaded ${label}`);
    } catch (err) {
      onNotify(`Audio decode failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handlePlayText = async () => {
    const freqs = encodeTextToFrequencies(textInput, textMode);
    const durSec = clamp(Number(symbolMs) || 120, 40, 500) / 1000;
    if (!freqs.length) {
      onNotify('Enter text first.');
      return;
    }
    if (freqs.length > 1000 || freqs.length * durSec > 120) {
      onNotify('Shorten text or symbol duration (max 120 sec).');
      return;
    }
    setTextPreview(`${freqs.slice(0, 24).join(', ')}${freqs.length > 24 ? '…' : ''} Hz`);
    await engine.playEncodedSequence(freqs, durSec);
  };

  const handleGenerateMath = () => {
    const layers = generateMathPattern(Number(mathFreq), mathMode);
    onLoadLayersToMixer(layers, `Mathematical ${mathMode} pattern loaded into mixer.`);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Acoustic Laboratory
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Switch between real-time FFT/spectrogram analysis, text &amp; mantra sonification, and
          mathematical harmonics with standing-wave simulations.
        </p>
      </div>

      {/* Acoustic Lab Tool Tabs */}
      <div
        role="tablist"
        aria-label="Acoustic lab tools"
        className="flex items-center gap-2 overflow-x-auto pb-1 custom-scroll"
      >
        {(
          [
            ['fft', 'Live FFT, Mic & Recorder'],
            ['sonification', 'Text & Mantra Sonification'],
            ['harmonics', 'Harmonics & Standing Waves'],
          ] as [LabSubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={labTab === id}
            onClick={() => setLabTab(id)}
            className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              labTab === id
                ? 'border-teal-600/60 dark:border-teal-400/60 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-semibold'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111824] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Live Analyzer Console */}
      <section
        hidden={labTab !== 'fft'}
        className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-5 animate-view-enter"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOutputAnalyse}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Radio className="w-4 h-4" aria-hidden="true" />
            <span>Analyse output</span>
          </button>
          <button
            type="button"
            onClick={handleMicStart}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>Enable microphone</span>
          </button>
          <button
            type="button"
            onClick={handleMicStop}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <MicOff className="w-4 h-4" aria-hidden="true" />
            <span>Stop mic</span>
          </button>
          <button
            type="button"
            onClick={handleRecStart}
            disabled={isRecording}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-300 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <span>{isRecording ? 'Recording...' : 'Record voice'}</span>
          </button>
          <button
            type="button"
            onClick={handleRecStop}
            disabled={!isRecording}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Stop recording</span>
          </button>
        </div>

        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{sourceLabel}</p>

        {/* Three Calibrated Canvases */}
        <div className="space-y-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Waveform (time domain)</div>
            <canvas
              ref={scopeRef}
              width={900}
              height={150}
              data-testid="canvas-scope"
              aria-label="Waveform"
              className="w-full h-[120px] sm:h-[140px] rounded-xl border border-slate-200 dark:border-slate-800 block"
            />
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Frequency spectrum · 0–3000 Hz FFT
            </div>
            <canvas
              ref={spectrumRef}
              width={900}
              height={150}
              data-testid="canvas-spectrum"
              aria-label="Frequency spectrum"
              className="w-full h-[120px] sm:h-[140px] rounded-xl border border-slate-200 dark:border-slate-800 block"
            />
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Rolling spectrogram · 0 Hz bottom / 3 kHz top · time moves left
            </div>
            <canvas
              ref={spectrogramRef}
              width={900}
              height={150}
              data-testid="canvas-spectrogram"
              aria-label="Rolling spectrogram, 0–3000 Hz"
              className="w-full h-[120px] sm:h-[140px] rounded-xl border border-slate-200 dark:border-slate-800 block"
            />
          </div>
        </div>

        {/* Live Telemetry Readouts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Strongest FFT bin</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {peakText}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Estimated vocal pitch</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {pitchText}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">RMS digital level</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
              {rmsText}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportFft}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export spectrum CSV</span>
          </button>
          <button
            type="button"
            onClick={handleCapturePartials}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
          >
            <Waves className="w-4 h-4" aria-hidden="true" />
            <span>Capture peaks for reconstruction</span>
          </button>
        </div>

        {partialsText && (
          <p className="text-xs font-mono text-teal-700 dark:text-teal-300">{partialsText}</p>
        )}

        {/* Local Recordings */}
        {recordings.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Local voice recordings
            </h3>
            {recordings.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3"
              >
                <audio controls src={rec.url} className="max-w-full" />
                <a
                  href={rec.url}
                  download={rec.filename}
                  className="text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline"
                >
                  Download local recording
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Local Audio File Player */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Analyse local audio file</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleAudioFile}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={async () => {
                try {
                  setSourceLabel('Source: local audio playback');
                  await engine.playLoadedFile();
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : String(err));
                }
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Play loaded file (quiet)</span>
            </button>

            <button
              type="button"
              onClick={() => engine.stopSound(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Stop file</span>
            </button>
          </div>
          {loadedFileLabel && (
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Loaded: {loadedFileLabel}
            </p>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Microphone access requires browser permission. Pitch estimates can be inaccurate for
            noisy or polyphonic audio. Reconstruction uses selected spectral peaks, not full speech.
          </p>
        </div>
      </section>

      {/* Text Sonification */}
      <section
        hidden={labTab !== 'sonification'}
        className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4 max-w-2xl animate-view-enter"
      >
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Text sonification
          </h3>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Text / mantra
            <textarea
              rows={3}
              maxLength={120}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Encoding
              <select
                value={textMode}
                onChange={(e) => setTextMode(e.target.value as TextEncodeMode)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="map">Unicode mapped to audible range</option>
                <option value="fsk">UTF-8 binary FSK · 400/800 Hz</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Milliseconds per symbol
              <input
                type="number"
                min={40}
                max={500}
                value={symbolMs}
                onChange={(e) => setSymbolMs(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handlePlayText}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-200 transition-colors"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Play encoded text</span>
          </button>

          {textPreview && (
            <p className="text-xs font-mono text-teal-700 dark:text-teal-300 break-words">
              {textPreview}
            </p>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">
            FSK encoding is reversible in principle (decoder not included); mapped Unicode mode is
            not reversible. Words have no fixed natural frequency.
          </p>
        </section>

      {/* Harmonics & Standing-Wave Simulation */}
      <section
        hidden={labTab !== 'harmonics'}
        className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 space-y-4 max-w-2xl animate-view-enter"
      >
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Harmonics &amp; mathematical patterns
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Fundamental Hz
              <input
                type="number"
                min={20}
                max={1000}
                value={mathFreq}
                onChange={(e) => setMathFreq(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Pattern
              <select
                value={mathMode}
                onChange={(e) => setMathMode(e.target.value as MathPatternMode)}
                className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="harmonic">Harmonic series</option>
                <option value="octave">Octaves</option>
                <option value="golden">Golden ratio</option>
                <option value="fib">Fibonacci</option>
                <option value="pyth">Pythagorean intervals</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={handleGenerateMath}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
          >
            Generate mixer layers
          </button>

          <canvas
            ref={cymaticRef}
            width={420}
            height={180}
            data-testid="canvas-cymatic"
            aria-label="Mathematical standing wave simulation"
            className="w-full h-[160px] rounded-xl border border-slate-200 dark:border-slate-800 block"
          />

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Illustrative standing-wave mode</span>
              <span className="font-mono tabular-nums text-teal-700 dark:text-teal-300">
                n = {cymaticMode}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              value={cymaticMode}
              onChange={(e) => setCymaticMode(Number(e.target.value))}
              className="mt-2.5 w-full"
            />
          </label>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Standing-wave simulation, not measured cymatics or a biological model.
          </p>
        </section>
    </div>
  );
}
