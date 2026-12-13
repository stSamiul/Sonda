import React, { useEffect, useRef, useState } from 'react';
import { Disc3 } from 'lucide-react';
import type { Track } from '../types/audio';
import { formatTime } from '../utils/formatTime';

interface CassetteDeckProps {
  track: Track | null;
  trackIndex: number;
  totalTracks: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  analyserNode: AnalyserNode | null;
  onQuickScan?: () => void;
}

export const CassetteDeck: React.FC<CassetteDeckProps> = ({
  track,
  trackIndex,
  totalTracks,
  isPlaying,
  currentTime,
  duration,
  analyserNode,
  onQuickScan,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const leftAngleRef = useRef(0);
  const rightAngleRef = useRef(0);
  const tapeOffsetRef = useRef(0);
  const leftWheelRef = useRef<SVGGElement | null>(null);
  const rightWheelRef = useRef<SVGGElement | null>(null);
  const tapeLineRef = useRef<SVGLineElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedBarsRef = useRef<Float32Array>(new Float32Array(44));
  const peakDotsRef = useRef<Float32Array>(new Float32Array(44));

  const progress =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  // Area-conserving cassette tape pack radii
  const rHub = 14;
  const rMax = 35;
  const leftTapeRadius = Math.sqrt(
    rHub * rHub + (1 - progress) * (rMax * rMax - rHub * rHub)
  );
  const rightTapeRadius = Math.sqrt(
    rHub * rHub + progress * (rMax * rMax - rHub * rHub)
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Unified high-precision animation loop for minimalist reels + live spectrum bars
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext('2d') ?? null;
    const barCount = 44;
    const freqData = analyserNode ? new Uint8Array(analyserNode.frequencyBinCount) : null;

    let rafId = 0;
    let lastTime = performance.now();

    const drawSpectrum = (active: boolean) => {
      if (!canvas || !ctx2d) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      if (active && analyserNode && freqData && !prefersReducedMotion) {
        analyserNode.getByteFrequencyData(freqData);
      }

      const step = w / barCount;
      const barW = Math.max(2 * dpr, Math.min(3 * dpr, step * 0.36));
      const bottomY = h - 3 * dpr;
      const maxBarH = h - 10 * dpr;

      for (let i = 0; i < barCount; i++) {
        let target = 0;
        if (active && freqData && !prefersReducedMotion) {
          // Map logarithmic-feeling lower/mid focus across 44 minimalist bars
          const binIdx = Math.min(
            freqData.length - 1,
            Math.floor((i / barCount) * (freqData.length * 0.72))
          );
          target = freqData[binIdx] / 255;
        }

        // Exponential smoothing + peak dot gravity
        const current = smoothedBarsRef.current[i];
        const next = target > current
          ? current + (target - current) * 0.45
          : current * 0.84;
        smoothedBarsRef.current[i] = next < 0.004 ? 0 : next;

        const barH = Math.max(2 * dpr, next * maxBarH);
        if (barH >= peakDotsRef.current[i]) {
          peakDotsRef.current[i] = barH;
        } else {
          peakDotsRef.current[i] = Math.max(2 * dpr, peakDotsRef.current[i] - 0.6 * dpr);
        }

        const x = Math.round(i * step + (step - barW) / 2);

        // Minimalist neutral bar body
        ctx2d.fillStyle = next > 0.03 ? 'rgba(228, 228, 231, 0.34)' : 'rgba(113, 113, 122, 0.32)';
        ctx2d.beginPath();
        ctx2d.roundRect(x, bottomY - barH, barW, barH, barW / 2);
        ctx2d.fill();

        // Crisp signal-orange peak cap when active
        if (next > 0.05) {
          const peakY = bottomY - peakDotsRef.current[i];
          ctx2d.fillStyle = '#FF5A1F';
          ctx2d.beginPath();
          ctx2d.roundRect(x, peakY, barW, Math.max(2 * dpr, barW), barW / 2);
          ctx2d.fill();
        }
      }
    };

    if (!isPlaying || prefersReducedMotion) {
      drawSpectrum(false);
      return;
    }

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const p = progressRef.current;
      const leftSpeed = 135 + p * 65;
      const rightSpeed = 200 - p * 65;

      leftAngleRef.current = (leftAngleRef.current + leftSpeed * dt) % 360;
      rightAngleRef.current = (rightAngleRef.current + rightSpeed * dt) % 360;
      tapeOffsetRef.current = (tapeOffsetRef.current - 32 * dt) % 16;

      if (leftWheelRef.current) {
        leftWheelRef.current.setAttribute(
          'transform',
          `rotate(${leftAngleRef.current.toFixed(2)} 104 46)`
        );
      }
      if (rightWheelRef.current) {
        rightWheelRef.current.setAttribute(
          'transform',
          `rotate(${rightAngleRef.current.toFixed(2)} 296 46)`
        );
      }
      if (tapeLineRef.current) {
        tapeLineRef.current.setAttribute(
          'stroke-dashoffset',
          tapeOffsetRef.current.toFixed(2)
        );
      }

      drawSpectrum(true);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, prefersReducedMotion, analyserNode]);

  return (
    <section
      aria-label="Digital Cassette Deck"
      className="rounded-2xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.08] p-4 sm:p-6 transition-colors"
    >
      {/* Top hardware label strip */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            Digital Deck
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {totalTracks > 0
              ? `Track ${String(trackIndex + 1).padStart(2, '0')} / ${String(
                  totalTracks
                ).padStart(2, '0')}`
              : 'Empty Bay'}
          </span>
        </div>
        <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
          {isPlaying ? (
            <span className="text-[#FF5A1F] font-medium">Playing</span>
          ) : track ? (
            <span>Paused</span>
          ) : (
            <span>Standby</span>
          )}
        </div>
      </div>

      {/* Modern Minimalist Tape + Live Spectrum Visualizer Viewport */}
      <div className="relative rounded-xl bg-zinc-950 dark:bg-[#0D0E10] border border-zinc-800/80 dark:border-white/[0.06] p-4 sm:p-5 overflow-hidden">
        {/* Minimalist Dual Geometric Reels & Tape Transfer */}
        <svg
          viewBox="0 0 400 92"
          className="w-full h-auto block select-none"
          role="img"
          aria-label={
            track
              ? `Minimalist tape reels and live spectrum playing ${track.title}`
              : 'Idle minimalist tape reels'
          }
        >
          {/* Sleek horizontal tape tension path */}
          <line
            x1="104"
            y1="82"
            x2="296"
            y2="82"
            stroke="#27272A"
            strokeWidth="1"
          />
          <line
            ref={tapeLineRef}
            x1="104"
            y1="82"
            x2="296"
            y2="82"
            stroke="#52525B"
            strokeWidth="1.5"
            strokeDasharray="4 12"
          />

          {/* Center progress hairline */}
          <line
            x1="168"
            y1="46"
            x2="232"
            y2="46"
            stroke="#27272A"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="168"
            y1="46"
            x2={168 + 64 * progress}
            y2="46"
            stroke="#FF5A1F"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Left Supply Tape Pack (shrinks smoothly as track plays) */}
          <circle
            cx="104"
            cy="46"
            r={leftTapeRadius}
            fill="rgba(255,255,255,0.03)"
            stroke="#2E3138"
            strokeWidth="1"
          />

          {/* Right Take-Up Tape Pack (grows smoothly as track plays) */}
          <circle
            cx="296"
            cy="46"
            r={rightTapeRadius}
            fill="rgba(255,255,255,0.03)"
            stroke="#2E3138"
            strokeWidth="1"
          />

          {/* Left Minimalist Spool */}
          <g ref={leftWheelRef}>
            <circle cx="104" cy="46" r="14" fill="#0D0E10" stroke="#D4D4D8" strokeWidth="1.25" />
            <circle cx="104" cy="46" r="4.5" fill="none" stroke="#FF5A1F" strokeWidth="1.5" />
            {[0, 120, 240].map((deg) => (
              <line
                key={deg}
                x1="104"
                y1="34"
                x2="104"
                y2="39"
                stroke="#D4D4D8"
                strokeWidth="1.5"
                strokeLinecap="round"
                transform={`rotate(${deg} 104 46)`}
              />
            ))}
          </g>

          {/* Right Minimalist Spool */}
          <g ref={rightWheelRef}>
            <circle cx="296" cy="46" r="14" fill="#0D0E10" stroke="#D4D4D8" strokeWidth="1.25" />
            <circle cx="296" cy="46" r="4.5" fill="none" stroke="#D4D4D8" strokeWidth="1.5" />
            {[0, 120, 240].map((deg) => (
              <line
                key={deg}
                x1="296"
                y1="34"
                x2="296"
                y2="39"
                stroke="#D4D4D8"
                strokeWidth="1.5"
                strokeLinecap="round"
                transform={`rotate(${deg} 296 46)`}
              />
            ))}
          </g>
        </svg>

        {/* Live Precision Spectrum Visualizer */}
        <div className="mt-3 pt-3 border-t border-white/[0.06]">
          <canvas
            ref={canvasRef}
            className="w-full h-14 block"
            aria-hidden="true"
          />
        </div>

        {/* Quick zero-state prompt overlay when bay is empty */}
        {!track && onQuickScan && (
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              Drop MP3 files anywhere or scan a music folder to load tape.
            </p>
            <button
              type="button"
              onClick={onQuickScan}
              className="px-3 py-1.5 rounded-lg bg-[#FF5A1F] text-white text-xs font-medium whitespace-nowrap shrink-0 hover:bg-[#e54e17] active:scale-[0.97] transition-all cursor-pointer"
            >
              Scan Folder
            </button>
          </div>
        )}
      </div>

      {/* OLED Track Readout */}
      <div className="mt-4 flex items-center gap-3.5 min-h-[52px]">
        <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden">
          {track?.coverUrl ? (
            <img
              src={track.coverUrl}
              alt={`${track.title} artwork`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Disc3
              className={`w-5 h-5 text-zinc-400 dark:text-zinc-500 ${
                isPlaying && !prefersReducedMotion ? 'animate-spin' : ''
              }`}
              style={isPlaying && !prefersReducedMotion ? { animationDuration: '5s' } : undefined}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {track ? track.title : 'No Track Loaded'}
          </h2>
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
            <span className="truncate">{track ? track.artist : 'Sonda Walkman'}</span>
            {track?.album && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{track.album}</span>
              </>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-xs sm:text-sm font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200">
            {formatTime(currentTime)}
          </div>
          <div className="text-[11px] font-mono-tabular text-zinc-400 dark:text-zinc-500">
            {formatTime(duration)}
          </div>
        </div>
      </div>
    </section>
  );
};
