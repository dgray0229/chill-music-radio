import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRESETS } from '@/src/sounds/registry';
import { useMixerStore } from '@/src/store/useMixerStore';
import { Screen, shared } from '@/src/ui/murmurfield/Screen';
import { hapticSelect } from '@/src/utils/haptics';

export default function PresetsScreen() {
  const loadPreset = useMixerStore(state => state.loadPreset);
  return <Screen eyebrow="Seven places to begin" title="Curated fields">
    {PRESETS.map((preset, index) => <Pressable key={preset.id} accessibilityRole="button" onPress={() => { hapticSelect(); void loadPreset(preset.id); router.navigate('/'); }} style={({ pressed }) => [shared.card, styles.card, pressed && styles.pressed]}>
      <View style={styles.number}><Text style={styles.numberText}>0{index + 1}</Text></View><View style={styles.copy}><Text style={shared.title}>{preset.name}</Text><Text style={shared.body}>{preset.description}</Text><Text style={styles.layers}>{preset.layers.map(layer => layer.soundId.replaceAll('-', ' ')).join('  ·  ')}</Text></View><Ionicons name="arrow-forward" size={20} color="#E6A85C" />
    </Pressable>)}
  </Screen>;
}
const styles = StyleSheet.create({ card: { flexDirection: 'row', alignItems: 'center', minHeight: 112 }, pressed: { opacity: .74, transform: [{ scale: .99 }] }, number: { width: 42, height: 42, borderRadius: 42, borderWidth: 1, borderColor: 'rgba(230,168,92,.28)', alignItems: 'center', justifyContent: 'center', marginRight: 14 }, numberText: { color: '#D5A866', fontFamily: 'SpaceMono', fontSize: 10 }, copy: { flex: 1, paddingRight: 12 }, layers: { color: '#718187', textTransform: 'uppercase', fontSize: 9, letterSpacing: .7, marginTop: 10 } });
