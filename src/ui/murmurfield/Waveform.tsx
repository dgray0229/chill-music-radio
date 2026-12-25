import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import type { MixLayer } from '@/src/sounds/types';
import { findSound } from '@/src/sounds/registry';

export function Waveform({ layers, playing }: { layers: MixLayer[]; playing: boolean }) {
  const phase = useSharedValue(0);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      phase.value = !reduced && playing ? withRepeat(withTiming(1, { duration: 4200, easing: Easing.linear }), -1) : withTiming(0, { duration: 500 });
    });
  }, [phase, playing]);
  return <View accessible accessibilityLabel={`${layers.filter(l => l.enabled).length} sound layers blended`} style={styles.root}>
    {layers.filter(layer => layer.enabled).slice(0, 4).map((layer, index) => <Wave key={layer.soundId} index={index} phase={phase} color={findSound(layer.soundId)?.color ?? '#71846B'} volume={layer.volume} />)}
  </View>;
}

function Wave({ index, phase, color, volume }: { index: number; phase: SharedValue<number>; color: string; volume: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: Math.sin((phase.value + index * .22) * Math.PI * 2) * 9 }, { scaleY: .8 + volume * .35 }] }));
  return <Animated.View style={[styles.wave, { borderColor: color, top: 15 + index * 14, opacity: .42 + volume * .4 }, style]} />;
}

const styles = StyleSheet.create({ root: { width: '100%', height: 82, overflow: 'hidden', marginHorizontal: 4 }, wave: { position: 'absolute', left: -15, right: -15, height: 35, borderTopWidth: 2, borderRadius: 100, transform: [{ rotate: '-2deg' }] } });
