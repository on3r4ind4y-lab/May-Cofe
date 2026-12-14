import {
  PlayfairDisplay_700Bold,
  PlayfairDisplay_700Bold_Italic,
} from '@expo-google-fonts/playfair-display';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import { AppTheme } from '@/constants/Theme';
import { OrderProvider } from '@/context/OrderContext';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

const WedOrderLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: AppTheme.primary,
    background: AppTheme.background,
    card: AppTheme.surface,
    text: AppTheme.text,
    border: AppTheme.border,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    PlayfairDisplay_700Bold,
    PlayfairDisplay_700Bold_Italic,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const basePath = window.location.pathname.startsWith('/May-Cofe') ? '/May-Cofe' : '';
      navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
    }
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <OrderProvider>
      <ThemeProvider value={WedOrderLightTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="product/[id]"
            options={{
              presentation: 'modal',
              title: 'Tùy biến món',
              headerTintColor: AppTheme.text,
              headerStyle: { backgroundColor: AppTheme.surface },
            }}
          />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Thông tin quán' }} />
        </Stack>
      </ThemeProvider>
    </OrderProvider>
  );
}
