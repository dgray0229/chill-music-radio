import { Host, Slider, Switch } from '@expo/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MixLayer } from '@/src/sounds/types';
import { findSound } from '@/src/sounds/registry';
import { useMixerStore } from '@/src/store/useMixerStore';
import { hapticSelect, hapticTap } from '@/src/utils/haptics';

export function LayerCard({ layer, onReplace }: { layer: MixLayer; onReplace?: () => void }) {
  const sound = findSound(layer.soundId);
  const setEnabled = useMixerStore(state => state.setLayerEnabled);
  const setVolume = useMixerStore(state => state.setLayerVolume);
  const remove = useMixerStore(state => state.removeLayer);
  if (!sound) return null;
  return <View style={[styles.card, !layer.enabled && styles.disabled]}>
    <View style={styles.top}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Swap ${sound.label}`}
        onPress={() => { hapticTap(); onReplace?.(); }}
        disabled={!onReplace}
        style={({ pressed }) => [styles.identity, pressed && onReplace && styles.identityPressed]}
      >
        <View style={[styles.dot, { backgroundColor: sound.color }]} />
        <View style={styles.titleWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{sound.label}</Text>
            {onReplace ? <Ionicons name="swap-horizontal-outline" size={14} color="#76858C" /> : null}
          </View>
          <Text style={styles.category}>{sound.category}</Text>
        </View>
      </Pressable>
      <Host matchContents colorScheme="dark" seedColor="#E6A85C" style={[styles.switch, Platform.OS === 'web' && styles.webAccent]}><Switch value={layer.enabled} onValueChange={value => { hapticSelect(); void setEnabled(layer.soundId, value); }} testID={`toggle-${layer.soundId}`} /></Host>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${sound.label}`} hitSlop={12} onPress={() => { hapticTap(); void remove(layer.soundId); }} style={styles.remove}><Ionicons name="close" color="#87949A" size={18} /></Pressable>
    </View>
    <View style={styles.sliderRow}>
      <Ionicons name="volume-low-outline" size={18} color="#89979D" />
      <Host colorScheme="dark" seedColor="#E6A85C" style={[styles.slider, Platform.OS === 'web' && styles.webAccent]}><Slider value={layer.volume} min={0} max={1} step={.01} disabled={!layer.enabled} onValueChange={value => setVolume(layer.soundId, value)} testID={`volume-${layer.soundId}`} /></Host>
      <Text style={styles.percent}>{Math.round(layer.volume * 100)}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'rgba(17,34,44,.9)', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: 'rgba(231,236,232,.09)', marginBottom: 12 }, disabled: { opacity: .62 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  identityPressed: { opacity: .72 },
  dot: { width: 9, height: 9, borderRadius: 9, marginRight: 12 },
  titleWrap: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: '#EEF1EE', fontSize: 16, fontWeight: '600' },
  category: { color: '#819098', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 },
  switch: { width: 52, height: 34, justifyContent: 'center' }, webAccent: { accentColor: '#E6A85C' } as never, remove: { width: 36, height: 44, alignItems: 'flex-end', justifyContent: 'center' }, sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 }, slider: { flex: 1, height: 36 }, percent: { color: '#A5B0B3', fontFamily: 'SpaceMono', fontSize: 11, width: 28, textAlign: 'right' },
});
