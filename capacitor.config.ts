import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nexoracity.game',
  appName: 'Nexora City',
  webDir: 'dist',
  // Package the Vite build inside the native app. Do not point the APK at
  // the live website: the bundled app should start locally and remain usable
  // when the network is temporarily unavailable.
  android: {
    allowMixedContent: false,
  },
};

export default config;
