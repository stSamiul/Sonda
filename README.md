# Sonda

**A free, open-source, minimalist digital Walkman MP3 player.**

> **Motto:** People should use a music player as a free tool—with zero subscriptions, zero tracking, and complete ownership of their local audio library.

Sonda runs 100% locally in your browser or as an installable standalone app on **Windows**, **macOS**, and **Android**. It scans local music folders or accepts dragged-and-dropped MP3s and folders, animates precision dual tape reels alongside a live 44-bar frequency spectrum visualizer, synthesizes mechanical switch clicks, and shapes sound with a real-time 5-band graphic equalizer.

---

## Features

- **Folder Scanning & Drag-and-Drop**: Recursively scans nested music directories (`showDirectoryPicker` with automatic `webkitdirectory` fallback) or accepts dropped folders and `.mp3` / audio files anywhere on the window.
- **Modern Minimalist Tape Visualizer**: Dual geometric cassette reels with area-conserving tape transfer physics paired with a live high-DPI Web Audio FFT spectrum analyzer.
- **Tactile Mechanical Feedback**: Web Audio synthesized micro-switch clicks and cassette latch acoustics (toggleable on/off).
- **Real-Time 5-Band Graphic Equalizer**: Five Web Audio `BiquadFilterNode` bands (`60 Hz`, `230 Hz`, `910 Hz`, `3.6 kHz`, `14 kHz`) with `-12 dB` to `+12 dB` range, live response curve preview, presets (`Flat`, `Bass Boost`, `Vocal`, `Electronic`, `Rock`), and instant bypass/reset.
- **Full Transport & Queue Controls**: Play/Pause, Next, Previous, scrubbable progress bar, master volume/mute, Shuffle, Repeat (`Off` / `All` / `One`), queue search/filtering, keyboard shortcuts (`Space`), and Media Session lock-screen/media-key controls.
- **Offline-First & Installable (PWA)**: Works offline with Sonda's own custom app icon (`public/icon.svg` and `public/pwa-512x512.png`). Ready-to-wrap **Capacitor** (`.apk`) and **Electron** (`.exe` / `.dmg`) starter configs are included in [`BUILD_NATIVE.md`](./BUILD_NATIVE.md).

---

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Documentation

- [`USER_MANUAL.md`](./USER_MANUAL.md) — User Manual & Step-by-Step Device Installation Guide
- [`REPORT.md`](./REPORT.md) — Project Whitepaper & Technical Architecture Report
- [`BUILD_NATIVE.md`](./BUILD_NATIVE.md) — Guide to packaging Sonda as an Android `.apk`, Windows `.exe`, or macOS `.dmg`

---

## License & Ownership

Sonda is released as free open-source software under the [MIT License](./LICENSE).  
Copyright © 2026 **sam.peal71@gmail.com**. All original project ownership and license attribution belong to the author while granting everyone the freedom to use Sonda as a free music tool.
