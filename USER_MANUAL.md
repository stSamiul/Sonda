# Sonda — User Manual & Installation Guide

Welcome to **Sonda**, a free, open-source, minimalist digital Walkman MP3 player. Your music files stay 100% on your device—no accounts, no internet required after install, and no ads.

---

## 1. Compatible Devices & Quick Install Links

| Device / OS | Recommended Install Method | App Format | Ready-to-Use Link |
| :--- | :--- | :--- | :--- |
| **Android** (Phone / Tablet) | Chrome -> **Install Sonda** (or Menu -> Add to Home Screen) | Standalone App (or `.apk` via Capacitor) | Open Sonda URL in Chrome -> tap **Install Sonda** |
| **Windows PC** (10 / 11) | Chrome or Microsoft Edge -> **Install Sonda** | Standalone Desktop App (or `.exe` via Electron) | Open Sonda URL in Edge/Chrome -> click **Install Sonda** |
| **macOS** (Sonoma & newer) | Safari (**File -> Add to Dock**) or Chrome/Edge -> **Install Sonda** | Mac Dock App (or `.dmg` via Electron) | Open Sonda URL in Safari/Chrome -> Add to Dock / Install |
| **iPhone / iPad** | Safari -> **Share -> Add to Home Screen** | Home Screen App | Open Sonda URL in Safari -> **Add to Home Screen** |
| **Linux** | Chrome / Chromium / Brave -> **Install Sonda** | Desktop Launcher App | Open Sonda URL in Chrome -> click **Install Sonda** |

> **Looking for `.apk`, `.exe`, or `.dmg` installers?**  
> If you are publishing Sonda on GitHub, attach your compiled `.apk`, `.exe`, and `.dmg` packages from [`BUILD_NATIVE.md`](./BUILD_NATIVE.md) to your **GitHub Releases** page and link them in the table above.

---

## 2. Step-by-Step Installation by Device

### Android
1. Open **Sonda** in **Google Chrome** on your Android device.
2. Tap **Install Sonda** in the top bar (or open Chrome's `⋮` menu and tap **Add to Home screen** -> **Install**).
3. Sonda installs onto your Home Screen and App Drawer with its own custom Sonda icon and opens without any browser bar.

### Windows PC
1. Open **Sonda** in **Google Chrome** or **Microsoft Edge**.
2. Click **Install Sonda** in the top-right bar (or click the install icon in the address bar).
3. Pin Sonda to your Windows Taskbar or Start Menu for instant one-click launching.

### macOS
- **Using Safari (macOS Sonoma+):** Open Sonda in Safari, then choose **File -> Add to Dock...** from the top macOS menu bar.
- **Using Chrome or Edge:** Click **Install Sonda** in the top bar to install Sonda into `~/Applications/Chrome Apps`.

### iPhone / iPad
1. Open **Sonda** in **Safari**.
2. Tap the **Share** button, scroll down, and tap **Add to Home Screen**.
3. Launch Sonda from your Home Screen with its custom icon.

---

## 3. How to Use Sonda

### Loading Your MP3 Files
- **Scan Music Folder:** Click **Scan Folder** (or **Scan** on mobile) and choose your device's Music directory. Sonda recursively indexes `.mp3` and supported audio files inside subfolders.
- **Select Individual Files:** Click **Add Files** (or **Select MP3 Files**) to pick one or multiple songs.
- **Drag & Drop:** Drag individual MP3s or entire folders from Windows Explorer or macOS Finder directly onto the Sonda window.
- **Demo Tape Check:** Click **Or load built-in demo tape to test audio** in an empty queue to hear sound and watch the spectrum visualizer immediately.

### Playback & Cassette Controls
- **Play / Pause:** Tap the orange center transport button (or press **Space** on a keyboard).
- **Skip & Seek:** Use Previous/Next buttons or drag the scrub bar to jump anywhere in a track. Hardware media keys and Android lock-screen controls work automatically.
- **Shuffle & Repeat:** Toggle **Shuffle** for randomized playback without repeats, and cycle **Repeat** between `Off`, `All`, and `One`.
- **Mechanical Clicks:** Toggle **Clicks: On / Off** in the top bar to enable or mute the retro Walkman switch sounds.

### 5-Band Graphic Equalizer
1. Switch the right-hand (or lower) panel tab from **Queue** to **5-Band EQ**.
2. Choose a curated preset (**Flat**, **Bass Boost**, **Vocal**, **Electronic**, **Rock**) or drag the five vertical frequency faders (`60 Hz`, `230 Hz`, `910 Hz`, `3.6 kHz`, `14 kHz`) from `-12 dB` to `+12 dB`.
3. Use **EQ Active / Bypassed** to compare the equalized sound against the raw track, or click **Reset** to return to flat. Your EQ curve is saved automatically on your device.
