import { useEffect } from 'react';
import { AccessibilityInfo, ImageBackground, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

export function Atmosphere({ children }: { children: React.ReactNode }) {
  const drift = useSharedValue(0);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!reduced) drift.value = withRepeat(withTiming(1, { duration: 16000, easing: Easing.inOut(Easing.sin) }), -1, true);
    });
  }, [drift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: drift.value * -8 }, { scale: 1.025 + drift.value * .008 }] }));
  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <ImageBackground source={require('../../../assets/images/murmurfield/hero.png')} resizeMode="cover" style={StyleSheet.absoluteFill} />
      </Animated.View>
      <LinearGradient colors={['rgba(4,10,16,.18)', 'rgba(7,16,25,.72)', '#071019']} locations={[0, .42, .76]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#071019', overflow: 'hidden' } });

