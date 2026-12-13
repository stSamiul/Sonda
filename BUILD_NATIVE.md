# Packaging Sonda for Android (.apk), Windows (.exe), and macOS (.dmg)

**Sonda** works immediately as an installable standalone Progressive Web App (PWA) on Android, Windows, and macOS using Sonda's own custom app icon (`public/icon.svg` and `public/pwa-512x512.png`).

When you export/download this project to your computer, you can also package it into native installers using the pre-configured **Capacitor** and **Electron** files included in this repository.

---

## 1. Build the Static Web Bundle First

```bash
npm install
npm run build
```

This creates the self-contained offline bundle in `dist/`.

---

## 2. Build an Android `.apk` (with Capacitor)

Prerequisites: [Android Studio](https://developer.android.com/studio) + JDK 17+.

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

Inside Android Studio:
1. Replace the Android launcher icons in `android/app/src/main/res/mipmap-*` with `public/pwa-512x512.png` (or use Android Studio's **Image Asset Studio** with `public/icon.svg`).
2. Choose **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** to output your installable `.apk` file.

---

## 3. Build a Windows (`.exe`) or macOS (`.dmg`) Desktop App (with Electron)

```bash
npm install -D electron electron-builder
```

Add `"main": "electron/main.cjs"` to `package.json`, then test locally:

```bash
npx electron .
```

To package an installer (`.exe` on Windows or `.dmg` on macOS):

```bash
npx electron-builder --config.appId=app.sonda.player --config.productName=Sonda
```
