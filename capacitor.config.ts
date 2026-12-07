import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mafiafathers.game',
  appName: 'Mafia Fathers',
  webDir: 'www',
  server: {
    // Test APK loads the latest deployed game so it can be tested without bundling Supabase credentials.
    url: 'https://mafia-fathers.pages.dev',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
