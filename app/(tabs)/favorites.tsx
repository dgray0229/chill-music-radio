import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SoundMix } from '@/src/sounds/types';
import { useMixerStore } from '@/src/store/useMixerStore';
import { Screen, shared } from '@/src/ui/murmurfield/Screen';
import { hapticSelect, hapticTap } from '@/src/utils/haptics';

export default function SavedScreen() {
  const { savedMixes, loadMix, deleteMix, renameMix } = useMixerStore();
  const [editing, setEditing] = useState<SoundMix | null>(null);
  const [deleting, setDeleting] = useState<SoundMix | null>(null);
  const [draft, setDraft] = useState('');
  const canRename = draft.trim().length > 0;
  const submitRename = () => {
    if (!editing || !canRename) return;
    renameMix(editing.id, draft);
    setEditing(null);
  };
  const confirmDelete = () => {
    if (!deleting) return;
    hapticTap();
    deleteMix(deleting.id);
    setDeleting(null);
  };

  return <Screen eyebrow="Stored on this device" title="Saved mixes">
    {!savedMixes.length ? <View style={styles.empty}><Ionicons name="bookmark-outline" size={30} color="#71846B" /><Text style={styles.emptyTitle}>No saved mixes yet</Text><Text style={shared.body}>Play a preset or build a mix, then save it from the Mix tab. It stays private and available offline.</Text></View> : savedMixes.map(mix => <View key={mix.id} style={[shared.card, styles.card]}>
      <Pressable style={styles.load} onPress={() => { hapticSelect(); void loadMix(mix); router.navigate('/'); }}>
        <Text style={shared.title}>{mix.name}</Text>
        <Text style={shared.body}>{mix.layers.length} layers · updated {new Date(mix.updatedAt).toLocaleDateString()}</Text>
      </Pressable>
      <Pressable accessibilityLabel={`Rename ${mix.name}`} hitSlop={10} onPress={() => { setEditing(mix); setDraft(mix.name); }} style={styles.icon}><Ionicons name="pencil-outline" size={19} color="#9EAAA9" /></Pressable>
      <Pressable accessibilityLabel={`Delete ${mix.name}`} hitSlop={10} onPress={() => setDeleting(mix)} style={styles.icon}><Ionicons name="trash-outline" size={19} color="#C98272" /></Pressable>
    </View>)}
    <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>Rename field</Text>
          <TextInput value={draft} onChangeText={setDraft} autoFocus selectTextOnFocus returnKeyType="done" onSubmitEditing={submitRename} style={styles.input} accessibilityLabel="Field name" />
          <View style={styles.actions}>
            <Pressable onPress={() => setEditing(null)} style={styles.secondary}><Text style={styles.secondaryText}>Cancel</Text></Pressable>
            <Pressable disabled={!canRename} onPress={submitRename} style={[styles.primary, !canRename && styles.disabled]}><Text style={styles.primaryText}>Rename</Text></Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    <Modal visible={!!deleting} transparent animationType="fade" onRequestClose={() => setDeleting(null)}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>Delete this field?</Text>
          <Text style={shared.body}>“{deleting?.name}” will be removed from this device.</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => setDeleting(null)} style={styles.secondary}><Text style={styles.secondaryText}>Cancel</Text></Pressable>
            <Pressable onPress={confirmDelete} style={styles.danger}><Text style={styles.dangerText}>Delete</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </Screen>;
}
const styles = StyleSheet.create({ empty: { alignItems: 'center', padding: 38, backgroundColor: '#11222C', borderRadius: 22 }, emptyTitle: { color: '#EEF0EA', fontSize: 18, fontWeight: '600', marginTop: 13 }, card: { flexDirection: 'row', alignItems: 'center' }, load: { flex: 1, minHeight: 52, justifyContent: 'center' }, icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.65)', justifyContent: 'center', padding: 24 }, dialog: { backgroundColor: '#10212B', borderRadius: 24, padding: 22 }, dialogTitle: { color: '#F1F1E9', fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' }), fontSize: 24, marginBottom: 12 }, input: { backgroundColor: '#08141C', color: '#EEF0E9', height: 50, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, borderWidth: 1, borderColor: 'rgba(230,168,92,.35)' }, actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 16 }, secondary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }, secondaryText: { color: '#AAB4B4' }, primary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: '#E6A85C', borderRadius: 13 }, primaryText: { color: '#152027', fontWeight: '700' }, disabled: { opacity: .45 }, danger: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: '#C66F5C', borderRadius: 13 }, dangerText: { color: '#F5EFE9', fontWeight: '700' } });
