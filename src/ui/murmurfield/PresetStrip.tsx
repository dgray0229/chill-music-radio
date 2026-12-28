import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PRESETS, findSound } from '@/src/sounds/registry';
import { hapticSelect } from '@/src/utils/haptics';

export function PresetStrip({ activeName, onSelect }: { activeName: string; onSelect: (presetId: string) => void }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>START WITH A PLACE</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {PRESETS.map(preset => {
          const accent = findSound(preset.layers[0]?.soundId ?? '')?.color ?? '#E6A85C';
          const active = preset.name === activeName;
          return (
            <Pressable
              key={preset.id}
              accessibilityRole="button"
              accessibilityLabel={`Play ${preset.name}`}
              onPress={() => { hapticSelect(); onSelect(preset.id); }}
              style={({ pressed }) => [styles.card, active && styles.cardActive, pressed && styles.pressed]}
            >
              <View style={[styles.wash, { backgroundColor: accent }]} />
              <Text style={styles.name}>{preset.name}</Text>
              <Text style={styles.meta} numberOfLines={2}>{preset.description}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 22 },
  label: { color: '#E6A85C', fontFamily: 'SpaceMono', fontSize: 9, letterSpacing: 1.6, marginBottom: 10 },
  row: { gap: 10, paddingRight: 8 },
  card: { width: 168, minHeight: 108, borderRadius: 18, padding: 14, backgroundColor: 'rgba(17,34,44,.88)', borderWidth: 1, borderColor: 'rgba(231,236,232,.08)', overflow: 'hidden' },
  cardActive: { borderColor: 'rgba(230,168,92,.55)' },
  pressed: { opacity: .78 },
  wash: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, opacity: .9 },
  name: { color: '#F1F1E9', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  meta: { color: '#9AA6A8', fontSize: 11, lineHeight: 16 },
});
