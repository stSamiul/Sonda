import React, { useMemo, useState } from 'react';
import {
  FileAudio,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Track } from '../types/audio';
import { formatTime } from '../utils/formatTime';

interface TrackQueueProps {
  tracks: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isScanning: boolean;
  scanProgress: { loaded: number; total: number } | null;
  hasSavedFolder: boolean;
  onSelectTrack: (index: number) => void;
  onRemoveTrack: (index: number) => void;
  onClearQueue: () => void;
  onScanFolder: () => void;
  onPickFiles: () => void;
  onRescanSavedFolder: () => void;
  onLoadDemo: () => void;
}

export const TrackQueue: React.FC<TrackQueueProps> = ({
  tracks,
  currentIndex,
  isPlaying,
  isScanning,
  scanProgress,
  hasSavedFolder,
  onSelectTrack,
  onRemoveTrack,
  onClearQueue,
  onScanFolder,
  onPickFiles,
  onRescanSavedFolder,
  onLoadDemo,
}) => {
  const [query, setQuery] = useState('');

  const totalDuration = useMemo(
    () => tracks.reduce((acc, t) => acc + (t.duration || 0), 0),
    [tracks]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks.map((t, index) => ({ track: t, index }));
    return tracks
      .map((t, index) => ({ track: t, index }))
      .filter(
        ({ track }) =>
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.relativePath.toLowerCase().includes(q)
      );
  }, [tracks, query]);

  return (
    <div className="flex flex-col h-full">
      {/* Library Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200">
            {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
          </span>
          {totalDuration > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{formatTime(totalDuration)}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {hasSavedFolder && (
            <button
              type="button"
              onClick={onRescanSavedFolder}
              disabled={isScanning}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Rescan</span>
            </button>
          )}
          <button
            type="button"
            onClick={onScanFolder}
            disabled={isScanning}
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-[#111214] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/[0.08] hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Folder</span>
          </button>
          <button
            type="button"
            onClick={onPickFiles}
            disabled={isScanning}
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-[#111214] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/[0.08] hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Files</span>
          </button>
          {tracks.length > 0 && (
            <button
              type="button"
              onClick={onClearQueue}
              aria-label="Clear queue"
              title="Clear queue"
              className="min-w-[36px] min-h-[36px] rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scan Progress Indicator */}
      {isScanning && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-[#FF5A1F]/10 border border-[#FF5A1F]/25 text-xs text-[#FF5A1F] flex items-center justify-between">
          <span>Scanning MP3 files on device...</span>
          {scanProgress && (
            <span className="font-mono-tabular">
              {scanProgress.loaded} / {scanProgress.total}
            </span>
          )}
        </div>
      )}

      {/* Search Bar */}
      {tracks.length > 0 && (
        <div className="relative mb-3">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tracks, artists, or folders..."
            aria-label="Filter queue"
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-zinc-50 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-[#FF5A1F]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Empty State or Track Rows */}
      {tracks.length === 0 ? (
        <div className="flex-1 min-h-[260px] rounded-xl border border-dashed border-zinc-300 dark:border-white/[0.12] bg-zinc-50/70 dark:bg-[#111214]/60 flex flex-col items-center justify-center text-center p-6">
          <div className="w-11 h-11 rounded-xl bg-zinc-200/70 dark:bg-[#1A1C20] flex items-center justify-center mb-3 text-zinc-500 dark:text-zinc-400">
            <FileAudio className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Load your local MP3 library
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs mt-1.5 leading-relaxed">
            Scan a music folder on your device or drag and drop MP3 files and folders anywhere onto Sonda.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
            <button
              type="button"
              onClick={onScanFolder}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF5A1F] text-white text-xs font-medium hover:bg-[#e84e17] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              Scan Music Folder
            </button>
            <button
              type="button"
              onClick={onPickFiles}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.08] text-zinc-800 dark:text-zinc-200 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-white/[0.05] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              Select MP3 Files
            </button>
          </div>
          <button
            type="button"
            onClick={onLoadDemo}
            className="mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#FF5A1F] transition-colors cursor-pointer underline underline-offset-4"
          >
            Or load built-in demo tape to test audio
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex-1 min-h-[200px] flex items-center justify-center text-xs text-zinc-500 dark:text-zinc-400">
          No tracks matching "{query}"
        </div>
      ) : (
        <ul className="flex-1 max-h-[390px] lg:max-h-[440px] overflow-y-auto sonda-scroll divide-y divide-zinc-100 dark:divide-white/[0.06] pr-1">
          {filtered.map(({ track, index }) => {
            const active = index === currentIndex;
            return (
              <li key={track.id} className="group flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTrack(index)}
                  className={`flex-1 min-w-0 min-h-[56px] py-2.5 px-2.5 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF5A1F]/10 text-zinc-900 dark:text-zinc-100'
                      : 'hover:bg-zinc-100/80 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className={`w-7 text-center text-xs font-mono-tabular shrink-0 ${
                      active
                        ? 'text-[#FF5A1F] font-semibold'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {active && isPlaying ? '▶' : String(index + 1).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium truncate ${
                        active
                          ? 'text-[#FF5A1F]'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {track.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      <span className="truncate">{track.artist}</span>
                      {track.album && track.album !== 'Local Library' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{track.album}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <span className="text-xs font-mono-tabular text-zinc-400 dark:text-zinc-500 shrink-0">
                    {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveTrack(index)}
                  aria-label={`Remove ${track.title}`}
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-white/[0.05] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
