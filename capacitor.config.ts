import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lynkco02.smartcontrol',
  appName: '领克02智控',
  webDir: 'dist',
  backgroundColor: '#070A10',
  android: {
    allowMixedContent: true,
    backgroundColor: '#070A10',
  },
};

export default config;
