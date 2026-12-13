import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HelpCircle, Moon, Sliders, Sun, Volume2, VolumeX, ListMusic, Upload, FolderOpen } from 'lucide-react';
import { CassetteDeck } from './components/CassetteDeck';
import { EqualizerPanel } from './components/EqualizerPanel';
import { InstallManualModal } from './components/InstallManualModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SondaLogo } from './components/SondaLogo';
import { TrackQueue } from './components/TrackQueue';
import { TransportControls } from './components/TransportControls';
import { useAudioEngine } from './hooks/useAudioEngine';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  buildTracksFromEntries,
  extractDroppedAudioEntries,
  extractFileListEntries,
  scanDirectoryHandle,
} from './utils/fileScanner';
import { createDemoTapeTrack } from './utils/sampleAudio';
import {
  clearSavedDirectoryHandle,
  loadSavedDirectoryHandle,
  saveDirectoryHandle,
} from './utils/storage';

type StudioTab = 'queue' | 'eq';

export default function App() {
  const engine = useAudioEngine();
  const pwaInstall = usePWAInstall();

  const [activeTab, setActiveTab] = useState<StudioTab>('queue');
  const [showManual, setShowManual] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [savedFolderHandle, setSavedFolderHandle] = useState<FileSystemDirectoryHandle | null>(null);

  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  // Check if a previously granted directory handle is available in IndexedDB
  useEffect(() => {
    void loadSavedDirectoryHandle().then((handle) => {
      if (handle) setSavedFolderHandle(handle);
    });
  }, []);

  // Global keyboard shortcuts (Space to play/pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.getAttribute('role') === 'slider') {
        return;
      }
      if (e.code === 'Space' && engine.tracks.length > 0) {
        e.preventDefault();
        void engine.togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [engine]);

  const ingestEntries = useCallback(
    async (
      entries: Array<{ file: File; relativePath: string }>,
      mode: 'replace' | 'append'
    ) => {
      if (entries.length === 0) {
        setScanNotice('No MP3 or supported audio files found in that selection.');
        return;
      }

      setScanNotice(null);
      setIsScanning(true);
      setScanProgress({ loaded: 0, total: entries.length });

      try {
        const builtTracks = await buildTracksFromEntries(entries, (loaded, total) => {
          setScanProgress({ loaded, total });
        });
        engine.loadLibrary(builtTracks, mode);
        setActiveTab('queue');
      } catch {
        setScanNotice('Could not read one or more selected files.');
      } finally {
        setIsScanning(false);
        setScanProgress(null);
      }
    },
    [engine]
  );

  const handleScanFolder = useCallback(async () => {
    setScanNotice(null);

    const isTopWindow = (() => {
      try {
        return window.self === window.top;
      } catch {
        return false;
      }
    })();

    if (isTopWindow && 'showDirectoryPicker' in window) {
      try {
        const picker = (
          window as unknown as {
            showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
          }
        ).showDirectoryPicker;
        const dirHandle = await picker({ mode: 'read' });
        await saveDirectoryHandle(dirHandle);
        setSavedFolderHandle(dirHandle);

        setIsScanning(true);
        const entries = await scanDirectoryHandle(dirHandle);
        await ingestEntries(entries, 'replace');
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') {
          setIsScanning(false);
          return;
        }
        // Fallback cleanly to webkitdirectory input if restricted
      }
    }

    folderInputRef.current?.click();
  }, [ingestEntries]);

  const handleLoadDemoTape = useCallback(() => {
    const demoTrack = createDemoTapeTrack();
    engine.loadLibrary([demoTrack], 'replace');
    setTimeout(() => {
      void engine.togglePlay();
    }, 60);
  }, [engine]);

  const handleRescanSavedFolder = useCallback(async () => {
    if (!savedFolderHandle) return;
    setScanNotice(null);

    try {
      const handleWithPerm = savedFolderHandle as FileSystemDirectoryHandle & {
        queryPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
        requestPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
      };

      if (handleWithPerm.queryPermission) {
        let perm = await handleWithPerm.queryPermission({ mode: 'read' });
        if (perm !== 'granted' && handleWithPerm.requestPermission) {
          perm = await handleWithPerm.requestPermission({ mode: 'read' });
        }
        if (perm !== 'granted') {
          setScanNotice('Folder permission declined. Select the folder again to scan.');
          return;
        }
      }

      setIsScanning(true);
      const entries = await scanDirectoryHandle(savedFolderHandle);
      await ingestEntries(entries, 'replace');
    } catch {
      await clearSavedDirectoryHandle();
      setSavedFolderHandle(null);
      setIsScanning(false);
      setScanNotice('Saved folder is no longer accessible. Please select it again.');
    }
  }, [savedFolderHandle, ingestEntries]);

  const handlePickFiles = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'replace' | 'append'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const entries = extractFileListEntries(files);
    await ingestEntries(entries, mode);
    e.target.value = '';
  };

  // Drag-and-drop handlers across the whole viewport
  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingOver(false);

    const entries = await extractDroppedAudioEntries(e.dataTransfer);
    const mode = engine.tracks.length === 0 ? 'replace' : 'append';
    await ingestEntries(entries, mode);
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="min-h-screen flex flex-col bg-[#F4F4F5] dark:bg-[#111214] text-zinc-900 dark:text-zinc-100 transition-colors"
    >
      {/* Hidden device file/folder pickers */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3,audio/*"
        multiple
        className="hidden"
        onChange={(e) =>
          void handleFileInputChange(e, engine.tracks.length === 0 ? 'replace' : 'append')
        }
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        multiple
        className="hidden"
        onChange={(e) => void handleFileInputChange(e, 'replace')}
      />

      {/* 3-Zone Minimalist Top Bar (Using custom Sonda icon only) */}
      <header className="sticky top-0 z-30 h-14 border-b border-zinc-200 dark:border-white/[0.08] bg-[#F4F4F5]/90 dark:bg-[#111214]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Sonda Brand Mark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A1F] rounded-lg"
          >
            <SondaLogo className="w-7 h-7" />
            <span className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Sonda
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Nav/Utility Actions */}
          <nav
            aria-label="Player utilities"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            <button
              type="button"
              onClick={() => void handleScanFolder()}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Scan Folder
            </button>
            <button
              type="button"
              onClick={handlePickFiles}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Files
            </button>
            <button
              type="button"
              onClick={engine.toggleClicksEnabled}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {engine.clicksEnabled ? 'Clicks: On' : 'Clicks: Off'}
            </button>
            <button
              type="button"
              onClick={engine.toggleTheme}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {engine.theme === 'dark' ? 'Light Surface' : 'Dark Surface'}
            </button>
            <button
              type="button"
              onClick={() => setShowManual(true)}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              User Guide
            </button>
          </nav>

          {/* Zone 3: Single Primary Action (Install Sonda or Quick Controls on Mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex md:hidden items-center gap-1">
              <button
                type="button"
                onClick={engine.toggleClicksEnabled}
                aria-label={engine.clicksEnabled ? 'Mute click sounds' : 'Enable click sounds'}
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                {engine.clicksEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={engine.toggleTheme}
                aria-label="Toggle theme"
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                {engine.theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                aria-label="Open User Manual"
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>

            <PWAInstallButton
              isInstallable={pwaInstall.isInstallable}
              isInstalled={pwaInstall.isInstalled}
              onInstall={pwaInstall.install}
              onOpenManual={() => setShowManual(true)}
            />

            <button
              type="button"
              onClick={() => void handleScanFolder()}
              className="md:hidden min-h-[38px] px-3 rounded-xl bg-[#FF5A1F] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Scan</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Walkman Workspace */}
      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {(scanNotice || engine.audioError) && (
          <div
            role="alert"
            className="mb-5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-700 dark:text-amber-300 flex items-center justify-between gap-3"
          >
            <span>{scanNotice || engine.audioError}</span>
            <button
              type="button"
              onClick={() => setScanNotice(null)}
              className="text-xs font-medium underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Column: Minimalist Cassette Deck + Transport */}
          <div className="lg:col-span-6 flex flex-col gap-4 sm:gap-5">
            <CassetteDeck
              track={engine.currentTrack}
              trackIndex={engine.currentIndex}
              totalTracks={engine.tracks.length}
              isPlaying={engine.isPlaying}
              currentTime={engine.currentTime}
              duration={engine.duration}
              analyserNode={engine.analyserNode}
              onQuickScan={() => void handleScanFolder()}
            />

            <TransportControls
              hasTrack={engine.tracks.length > 0}
              isPlaying={engine.isPlaying}
              currentTime={engine.currentTime}
              duration={engine.duration}
              volume={engine.volume}
              muted={engine.muted}
              shuffle={engine.shuffle}
              repeat={engine.repeat}
              onTogglePlay={() => void engine.togglePlay()}
              onPrev={engine.prevTrack}
              onNext={() => engine.nextTrack(false)}
              onSeek={engine.seek}
              onVolumeChange={engine.setVolume}
              onToggleMute={engine.toggleMute}
              onToggleShuffle={engine.toggleShuffle}
              onCycleRepeat={engine.cycleRepeat}
            />
          </div>

          {/* Right Column: Queue & 5-Band EQ Studio Panel */}
          <section
            aria-label="Library and Equalizer"
            className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.08] p-4 sm:p-5 flex flex-col"
          >
            {/* Segmented Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#111214] border border-zinc-200/70 dark:border-white/[0.06] mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'queue'
                    ? 'bg-white dark:bg-[#1A1C20] text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5" />
                <span>Queue ({engine.tracks.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('eq')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'eq'
                    ? 'bg-white dark:bg-[#1A1C20] text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>5-Band EQ</span>
              </button>
            </div>

            {activeTab === 'queue' ? (
              <TrackQueue
                tracks={engine.tracks}
                currentIndex={engine.currentIndex}
                isPlaying={engine.isPlaying}
                isScanning={isScanning}
                scanProgress={scanProgress}
                hasSavedFolder={Boolean(savedFolderHandle)}
                onSelectTrack={engine.selectTrack}
                onRemoveTrack={engine.removeTrack}
                onClearQueue={engine.clearQueue}
                onScanFolder={() => void handleScanFolder()}
                onPickFiles={handlePickFiles}
                onRescanSavedFolder={() => void handleRescanSavedFolder()}
                onLoadDemo={handleLoadDemoTape}
              />
            ) : (
              <EqualizerPanel
                enabled={engine.eqEnabled}
                gains={engine.eqGains}
                preset={engine.eqPreset}
                onToggleEnabled={engine.toggleEqEnabled}
                onUpdateBand={engine.updateEqBand}
                onSelectPreset={engine.applyEqPreset}
              />
            )}
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 text-xs text-zinc-400 dark:text-zinc-500 flex flex-wrap items-center justify-between gap-2">
        <span>Sonda · Free open-source local MP3 Walkman</span>
        <div className="flex items-center gap-3">
          <span>Drag & drop MP3s or folders · Press Space to play/pause</span>
          <button
            type="button"
            onClick={() => setShowManual(true)}
            className="text-zinc-600 dark:text-zinc-300 hover:text-[#FF5A1F] underline underline-offset-4 cursor-pointer"
          >
            Install & User Manual
          </button>
        </div>
      </footer>

      {/* Full-Window Drag-and-Drop Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
          <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-[#FF5A1F] bg-[#1A1C20] p-8 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F] flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-zinc-100">
              Drop MP3 files or folders
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Sonda will scan nested folders and load tracks onto the tape deck.
            </p>
          </div>
        </div>
      )}

      <InstallManualModal
        isOpen={showManual}
        isInstallable={pwaInstall.isInstallable}
        isInstalled={pwaInstall.isInstalled}
        onInstallNow={pwaInstall.install}
        onClose={() => setShowManual(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
