import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AdMobInitializer from '@/components/AdMobInitializer';

export default function RootLayout() {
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