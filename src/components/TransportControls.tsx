import React from 'react';
import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RepeatMode } from '../types/audio';
import { formatTime } from '../utils/formatTime';

interface TransportControlsProps {
  hasTrack: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

export const TransportControls: React.FC<TransportControlsProps> = ({
  hasTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
}) => {
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePct = muted ? 0 : Math.round(volume * 100);

  return (
    <section
      aria-label="Playback Controls"
      className="rounded-2xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.08] p-4 sm:p-5"
    >
      {/* Scrub Progress Bar */}
      <div className="mb-4">
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.25}
          value={duration > 0 ? currentTime : 0}
          disabled={!hasTrack || duration <= 0}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Seek audio position"
          className="sonda-range w-full disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: `linear-gradient(to right, #FF5A1F ${progressPct}%, rgba(113,113,122,0.28) ${progressPct}%)`,
            height: '4px',
            borderRadius: '9999px',
          }}
        />
        <div className="flex items-center justify-between mt-1.5 text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
          <span>{formatTime(currentTime)}</span>
          <span>-{formatTime(Math.max(0, duration - currentTime))}</span>
        </div>
      </div>

      {/* Tactile Mechanical Transport Buttons */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-pressed={shuffle}
          aria-label={shuffle ? 'Shuffle on' : 'Shuffle off'}
          title={shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
          className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.96] cursor-pointer ${
            shuffle
              ? 'bg-[#FF5A1F]/12 text-[#FF5A1F] border border-[#FF5A1F]/30'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] border border-transparent'
          }`}
        >
          <Shuffle className="w-4 h-4" />
          <span className="hidden sm:inline whitespace-nowrap">
            {shuffle ? 'Shuffle' : 'Order'}
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasTrack}
            aria-label="Previous track"
            className="min-w-[48px] min-h-[48px] rounded-xl bg-zinc-100 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.95] transition-all duration-150 cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!hasTrack}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-w-[64px] min-h-[52px] px-5 rounded-xl bg-[#FF5A1F] text-white flex items-center justify-center shadow-sm hover:bg-[#e84e17] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.96] transition-all duration-150 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasTrack}
            aria-label="Next track"
            className="min-w-[48px] min-h-[48px] rounded-xl bg-zinc-100 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.95] transition-all duration-150 cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label={`Repeat mode: ${repeat}`}
          title={`Repeat: ${repeat}`}
          className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.96] cursor-pointer ${
            repeat !== 'off'
              ? 'bg-[#FF5A1F]/12 text-[#FF5A1F] border border-[#FF5A1F]/30'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] border border-transparent'
          }`}
        >
          {repeat === 'one' ? (
            <Repeat1 className="w-4 h-4" />
          ) : (
            <Repeat className="w-4 h-4" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">
            {repeat === 'off' ? 'Repeat' : repeat === 'all' ? 'All' : 'One'}
          </span>
        </button>
      </div>

      {/* Precision Volume Control */}
      <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-white/[0.06] flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute volume' : 'Mute volume'}
          className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-4 h-4 text-[#FF5A1F]" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          aria-label="Master volume"
          className="sonda-range flex-1"
          style={{
            background: `linear-gradient(to right, #FF5A1F ${volumePct}%, rgba(113,113,122,0.28) ${volumePct}%)`,
            height: '4px',
            borderRadius: '9999px',
          }}
        />

        <span className="w-10 text-right text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
          {volumePct}%
        </span>
      </div>
    </section>
  );
};
