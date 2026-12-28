import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRESETS, findSound } from '@/src/sounds/registry';
import { useMixerStore } from '@/src/store/useMixerStore';
import { Screen, shared } from '@/src/ui/murmurfield/Screen';
import { hapticSelect } from '@/src/utils/haptics';

export default function PresetsScreen() {
  const loadPreset = useMixerStore(state => state.loadPreset);
  return <Screen eyebrow="Tap a place to start listening" title="Rain, fire, ocean, and quiet rooms">
    {PRESETS.map(preset => {
      const accent = findSound(preset.layers[0]?.soundId ?? '')?.color ?? '#E6A85C';
      return <Pressable key={preset.id} accessibilityRole="button" onPress={() => { hapticSelect(); void loadPreset(preset.id); router.navigate('/'); }} style={({ pressed }) => [shared.card, styles.card, pressed && styles.pressed]}>
        <View style={[styles.wash, { backgroundColor: accent }]} />
        <View style={styles.copy}>
          <Text style={shared.title}>{preset.name}</Text>
          <Text style={shared.body}>{preset.description}</Text>
          <Text style={styles.layers}>{preset.layers.map(layer => findSound(layer.soundId)?.label ?? layer.soundId).join('  ·  ')}</Text>
        </View>
        <Ionicons name="play" size={18} color="#E6A85C" />
      </Pressable>;
    })}
  </Screen>;
}
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', minHeight: 118, overflow: 'hidden', paddingLeft: 22 },
  pressed: { opacity: .74, transform: [{ scale: .99 }] },
  wash: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  copy: { flex: 1, paddingRight: 12 },
  layers: { color: '#8A989C', fontSize: 11, marginTop: 10 },
});
