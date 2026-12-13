// Ready-to-use Capacitor configuration for wrapping Sonda into a native Android .apk or iOS app.
// See BUILD_NATIVE.md for step-by-step packaging instructions.

const config = {
  appId: 'app.sonda.player',
  appName: 'Sonda',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    backgroundColor: '#111214',
  },
};

export default config;
