import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EQ_BANDS,
  EQ_PRESETS,
  type EQPresetName,
  type RepeatMode,
  type Track,
  type UserPreferences,
} from '../types/audio';
import { playMechanicalSound } from '../utils/mechanicalAudio';
import { loadPreferences, savePreferences } from '../utils/storage';

function buildShuffledIndices(length: number, anchorIndex: number): number[] {
  const indices = Array.from({ length }, (_, i) => i).filter((i) => i !== anchorIndex);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return anchorIndex >= 0 && anchorIndex < length ? [anchorIndex, ...indices] : indices;
}

export function useAudioEngine() {
  const initialPrefs = useMemo(() => loadPreferences(), []);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(initialPrefs.volume);
  const [muted, setMuted] = useState<boolean>(initialPrefs.muted);
  const [shuffle, setShuffle] = useState<boolean>(initialPrefs.shuffle);
  const [repeat, setRepeat] = useState<RepeatMode>(initialPrefs.repeat);
  const [eqEnabled, setEqEnabled] = useState<boolean>(initialPrefs.eqEnabled);
  const [eqGains, setEqGains] = useState<number[]>(initialPrefs.eqGains);
  const [eqPreset, setEqPreset] = useState<EQPresetName>(initialPrefs.eqPreset);
  const [clicksEnabled, setClicksEnabled] = useState<boolean>(initialPrefs.clicksEnabled);
  const [theme, setTheme] = useState<'dark' | 'light'>(initialPrefs.theme);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const filterNodesRef = useRef<BiquadFilterNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const shuffleOrderRef = useRef<number[]>([]);

  // Refs to keep event handlers fresh
  const stateRef = useRef({
    tracks,
    currentIndex,
    shuffle,
    repeat,
    clicksEnabled,
  });
  stateRef.current = { tracks, currentIndex, shuffle, repeat, clicksEnabled };

  // Persist user preferences
  useEffect(() => {
    const prefs: UserPreferences = {
      volume,
      muted,
      shuffle,
      repeat,
      eqEnabled,
      eqGains,
      eqPreset,
      clicksEnabled,
      theme,
    };
    savePreferences(prefs);
  }, [volume, muted, shuffle, repeat, eqEnabled, eqGains, eqPreset, clicksEnabled, theme]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#111214' : '#F4F4F5');
    }
  }, [theme]);

  // Initialize Web Audio 5-Band Equalizer Graph on user gesture
  const ensureWebAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const filters = EQ_BANDS.map((band, idx) => {
        const filter = ctx.createBiquadFilter();
        filter.type = band.type;
        filter.frequency.value = band.frequency;
        filter.Q.value = band.q;
        filter.gain.value = eqEnabled ? eqGains[idx] ?? 0 : 0;
        return filter;
      });

      const gain = ctx.createGain();
      gain.gain.value = muted ? 0 : volume;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;

      // Chain: source -> filter[0..4] -> gain -> analyser -> destination
      let prev: AudioNode = source;
      for (const filter of filters) {
        prev.connect(filter);
        prev = filter;
      }
      prev.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      sourceNodeRef.current = source;
      filterNodesRef.current = filters;
      gainNodeRef.current = gain;
      setAnalyserNode(analyser);
      audio.volume = 1;
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, [eqEnabled, eqGains, muted, volume]);

  // Apply EQ changes smoothly without clicks/pops
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const filters = filterNodesRef.current;
    if (!ctx || filters.length !== 5) return;

    const now = ctx.currentTime;
    filters.forEach((filter, idx) => {
      const targetGain = eqEnabled ? eqGains[idx] ?? 0 : 0;
      filter.gain.setTargetAtTime(targetGain, now, 0.015);
    });
  }, [eqEnabled, eqGains]);

  // Apply volume / mute smoothly
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const gainNode = gainNodeRef.current;
    if (ctx && gainNode) {
      gainNode.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.015);
    } else if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const loadAndPlayIndex = useCallback(
    async (index: number, autoPlay = true) => {
      const { tracks: list } = stateRef.current;
      const audio = audioRef.current;
      if (!audio || index < 0 || index >= list.length) return;

      const track = list[index];
      setAudioError(null);
      setCurrentIndex(index);
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }

      const objectUrl = URL.createObjectURL(track.file);
      audioUrlRef.current = objectUrl;
      audio.src = objectUrl;
      audio.load();

      if (autoPlay) {
        ensureWebAudioGraph();
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    },
    [ensureWebAudioGraph]
  );

  const nextTrack = useCallback(
    (fromEnded = false) => {
      const { tracks: list, currentIndex: idx, shuffle: isShuffled, repeat: rep, clicksEnabled: clicks } =
        stateRef.current;
      if (list.length === 0) return;
      if (!fromEnded) {
        playMechanicalSound('skip', clicks);
      }

      if (isShuffled) {
        if (shuffleOrderRef.current.length !== list.length) {
          shuffleOrderRef.current = buildShuffledIndices(list.length, idx);
        }
        const pos = shuffleOrderRef.current.indexOf(idx);
        const nextPos = pos + 1;
        if (nextPos < shuffleOrderRef.current.length) {
          void loadAndPlayIndex(shuffleOrderRef.current[nextPos], true);
          return;
        }
        if (rep === 'all' || !fromEnded) {
          shuffleOrderRef.current = buildShuffledIndices(list.length, -1);
          void loadAndPlayIndex(shuffleOrderRef.current[0] ?? 0, true);
          return;
        }
        setIsPlaying(false);
        return;
      }

      const nextIdx = idx + 1;
      if (nextIdx < list.length) {
        void loadAndPlayIndex(nextIdx, true);
      } else if (rep === 'all' || !fromEnded) {
        void loadAndPlayIndex(0, true);
      } else {
        setIsPlaying(false);
      }
    },
    [loadAndPlayIndex]
  );

  const prevTrack = useCallback(() => {
    const { tracks: list, currentIndex: idx, shuffle: isShuffled, clicksEnabled: clicks } =
      stateRef.current;
    const audio = audioRef.current;
    if (list.length === 0) return;

    playMechanicalSound('skip', clicks);

    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    if (isShuffled && shuffleOrderRef.current.length === list.length) {
      const pos = shuffleOrderRef.current.indexOf(idx);
      const prevPos = (pos - 1 + shuffleOrderRef.current.length) % shuffleOrderRef.current.length;
      void loadAndPlayIndex(shuffleOrderRef.current[prevPos], true);
      return;
    }

    const prevIdx = (idx - 1 + list.length) % list.length;
    void loadAndPlayIndex(prevIdx, true);
  }, [loadAndPlayIndex]);

  const togglePlay = useCallback(async () => {
    const { tracks: list, currentIndex: idx, clicksEnabled: clicks } = stateRef.current;
    const audio = audioRef.current;
    if (!audio || list.length === 0) return;

    playMechanicalSound('press', clicks);
    ensureWebAudioGraph();

    if (idx === -1) {
      await loadAndPlayIndex(0, true);
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [ensureWebAudioGraph, loadAndPlayIndex]);

  const seek = useCallback((timeSeconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(timeSeconds)) return;
    const clamped = Math.max(0, Math.min(timeSeconds, audio.duration || 0));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  // Create and wire core HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };

    const handleLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(dur);
      const idx = stateRef.current.currentIndex;
      if (dur > 0 && idx >= 0) {
        setTracks((prev) =>
          prev.map((t, i) => (i === idx && (!t.duration || t.duration === 0) ? { ...t, duration: dur } : t))
        );
      }
    };

    const handleEnded = () => {
      if (stateRef.current.repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
        return;
      }
      nextTrack(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Unable to decode this audio file. Try another MP3.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [nextTrack]);

  // Media Session API for hardware media keys & Android lock screen
  const currentTrack = currentIndex >= 0 && currentIndex < tracks.length ? tracks[currentIndex] : null;

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    if (currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [
          {
            src: currentTrack.coverUrl || '/pwa-512x512.png',
            sizes: '512x512',
            type: currentTrack.coverUrl ? 'image/jpeg' : 'image/png',
          },
        ],
      });
    } else {
      navigator.mediaSession.metadata = null;
    }

    navigator.mediaSession.setActionHandler('play', () => {
      void togglePlay();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      void togglePlay();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack(false));
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seek(details.seekTime);
      }
    });
  }, [currentTrack, togglePlay, prevTrack, nextTrack, seek]);

  const loadLibrary = useCallback(
    (incomingTracks: Track[], mode: 'replace' | 'append' = 'replace') => {
      playMechanicalSound('latch', stateRef.current.clicksEnabled);

      if (mode === 'replace') {
        // Revoke old cover art URLs
        stateRef.current.tracks.forEach((t) => {
          if (t.coverUrl) URL.revokeObjectURL(t.coverUrl);
        });

        setTracks(incomingTracks);
        shuffleOrderRef.current = buildShuffledIndices(incomingTracks.length, 0);
        if (incomingTracks.length > 0) {
          void loadAndPlayIndex(0, false);
        } else {
          setCurrentIndex(-1);
          setIsPlaying(false);
          setCurrentTime(0);
          setDuration(0);
        }
        return;
      }

      setTracks((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const uniqueIncoming = incomingTracks.filter((t) => !existingIds.has(t.id));
        const merged = [...prev, ...uniqueIncoming];
        shuffleOrderRef.current = buildShuffledIndices(
          merged.length,
          stateRef.current.currentIndex
        );
        if (prev.length === 0 && merged.length > 0) {
          setTimeout(() => void loadAndPlayIndex(0, false), 0);
        }
        return merged;
      });
    },
    [loadAndPlayIndex]
  );

  const selectTrack = useCallback(
    (index: number) => {
      playMechanicalSound('press', stateRef.current.clicksEnabled);
      if (stateRef.current.shuffle) {
        shuffleOrderRef.current = buildShuffledIndices(stateRef.current.tracks.length, index);
      }
      void loadAndPlayIndex(index, true);
    },
    [loadAndPlayIndex]
  );

  const removeTrack = useCallback(
    (index: number) => {
      playMechanicalSound('toggle', stateRef.current.clicksEnabled);
      setTracks((prev) => {
        const target = prev[index];
        if (target?.coverUrl) URL.revokeObjectURL(target.coverUrl);
        const updated = prev.filter((_, i) => i !== index);

        if (index === stateRef.current.currentIndex) {
          if (updated.length === 0) {
            audioRef.current?.pause();
            setCurrentIndex(-1);
            setIsPlaying(false);
            setCurrentTime(0);
            setDuration(0);
          } else {
            const nextIdx = Math.min(index, updated.length - 1);
            setTimeout(() => void loadAndPlayIndex(nextIdx, stateRef.current.tracks.length > 1), 0);
          }
        } else if (index < stateRef.current.currentIndex) {
          setCurrentIndex((c) => Math.max(0, c - 1));
        }
        return updated;
      });
    },
    [loadAndPlayIndex]
  );

  const clearQueue = useCallback(() => {
    playMechanicalSound('latch', stateRef.current.clicksEnabled);
    audioRef.current?.pause();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    stateRef.current.tracks.forEach((t) => {
      if (t.coverUrl) URL.revokeObjectURL(t.coverUrl);
    });
    setTracks([]);
    setCurrentIndex(-1);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  }, []);

  const toggleShuffle = useCallback(() => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setShuffle((prev) => {
      const next = !prev;
      if (next) {
        shuffleOrderRef.current = buildShuffledIndices(
          stateRef.current.tracks.length,
          stateRef.current.currentIndex
        );
      }
      return next;
    });
  }, []);

  const cycleRepeat = useCallback(() => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setMuted((m) => !m);
  }, []);

  const updateEqBand = useCallback((bandIndex: number, gainDb: number) => {
    const clamped = Math.max(-12, Math.min(12, gainDb));
    setEqGains((prev) => prev.map((v, i) => (i === bandIndex ? clamped : v)));
    setEqPreset('Custom');
    setEqEnabled(true);
  }, []);

  const applyEqPreset = useCallback((preset: Exclude<EQPresetName, 'Custom'>) => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setEqGains([...EQ_PRESETS[preset]]);
    setEqPreset(preset);
    setEqEnabled(true);
  }, []);

  const toggleEqEnabled = useCallback(() => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setEqEnabled((prev) => !prev);
  }, []);

  const toggleClicksEnabled = useCallback(() => {
    setClicksEnabled((prev) => {
      const next = !prev;
      if (next) playMechanicalSound('toggle', true);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    playMechanicalSound('toggle', stateRef.current.clicksEnabled);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    tracks,
    currentTrack,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    eqEnabled,
    eqGains,
    eqPreset,
    clicksEnabled,
    theme,
    audioError,
    analyserNode,
    loadLibrary,
    selectTrack,
    removeTrack,
    clearQueue,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    updateEqBand,
    applyEqPreset,
    toggleEqEnabled,
    toggleClicksEnabled,
    toggleTheme,
  };
}
