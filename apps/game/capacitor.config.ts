import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The native shells. The web build in `dist` is the whole game (ADR-0001); iOS and
 * Android wrap it. `appId` is the store identity on both stores and cannot be changed
 * after the first release.
 */
const config: CapacitorConfig = {
  appId: 'games.ology.app',
  appName: 'Ology',
  webDir: 'dist',
  backgroundColor: '#fdf4df',
  ios: { contentInset: 'never' },
  plugins: {
    SplashScreen: { launchAutoHide: true, launchShowDuration: 600, backgroundColor: '#fdf4df' },
  },
};

export default config;
