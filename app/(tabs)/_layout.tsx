import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ColorValue } from 'react-native';
import { palette } from '@/src/theme/palette';

const icon = (name: React.ComponentProps<typeof Ionicons>['name']) => ({ color }: { color: ColorValue }) => (
  <Ionicons name={name} size={22} color={typeof color === 'number' || color == null ? undefined : color} />
);

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const timers = [
      setTimeout(() => router.navigate('/stations'), 5500),
      setTimeout(() => router.navigate('/favorites'), 8500),
      setTimeout(() => router.navigate('/more'), 11500),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: palette.ink }, headerTintColor: palette.mist,
      headerTitleStyle: { fontFamily: 'serif', fontSize: 22, fontWeight: '500' },
      tabBarActiveTintColor: palette.amber, tabBarInactiveTintColor: '#829098',
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600', letterSpacing: .4 },
      tabBarStyle: { backgroundColor: '#08121A', borderTopColor: 'rgba(231,236,232,.08)', height: 62 + insets.bottom, paddingTop: 7, paddingBottom: 7 + insets.bottom },
      sceneStyle: { backgroundColor: palette.ink },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Mix', headerShown: false, tabBarIcon: icon('options-outline') }} />
      <Tabs.Screen name="stations" options={{ title: 'Presets', headerTitle: 'Presets', tabBarIcon: icon('moon-outline') }} />
      <Tabs.Screen name="favorites" options={{ title: 'Saved', headerTitle: 'Saved fields', tabBarIcon: icon('bookmark-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'Settings', headerTitle: 'Settings', tabBarIcon: icon('settings-outline') }} />
      <Tabs.Screen name="about" options={{ href: null, title: 'About Murmurfield' }} />
      <Tabs.Screen name="privacy" options={{ href: null, title: 'Privacy Policy' }} />
      <Tabs.Screen name="terms" options={{ href: null, title: 'Terms of Use' }} />
      <Tabs.Screen name="contact" options={{ href: null, title: 'Contact' }} />
      <Tabs.Screen name="schedule" options={{ href: null }} />
      <Tabs.Screen name="radio-play" options={{ href: null }} />
    </Tabs>
  );
}
