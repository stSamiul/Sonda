import React, { useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { EQ_BANDS, EQ_PRESETS, type EQPresetName } from '../types/audio';

interface EqualizerPanelProps {
  enabled: boolean;
  gains: number[];
  preset: EQPresetName;
  onToggleEnabled: () => void;
  onUpdateBand: (index: number, gainDb: number) => void;
  onSelectPreset: (preset: Exclude<EQPresetName, 'Custom'>) => void;
}

const PRESET_NAMES = Object.keys(EQ_PRESETS) as Array<Exclude<EQPresetName, 'Custom'>>;

interface VerticalFaderProps {
  label: string;
  gain: number;
  disabled: boolean;
  onChange: (gainDb: number) => void;
}

const VerticalFader: React.FC<VerticalFaderProps> = ({
  label,
  gain,
  disabled,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const db = Math.round((ratio * 24 - 12) * 2) / 2; // 0.5 dB steps
    onChange(db);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.buttons & 1) === 0 && e.pointerType === 'mouse') return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      updateFromClientY(e.clientY);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(12, gain + 0.5));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(-12, gain - 0.5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    }
  };

  const pct = ((gain + 12) / 24) * 100;

  return (
    <div className="flex flex-col items-center gap-2.5 flex-1">
      <span className="text-[11px] font-mono-tabular text-zinc-700 dark:text-zinc-300">
        {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
      </span>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} equalizer band`}
        aria-valuemin={-12}
        aria-valuemax={12}
        aria-valuenow={gain}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
        className={`relative w-11 h-40 sm:h-44 flex items-center justify-center touch-none cursor-ns-resize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A1F] rounded-lg ${
          disabled ? 'opacity-45' : ''
        }`}
      >
        {/* Center zero tick */}
        <div className="absolute left-2 right-2 top-1/2 h-px bg-zinc-300 dark:bg-white/[0.12] pointer-events-none" />

        {/* Vertical rail */}
        <div className="relative w-1.5 h-full rounded-full bg-zinc-200 dark:bg-[#111214] overflow-hidden pointer-events-none">
          {gain >= 0 ? (
            <div
              className="absolute left-0 right-0 bg-[#FF5A1F]"
              style={{
                bottom: '50%',
                height: `${(gain / 12) * 50}%`,
              }}
            />
          ) : (
            <div
              className="absolute left-0 right-0 bg-[#FF5A1F]"
              style={{
                top: '50%',
                height: `${(Math.abs(gain) / 12) * 50}%`,
              }}
            />
          )}
        </div>

        {/* Precision fader cap */}
        <div
          className="absolute w-7 h-3.5 rounded-sm bg-zinc-900 dark:bg-zinc-100 border border-zinc-700 dark:border-zinc-300 shadow-sm pointer-events-none flex items-center justify-center"
          style={{
            bottom: `calc(${pct}% - 7px)`,
          }}
        >
          <span className="w-3.5 h-px bg-[#FF5A1F]" />
        </div>
      </div>

      <span className="text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
        {label}
      </span>
    </div>
  );
};

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  enabled,
  gains,
  preset,
  onToggleEnabled,
  onUpdateBand,
  onSelectPreset,
}) => {
  // Compute SVG polyline points across 5 frequency bands
  const width = 300;
  const height = 56;
  const points = gains
    .map((g, i) => {
      const x = 22 + (i / (gains.length - 1)) * (width - 44);
      const y = height / 2 - (g / 12) * (height / 2 - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col h-full">
      {/* Header controls */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            5-Band Graphic EQ
          </span>
          <span aria-hidden="true">·</span>
          <span>{preset}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectPreset('Flat')}
            aria-label="Reset equalizer to flat"
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onToggleEnabled}
            aria-pressed={enabled}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              enabled
                ? 'bg-[#FF5A1F] text-white'
                : 'bg-zinc-100 dark:bg-[#111214] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-white/[0.08]'
            }`}
          >
            {enabled ? 'EQ Active' : 'Bypassed'}
          </button>
        </div>
      </div>

      {/* Live Response Curve Preview */}
      <div className="rounded-xl bg-zinc-50 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.06] p-3 mb-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-14 block">
          <line
            x1="12"
            y1={height / 2}
            x2={width - 12}
            y2={height / 2}
            stroke="currentColor"
            className="text-zinc-300 dark:text-zinc-700"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <polyline
            fill="none"
            stroke={enabled ? '#FF5A1F' : '#71717A'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
          {gains.map((g, i) => {
            const x = 22 + (i / (gains.length - 1)) * (width - 44);
            const y = height / 2 - (g / 12) * (height / 2 - 8);
            return (
              <circle
                key={EQ_BANDS[i].frequency}
                cx={x}
                cy={y}
                r="3.2"
                fill={enabled ? '#FF5A1F' : '#71717A'}
              />
            );
          })}
        </svg>
      </div>

      {/* Preset Selector */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {PRESET_NAMES.map((name) => {
          const active = preset === name && enabled;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectPreset(name)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-zinc-100 dark:bg-[#111214] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {/* 5 Precision Vertical Faders */}
      <div className="flex items-center justify-between gap-2 pt-2 pb-1">
        {EQ_BANDS.map((band, idx) => (
          <VerticalFader
            key={band.frequency}
            label={band.label}
            gain={gains[idx] ?? 0}
            disabled={!enabled}
            onChange={(val) => onUpdateBand(idx, val)}
          />
        ))}
      </div>

      <p className="mt-4 text-[11px] text-zinc-400 dark:text-zinc-500 text-center">
        Drag sliders or use arrow keys (±12 dB range)
      </p>
    </div>
  );
};
