import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function Screen({ title, eyebrow, children }: { title: string; eyebrow?: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return <ScrollView style={styles.root} contentContainerStyle={[styles.content, Platform.OS === 'web' ? styles.webContent : { width: Math.min(width - 40, 660), paddingHorizontal: 0 }, { paddingTop: Platform.OS === 'web' ? 34 : Math.max(20, insets.top + 12) }]} showsVerticalScrollIndicator={false}>
    <View style={styles.header}>{eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}<Text style={styles.title}>{title}</Text></View>{children}
  </ScrollView>;
}

export const shared = StyleSheet.create({
  card: { backgroundColor: '#11222C', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: 'rgba(231,236,232,.08)', marginBottom: 12 },
  title: { color: '#EEF1EE', fontSize: 17, fontWeight: '600' }, body: { color: '#A9B4B4', fontSize: 14, lineHeight: 21, marginTop: 6 }, eyebrow: { color: '#E6A85C', fontFamily: 'SpaceMono', fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase' },
});

const styles = StyleSheet.create({ webContent: { width: 'calc(100% - 40px)' as never, maxWidth: 660, paddingHorizontal: 0 }, root: { flex: 1, backgroundColor: '#071019' }, content: { paddingHorizontal: 20, paddingBottom: 120, width: '100%', maxWidth: 700, alignSelf: 'center', boxSizing: 'border-box' }, header: { marginBottom: 24 }, eyebrow: { color: '#E6A85C', fontFamily: 'SpaceMono', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1.8, marginBottom: 8 }, title: { color: '#F0F1EA', fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' }), fontSize: 34, lineHeight: 40 } });
