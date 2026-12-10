import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Square, Timer, Volume2, X } from 'lucide-react';
import type { FreqNadiAudioEngine } from '../lib/audioEngine';
import { formatTime } from '../lib/audioLogic';

interface ZenModeOverlayProps {
  open: boolean;
  onClose: () => void;
  engine: FreqNadiAudioEngine;
  activeLabel: string;
  isPlaying: boolean;
  accentHex?: string;
  volumePct: number;
  onVolumeChange: (pct: number) => void;
  onStopAll: () => void;
  sleepRemainingSec: number | null;
  onOpenSleepTimer: () => void;
}

type ZenVisualMode = 'mandala' | 'waves' | 'breath';

export function ZenModeOverlay({
  open,
  onClose,
  engine,
  activeLabel,
  isPlaying,
  accentHex = '#2DD4BF',
  volumePct,
  onVolumeChange,
  onStopAll,
  sleepRemainingSec,
  onOpenSleepTimer,
}: ZenModeOverlayProps) {
  const [visualMode, setVisualMode] = useState<ZenVisualMode>('mandala');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [breathLabel, setBreathLabel] = useState<string>('Inhale');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const startMs = performance.now();
    let lastBreathState = 'Inhale';

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const elapsed = (performance.now() - startMs) / 1000;

      // Read live audio energy if analyser is active
      let energy = 0.08;
      let waveBuf: Float32Array | null = null;
      const analyser = engine.getActiveAnalyser();
      if (analyser) {
        const tmp = new Float32Array(Math.min(1024, analyser.fftSize));
        analyser.getFloatTimeDomainData(tmp);
        waveBuf = tmp;
        let sumSq = 0;
        for (let i = 0; i < tmp.length; i++) sumSq += tmp[i] * tmp[i];
        energy = Math.min(1, Math.sqrt(sumSq / tmp.length) * 6 + 0.08);
      }

      // Soft nocturnal backdrop
      const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.65);
      bgGrad.addColorStop(0, '#0F1A2A');
      bgGrad.addColorStop(1, '#06090F');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const minDim = Math.min(w, h);

      if (visualMode === 'mandala') {
        const baseR = minDim * 0.24 * (1 + energy * 0.28);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * 0.08);

        for (let ring = 0; ring < 5; ring++) {
          const r = baseR * (0.45 + ring * 0.24);
          const petals = 8 + ring * 4;
          ctx.beginPath();
          for (let i = 0; i <= 180; i++) {
            const a = (i / 180) * Math.PI * 2;
            const mod = 1 + Math.sin(a * petals + elapsed * (ring % 2 === 0 ? 0.6 : -0.5)) * (0.07 + energy * 0.08);
            const px = Math.cos(a) * r * mod;
            const py = Math.sin(a) * r * mod;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = accentHex;
          ctx.globalAlpha = 0.16 + (4 - ring) * 0.11;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Luminous core
        ctx.globalAlpha = 0.25 + energy * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, minDim * 0.045 * (1 + energy * 0.4), 0, Math.PI * 2);
        ctx.fillStyle = accentHex;
        ctx.fill();
        ctx.restore();
      } else if (visualMode === 'waves') {
        ctx.save();
        const lines = 5;
        for (let l = 0; l < lines; l++) {
          ctx.beginPath();
          const amp = (minDim * 0.09) * (0.4 + energy * 0.9) * (1 - l * 0.14);
          const freq = 2.2 + l * 0.55;
          const phase = elapsed * (0.7 + l * 0.15);
          for (let x = 0; x <= w; x += 6) {
            const nx = x / w;
            const env = Math.sin(nx * Math.PI);
            let liveOffset = 0;
            if (waveBuf) {
              const idx = Math.floor(nx * (waveBuf.length - 1));
              liveOffset = waveBuf[idx] * minDim * 0.22;
            }
            const y = cy + (Math.sin(nx * Math.PI * freq + phase) * amp + liveOffset * 0.45) * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = accentHex;
          ctx.globalAlpha = 0.18 + (lines - l) * 0.14;
          ctx.lineWidth = l === 0 ? 2.2 : 1.3;
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Guided slow 5s inhale / 5s exhale breathing halo
        const cycle = elapsed % 10;
        const isInhale = cycle < 5;
        const nextLabel = isInhale ? 'Inhale slowly' : 'Exhale gently';
        if (nextLabel !== lastBreathState) {
          lastBreathState = nextLabel;
          setBreathLabel(nextLabel);
        }
        const progress = isInhale ? cycle / 5 : 1 - (cycle - 5) / 5;
        // Smooth ease-in-out sine curve
        const eased = 0.5 - 0.5 * Math.cos(progress * Math.PI);
        const r = minDim * (0.14 + eased * 0.18);

        for (let i = 3; i >= 1; i--) {
          ctx.beginPath();
          ctx.arc(cx, cy, r * (1 + i * 0.18), 0, Math.PI * 2);
          ctx.fillStyle = accentHex;
          ctx.globalAlpha = 0.05 * (4 - i);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [open, engine, visualMode, accentHex]);

  if (!open) return null;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // gracefully ignore if blocked by iframe policy
    }
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen Zen visual mode"
      className="fixed inset-0 z-50 bg-[#06090F] text-slate-100 flex flex-col justify-between animate-fade-in"
    >
      <canvas
        ref={canvasRef}
        data-testid="zen-mode-canvas"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Top Minimal Header */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs font-medium text-teal-300/90">
            namanmic FreqNadi · Zen Visual Mode
          </div>
          <div className="text-sm sm:text-base font-semibold text-white truncate">
            {isPlaying && activeLabel ? activeLabel : 'Ambient stillness — play any sound or breathe'}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit browser fullscreen' : 'Enter browser fullscreen'}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Zen mode"
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Exit Zen</span>
          </button>
        </div>
      </div>

      {/* Center Breath Text Cue when in Breath Ring mode */}
      <div className="relative z-10 flex items-center justify-center pointer-events-none px-4">
        {visualMode === 'breath' && (
          <div className="text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-white">
              {breathLabel}
            </div>
            <div className="text-xs text-slate-300/80">5s in · 5s out · 6 breaths/min</div>
          </div>
        )}
      </div>

      {/* Bottom Minimal Floating Controls */}
      <div className="relative z-10 px-4 sm:px-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
        <div
          role="tablist"
          aria-label="Zen visual style"
          className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/15"
        >
          {(
            [
              { id: 'mandala', label: 'Chakra Mandala' },
              { id: 'waves', label: 'Wave Harmonics' },
              { id: 'breath', label: 'Breath Ring' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={visualMode === mode.id}
              onClick={() => setVisualMode(mode.id)}
              className={`min-h-[38px] px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold text-center leading-tight transition-colors ${
                visualMode === mode.id
                  ? 'bg-teal-300 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center justify-between gap-2.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2">
          <label className="flex items-center gap-2 text-xs text-slate-200">
            <Volume2 className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={100}
              value={volumePct}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Zen master volume"
              className="w-24"
            />
            <span className="font-mono tabular-nums w-8 text-right">{volumePct}%</span>
          </label>

          <button
            type="button"
            onClick={onOpenSleepTimer}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
          >
            <Timer className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {sleepRemainingSec ? formatTime(sleepRemainingSec) : 'Timer'}
            </span>
          </button>

          {isPlaying && (
            <button
              type="button"
              onClick={onStopAll}
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1 text-xs font-semibold text-white transition-colors"
            >
              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
