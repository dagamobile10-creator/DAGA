import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dagamobile10.daga',
  appName: 'ضجّة',
  webDir: 'www',
  server: {
    url: 'https://dagamobile10-creator.github.io/DAGA/entry/',
    cleartext: false,
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
