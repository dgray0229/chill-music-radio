import { Host, Switch } from '@expo/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMixerStore } from '@/src/store/useMixerStore';
import { SOUND_LAYERS } from '@/src/sounds/registry';
import { Screen, shared } from '@/src/ui/murmurfield/Screen';
import { hapticSelect } from '@/src/utils/haptics';

const links = [
  { label: 'About Murmurfield', detail: 'How the sounds are made', icon: 'information-circle-outline', route: '/about' },
  { label: 'Privacy Policy', detail: 'No accounts, tracking, or collection', icon: 'shield-checkmark-outline', route: '/privacy' },
  { label: 'Terms of Use', detail: 'Simple terms for an offline app', icon: 'document-text-outline', route: '/terms' },
  { label: 'Contact', detail: 'Questions and support', icon: 'mail-outline', route: '/contact' },
] as const;

export default function SettingsScreen() {
  const { mixWithOthers, setMixWithOthers } = useMixerStore();
  const versionLabel = `Version ${Application.nativeApplicationVersion ?? '1.0.0'}${Application.nativeBuildVersion ? ` (${Application.nativeBuildVersion})` : ''} · ${SOUND_LAYERS.length} original procedural sounds`;
  return <Screen eyebrow="Quiet by design" title="Settings">
    <View style={[shared.card, styles.promise]}><Ionicons name="leaf-outline" size={23} color="#91A18B" /><View style={styles.promiseCopy}><Text style={shared.title}>Everything stays here</Text><Text style={shared.body}>Murmurfield works offline. Your mixes never leave this device.</Text></View></View>
    <Text style={styles.section}>PLAYBACK</Text>
    <View style={styles.group}>
      <View style={styles.row}>
        <Ionicons name="layers-outline" size={21} color="#95A39F" />
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>Mix with other audio</Text>
          <Text style={styles.rowDetail}>Play alongside podcasts, audiobooks, or music</Text>
        </View>
        <Host matchContents colorScheme="dark" seedColor="#E6A85C" style={[styles.switch, Platform.OS === 'web' && styles.webAccent]}>
          <Switch value={mixWithOthers} onValueChange={value => { hapticSelect(); void setMixWithOthers(value); }} testID="toggle-mix-with-others" />
        </Host>
      </View>
    </View>
    <Text style={styles.section}>MURMURFIELD</Text>
    <View style={styles.group}>{links.map((item, index) => <Pressable key={item.route} onPress={() => router.push(item.route)} style={[styles.row, index < links.length - 1 && styles.divider]}><Ionicons name={item.icon} size={21} color="#95A39F" /><View style={styles.rowCopy}><Text style={styles.rowTitle}>{item.label}</Text><Text style={styles.rowDetail}>{item.detail}</Text></View><Ionicons name="chevron-forward" size={18} color="#53636A" /></Pressable>)}</View>
    <View style={styles.version}><Text style={styles.versionName}>Murmurfield</Text><Text style={styles.versionText}>{versionLabel}</Text></View>
  </Screen>;
}
const styles = StyleSheet.create({ promise: { flexDirection: 'row', alignItems: 'flex-start' }, promiseCopy: { flex: 1, marginLeft: 13 }, section: { color: '#718087', fontFamily: 'SpaceMono', fontSize: 9, letterSpacing: 1.4, marginTop: 15, marginBottom: 9, marginLeft: 4 }, group: { backgroundColor: '#11222C', borderRadius: 20, paddingHorizontal: 17, borderWidth: 1, borderColor: 'rgba(231,236,232,.08)' }, row: { minHeight: 68, flexDirection: 'row', alignItems: 'center' }, divider: { borderBottomWidth: 1, borderBottomColor: 'rgba(231,236,232,.07)' }, rowCopy: { flex: 1, marginLeft: 13, paddingRight: 10 }, rowTitle: { color: '#E9ECE8', fontSize: 15, fontWeight: '600' }, rowDetail: { color: '#7F8E92', fontSize: 11, marginTop: 3 }, switch: { width: 52, height: 34, justifyContent: 'center' }, webAccent: { accentColor: '#E6A85C' } as never, version: { alignItems: 'center', marginTop: 38 }, versionName: { color: '#AEB8B5', fontFamily: 'serif', fontSize: 18 }, versionText: { color: '#59686D', fontSize: 10, marginTop: 5 } });
