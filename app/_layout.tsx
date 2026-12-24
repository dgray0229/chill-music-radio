import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useMixerStore } from '@/src/store/useMixerStore';

export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { initialRouteName: '(tabs)' };
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrate = useMixerStore(state => state.hydrate);
  const [loaded, error] = useFonts({ SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'), ...Ionicons.font });

  useEffect(() => { if (error) throw error; }, [error]);
  useEffect(() => { if (loaded) { hydrate(); SplashScreen.hideAsync(); } }, [loaded, hydrate]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.title = 'Murmurfield — Offline ambient soundscapes';
    const theme = document.querySelector('meta[name="theme-color"]') ?? document.head.appendChild(document.createElement('meta'));
    theme.setAttribute('name', 'theme-color'); theme.setAttribute('content', '#071019');
    const manifest = document.querySelector('link[rel="manifest"]') ?? document.head.appendChild(document.createElement('link'));
    manifest.setAttribute('rel', 'manifest'); manifest.setAttribute('href', '/manifest.json');
  }, []);

  if (!loaded) return null;
  return <>
    <StatusBar style="light" />
    <Stack screenOptions={{ contentStyle: { backgroundColor: '#071019' } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  </>;
}
