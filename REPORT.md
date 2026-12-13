# Sonda: Technical Report & Architecture Whitepaper

**Author & Copyright Holder:** sam.peal71@gmail.com  
**Project Name:** Sonda  
**License:** MIT Open-Source License (Copyright © 2026 sam.peal71@gmail.com)  
**Core Motto:** *A music player should always be a free, respectful tool for people—not a subscription service or data-collection funnel.*

---

## 1. Abstract

Modern audio consumption is increasingly dominated by cloud-locked streaming platforms that require recurring subscriptions, constant internet connectivity, and user tracking—even when listeners simply want to play MP3 files they already own on their devices. **Sonda** is an open-source, offline-first digital Walkman MP3 player designed to return personal audio playback to a fast, tactile, and completely free tool.

Built with standard web technologies (TypeScript, React, Tailwind CSS, and the Web Audio API), Sonda delivers a modern minimalist hardware-inspired deck featuring live frequency spectrum visualization, physics-driven cassette tape reel mechanics, synthesized tactile switch acoustics, recursive local folder scanning, and a real-time 5-band graphic equalizer. It installs cleanly as a standalone Progressive Web App (PWA) across Windows, macOS, and Android, and ships with static packaging configurations for native Android (`.apk`) and desktop (`.exe` / `.dmg`) distribution.

---

## 2. Philosophy & Motivation

Sonda was built around three non-negotiable principles:

1. **Free Tool for Everyone**: Anyone can use Sonda without accounts, paywalls, ads, or feature gating.
2. **Zero Telemetry & Complete Privacy**: Audio files never leave the user's device. Track indexing, ID3 tag parsing, equalizer settings, and playback happen entirely in local memory.
3. **Author-Owned Open Source**: The source code is published openly on GitHub under the author's MIT License (`LICENSE`) so the community can inspect, learn from, and build upon Sonda while preserving attribution to its creator.

---

## 3. System Architecture

Sonda uses a pure client-side architecture with zero backend runtime dependencies. This enables instant offline startup, eliminates server hosting costs, and allows the compiled `dist/` bundle to run identically inside browsers, PWAs, Capacitor Android shells, and Electron desktop windows.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SONDA SHELL & CROSS-PLATFORM LAYER                   │
│   Browser Tab  |  Standalone PWA  |  Capacitor (.apk)  |  Electron      │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
         ┌──────────────────────┴──────────────────────┐
         ▼                                             ▼
┌─────────────────────────────────────┐ ┌─────────────────────────────────┐
│         DIGITAL CASSETTE DECK       │ │       LIBRARY & EQ STUDIO       │
│  • Dual Physics-Driven Tape Reels   │ │  • Recursive Folder Scanner     │
│  • 44-Bar Live FFT Spectrum Canvas  │ │  • Drag-and-Drop Tree Traversal │
│  • Area-Conserving Tape Transfer    │ │  • Binary ID3v2 Metadata Reader │
│  • Tactile Transport & Scrub Bar    │ │  • 5-Band Graphic EQ + Presets  │
└──────────────────┬──────────────────┘ └────────────────┬────────────────┘
                   │                                     │
                   └──────────────────┬──────────────────┘
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       WEB AUDIO & STORAGE ENGINE                        │
│  AudioElement -> MediaElementSource -> 5x BiquadFilters -> Gain ->      │
│  AnalyserNode (FFT) -> Destination | IndexedDB + localStorage Prefs     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Key Engineering Subsystems

### 4.1 Real-Time Web Audio Processing & 5-Band Equalizer
Playback is routed from an `HTMLAudioElement` into a browser `AudioContext` graph:
1. `MediaElementAudioSourceNode` captures the decoded audio stream.
2. Five cascaded `BiquadFilterNode` stages shape the frequency spectrum:
   - **60 Hz** (`lowshelf`, Q `0.7`) — Sub-bass warmth and punch
   - **230 Hz** (`peaking`, Q `1.0`) — Low-mid body
   - **910 Hz** (`peaking`, Q `1.0`) — Vocal presence and midrange clarity
   - **3.6 kHz** (`peaking`, Q `1.0`) — Articulation and instrument attack
   - **14 kHz** (`highshelf`, Q `0.7`) — Air and upper treble detail
3. A master `GainNode` controls volume and mute smoothly via `setTargetAtTime` exponential ramps, eliminating zipper noise or clicks when adjusting levels.
4. An `AnalyserNode` (`fftSize = 128`, `smoothingTimeConstant = 0.8`) feeds live frequency bins to the minimalist spectrum visualizer without introducing audible latency.

