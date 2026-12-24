import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'de.glueckshof.levi',
  appName: 'Der kleine Glückshof',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#2f5c2a',
    allowMixedContent: false,
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: 'off',
      statsUrl: '',
      appReadyTimeout: 10000,
    },
  },
};

export default config;
