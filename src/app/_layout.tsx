
import { useEffect } from 'react';
import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AdMobInitializer from '../components/AdMobInitializer';
import { scheduleDailyNotifications } from '@/utils/notifications';

export default function RootLayout() {
  useEffect(() => {
    scheduleDailyNotifications();
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#0B1020',
          },
          animation: 'fade',
        }}
      />

      <AdMobInitializer />
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}