### 4.2 Minimalist Cassette Reel Physics & Spectrum Canvas
Instead of pre-rendered video loops or static GIFs, Sonda computes mechanical tape movement mathematically on every animation frame:
- **Area-Conserving Spool Radii**: Given normalized playback progress $p \in [0, 1]$, hub radius $r_{\text{hub}}$, and full pack radius $r_{\text{max}}$, the supply and take-up tape radii satisfy constant cross-sectional tape area:
  $$r_{\text{left}}(p) = \sqrt{r_{\text{hub}}^2 + (1 - p)(r_{\text{max}}^2 - r_{\text{hub}}^2)}$$
  $$r_{\text{right}}(p) = \sqrt{r_{\text{hub}}^2 + p(r_{\text{max}}^2 - r_{\text{hub}}^2)}$$
- **Differential Angular Velocity**: The smaller spool rotates proportionally faster than the larger spool to mirror constant linear tape velocity across the playback head.
- **High-DPI Spectrum Canvas**: A `devicePixelRatio`-scaled HTML5 canvas renders 44 rounded frequency bars with peak-hold markers that fall smoothly under simulated gravity, automatically adapting to `prefers-reduced-motion`.

### 4.3 Synthesized Mechanical Switch Acoustics
To recreate the tactile satisfaction of physical Walkman transport keys without bundling external audio samples, Sonda synthesizes mechanical clicks procedurally using the Web Audio API:
- **Transport Press**: Exponentially decaying filtered white-noise transient centered around `2.1 kHz` layered with a `195 Hz -> 68 Hz` sine body thump.
- **Toggle / Skip**: Crisp higher-frequency micro-switch impulses (`2.7 kHz` / `3.2 kHz`).
- **Cassette Latch**: Two-stage low-frequency mechanical thud (`160 Hz -> 52 Hz`) followed by a `55 ms` delayed latch click when loading tracks.

### 4.4 Local File Scanning & Binary ID3v2 Parsing
Sonda supports three zero-upload ingestion paths:
1. **File System Access API (`showDirectoryPicker`)**: Grants persistent folder access on desktop Chromium browsers, storing the `FileSystemDirectoryHandle` in IndexedDB for one-tap rescanning across sessions.
2. **Directory Input Fallback (`webkitdirectory`)**: Automatically engages on mobile browsers (Android), Safari, Firefox, or embedded iframe contexts so folder selection works universally.
3. **Recursive Drag-and-Drop (`webkitGetAsEntry`)**: Walks dropped directories recursively to discover `.mp3` and supported local audio files.

A custom browser-side binary ID3v2.3 / ID3v2.4 parser reads only the leading header slice (`<= 512 KB`) of each file to extract `TIT2` (title), `TPE1` (artist), `TALB` (album), and `APIC` (embedded cover art) with UTF-8/UTF-16/ISO-8859-1 decoding and clean filename fallback—keeping large folder scans fast and memory-light.

---

## 5. Cross-Platform Strategy & Native Packaging

| Target Platform | Primary Method | Native Binary Option |
| :--- | :--- | :--- |
| **Android** | Standalone PWA (Install via Chrome) | Capacitor Android `.apk` (`capacitor.config.ts`) |
| **Windows PC** | Standalone PWA (Chrome / Edge) | Electron `.exe` (`electron/main.cjs`) |
| **macOS** | Standalone PWA (Chrome / Edge / Safari) | Electron `.dmg` (`electron/main.cjs`) |

All browser media keys and mobile lock-screen controls are integrated via the **Media Session API** (`navigator.mediaSession`).

---

## 6. Security, Privacy & Limitations

- **Zero Network Calls for Audio**: Local audio blobs (`URL.createObjectURL`) stay strictly in browser memory and are revoked immediately on track switch or queue clear.
- **Browser Sandbox Boundary**: Web apps cannot silently crawl a device filesystem without user consent; users grant access explicitly via folder selection or drag-and-drop.
- **Future Upgrade Path**: Sonda's modular separation between audio engine hooks, ID3 utilities, persistence, and UI components makes future additions—such as custom Side A/B playlists, M3U export, or native Android SAF plugins—straightforward.

---

## 7. Open-Source License & Attribution

This project and report are published as free open-source material owned by **sam.peal71@gmail.com** under the **MIT License** (`LICENSE`). Users are free to use, study, share, and run **Sonda** as a free music player tool across personal devices, provided the author's copyright and license notice remain intact.
