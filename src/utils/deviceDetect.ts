export type DevicePlatform = 'android' | 'windows' | 'macos' | 'ios' | 'linux';

export interface PlatformGuide {
  id: DevicePlatform;
  label: string;
  installType: string;
  packageFormat: string;
  summary: string;
  steps: string[];
  nativeNote: string;
}

export function detectDevicePlatform(): DevicePlatform {
  if (typeof window === 'undefined') return 'windows';

  const ua = window.navigator.userAgent.toLowerCase();
  const platform = (window.navigator.platform || '').toLowerCase();

  if (/android/.test(ua)) return 'android';
  if (
    /iphone|ipad|ipod/.test(ua) ||
    (platform === 'macintel' && window.navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (/mac|darwin/.test(platform) || /macintosh|mac os x/.test(ua)) return 'macos';
  if (/win/.test(platform) || /windows/.test(ua)) return 'windows';
  return 'linux';
}

export const PLATFORM_GUIDES: Record<DevicePlatform, PlatformGuide> = {
  android: {
    id: 'android',
    label: 'Android',
    installType: 'Standalone App (PWA) & Capacitor APK',
    packageFormat: 'WebAPK / .apk',
    summary:
      'Install Sonda directly from Chrome on Android with Sonda’s custom icon on your home screen, offline MP3 playback, and lock-screen controls.',
    steps: [
      'Open Sonda in Chrome on your Android phone or tablet (use the Direct App Link below if you are currently inside a preview frame).',
      'Tap "Install Sonda" in the top bar—or tap Chrome’s menu (⋮) and choose "Add to Home screen" -> "Install".',
      'Launch Sonda from your app drawer with its own icon, tap "Scan" or "Files", and select your MP3 music folder.',
    ],
    nativeNote:
      'Want a standalone .apk file? Export the open-source code and follow BUILD_NATIVE.md with Capacitor + Android Studio.',
  },
  windows: {
    id: 'windows',
    label: 'Windows PC',
    installType: 'Desktop App (PWA) & Electron .exe',
    packageFormat: 'Standalone Desktop App / .exe',
    summary:
      'Install Sonda onto your Windows Start Menu and Taskbar using Microsoft Edge or Google Chrome for instant offline playback and keyboard media keys.',
    steps: [
      'Open Sonda in Chrome or Microsoft Edge (use the Direct App Link below if viewing inside a preview window).',
      'Click "Install Sonda" in the top bar—or click the install icon on the right side of the browser address bar.',
      'Pin Sonda to your Windows Taskbar, then drag and drop MP3 files or click "Scan Folder" to load your music library.',
    ],
    nativeNote:
      'Want a standalone .exe installer? Export the repository and run the Electron build steps in BUILD_NATIVE.md.',
  },
  macos: {
    id: 'macos',
    label: 'macOS',
    installType: 'Mac Dock App (PWA) & Electron .dmg',
    packageFormat: 'Mac Dock App / .dmg',
    summary:
      'Add Sonda directly to your Mac Dock and Applications folder via Safari, Chrome, or Edge—with zero browser clutter and hardware media key support.',
    steps: [
      'Open Sonda in Safari (macOS Sonoma or newer), Chrome, or Microsoft Edge.',
      'In Chrome/Edge, click "Install Sonda" in the top bar. In Safari, click File -> "Add to Dock..." in the top menu bar.',
      'Launch Sonda from your Dock with its custom icon and drag your Music folder onto the player.',
    ],
    nativeNote:
      'Want a standalone .dmg package? Export the repository and follow the Electron macOS steps in BUILD_NATIVE.md.',
  },
  ios: {
    id: 'ios',
    label: 'iPhone / iPad',
    installType: 'Home Screen App (PWA)',
    packageFormat: 'Standalone Web App',
    summary:
      'Add Sonda to your iPhone or iPad Home Screen via Safari for full-screen standalone playback of local MP3 files stored in the Files app.',
    steps: [
      'Open the Direct App Link in Safari on your iPhone or iPad.',
      'Tap the Share button at the bottom (or top) of Safari, then scroll down and tap "Add to Home Screen".',
      'Open Sonda from your Home Screen and tap "Select MP3 Files" to pick audio from iCloud Drive or On My iPhone.',
    ],
    nativeNote:
      'Tip: On iOS/iPadOS, select multiple MP3 files via the Apple Files picker using "Select MP3 Files".',
  },
  linux: {
    id: 'linux',
    label: 'Linux',
    installType: 'Desktop App (PWA) & Electron AppImage',
    packageFormat: 'Standalone Desktop App / AppImage',
    summary:
      'Install Sonda as a clean standalone desktop player via Chrome, Chromium, or Brave with full folder scanning and keyboard shortcuts.',
    steps: [
      'Open Sonda in Chrome, Chromium, or Brave using the Direct App Link below.',
      'Click "Install Sonda" in the top bar to add Sonda to your system application launcher.',
      'Launch Sonda and click "Scan Folder" or drop local MP3 directories onto the window.',
    ],
    nativeNote:
      'You can also bundle an AppImage or .deb package using the included electron/main.cjs configuration.',
  },
};
