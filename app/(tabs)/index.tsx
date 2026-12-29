import { Host, Slider } from '@expo/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Atmosphere } from '@/src/ui/murmurfield/Atmosphere';
import { Waveform } from '@/src/ui/murmurfield/Waveform';
import { LayerCard } from '@/src/ui/murmurfield/LayerCard';
import { PresetStrip } from '@/src/ui/murmurfield/PresetStrip';
import { SOUND_LAYERS, describeLayers, findSound } from '@/src/sounds/registry';
import { useMixerStore } from '@/src/store/useMixerStore';
import { useSleepTimer } from '@/src/hooks/useSleepTimer';
import { hapticMedium, hapticSelect, hapticSuccess, hapticTap } from '@/src/utils/haptics';

function formatTimer(remainingMs: number | null): string | null {
  if (!remainingMs) return null;
  if (remainingMs < 60_000) {
    return `0:${String(Math.ceil(remainingMs / 1000)).padStart(2, '0')}`;
  }
  return `${Math.ceil(remainingMs / 60_000)}m`;
}

export default function MixScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const {
    name,
    activeMixId,
    savedMixes,
    layers,
    isPlaying,
    masterVolume,
    error,
    hasPlayed,
    mixHintDismissed,
    previewSoundId,
    togglePlay,
    shuffleMix,
    setMasterVolume,
    addLayer,
    replaceLayer,
    saveMix,
    updateMix,
    loadPreset,
    startPreview,
    stopPreview,
    dismissMixHint,
  } = useMixerStore();
  const timer = useSleepTimer();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replacingSoundId, setReplacingSoundId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [draft, setDraft] = useState(name);
  const available = useMemo(() => SOUND_LAYERS.filter(sound => !layers.some(layer => layer.soundId === sound.id)), [layers]);
  const activeSaved = useMemo(() => savedMixes.find(mix => mix.id === activeMixId) ?? null, [savedMixes, activeMixId]);
  const timerText = formatTimer(timer.remainingMs);
  const previewSound = previewSoundId ? findSound(previewSoundId) : null;
  const showPlayCue = !hasPlayed && !isPlaying;
  const showMixHint = hasPlayed && !mixHintDismissed;
  const doSave = () => {
    saveMix(draft);
    hapticSuccess();
    setSaveOpen(false);
  };
  const doUpdate = () => {
    if (!activeSaved) return doSave();
    updateMix(activeSaved.id, draft);
    hapticSuccess();
    setSaveOpen(false);
  };
  const closePicker = () => {
    stopPreview();
    setPickerOpen(false);
    setReplacingSoundId(null);
  };
  const confirmPreview = () => {
    if (!previewSoundId) return;
    hapticSelect();
    if (replacingSoundId) {
      void replaceLayer(replacingSoundId, previewSoundId);
    } else {
      void addLayer(previewSoundId);
    }
    closePicker();
  };

  return <Atmosphere><ScrollView contentContainerStyle={[styles.content, Platform.OS === 'web' ? styles.webContent : { width: Math.min(width - 40, 640), paddingHorizontal: 0 }, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
    <View style={styles.brandRow}><View><Text style={styles.wordmark}>Murmurfield</Text><Text style={styles.tagline}>MAKE A QUIETER PLACE</Text></View><View style={styles.offline}><View style={styles.offlineDot} /><Text style={styles.offlineText}>OFFLINE</Text></View></View>
    <View style={styles.hero}>
      <Text style={styles.kicker}>NOW MIXING</Text><Text style={styles.mixName}>{name}</Text>
      <Text style={styles.mixSubtitle}>{describeLayers(layers)}</Text>
      <Waveform layers={layers} playing={isPlaying} />
      <Text style={styles.layerCount}>{layers.filter(layer => layer.enabled).length} sounds blended</Text>
    </View>
    {showPlayCue ? <Text style={styles.playCue}>Tap play to start this mix</Text> : null}
    <View style={styles.controls}>
      <Pressable accessibilityRole="button" accessibilityLabel="Shuffle a soundscape" onPress={() => { hapticTap(); void shuffleMix(); }} style={styles.sideButton}><Ionicons name="shuffle-outline" size={22} color="#D7DFDC" /><Text style={styles.sideLabel}>Shuffle</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause soundscape' : 'Play soundscape'} onPress={() => { hapticMedium(); void togglePlay(); }} style={styles.playButton}><Ionicons name={isPlaying ? 'pause' : 'play'} size={30} color="#172027" style={!isPlaying ? { marginLeft: 3 } : undefined} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Set fade timer" onPress={() => { hapticTap(); timer.setOpen(true); }} style={styles.sideButton}><Ionicons name="timer-outline" size={22} color={timerText ? '#E6A85C' : '#D7DFDC'} /><Text style={styles.sideLabel}>{timerText ?? 'Timer'}</Text></Pressable>
    </View>
    <View style={styles.masterRow}>
      <Ionicons name="volume-medium-outline" size={16} color="#8B989E" />
      <Text style={styles.masterLabel}>MASTER</Text>
      <Host colorScheme="dark" seedColor="#E6A85C" style={[styles.masterSlider, Platform.OS === 'web' && styles.webAccent]}><Slider value={masterVolume} min={0} max={1} step={.01} onValueChange={setMasterVolume} testID="master-volume" /></Host>
      <Text style={styles.masterPercent}>{Math.round(masterVolume * 100)}</Text>
    </View>
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <PresetStrip activeName={name} onSelect={presetId => { void loadPreset(presetId); }} />
    {showMixHint ? <View style={styles.hint}>
      <Text style={styles.hintText}>Tap a sound name to swap it. Move a slider to blend rain, fan, and other layers.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss mix hint" onPress={() => { hapticTap(); dismissMixHint(); }} hitSlop={10}>
        <Ionicons name="close" size={18} color="#C9B48A" />
      </Pressable>
    </View> : null}
    <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Your layers</Text><Text style={styles.limit}>{layers.length} / 4</Text></View>
    {layers.map(layer => <LayerCard key={layer.soundId} layer={layer} onReplace={() => { dismissMixHint(); setReplacingSoundId(layer.soundId); }} />)}
    {layers.length < 4 && <Pressable onPress={() => { hapticTap(); setPickerOpen(true); }} style={styles.add}><Ionicons name="add" size={20} color="#E6A85C" /><Text style={styles.addText}>Add a sound</Text></Pressable>}
    <Pressable onPress={() => { hapticTap(); setDraft(name); setSaveOpen(true); }} style={styles.save}><Ionicons name="bookmark-outline" size={19} color="#182128" /><Text style={styles.saveText}>{activeSaved ? 'Update or save this mix' : 'Save this mix'}</Text></Pressable>
  </ScrollView>
  <ChoiceModal
    visible={pickerOpen || replacingSoundId !== null}
    title={replacingSoundId ? 'Swap sound' : 'Add a sound'}
    subtitle="Tap a sound to hear it, then confirm."
    onClose={closePicker}
    footer={previewSound ? <Pressable onPress={confirmPreview} style={styles.confirm}><Text style={styles.confirmText}>{replacingSoundId ? `Use ${previewSound.label}` : `Add ${previewSound.label}`}</Text></Pressable> : null}
  >
    {available.map(sound => {
      const selected = previewSoundId === sound.id;
      return <Pressable key={sound.id} onPress={() => { hapticSelect(); void startPreview(sound.id); }} style={[styles.choice, selected && styles.choiceSelected]}>
        <View style={[styles.choiceDot, { backgroundColor: sound.color }]} />
        <View style={styles.choiceCopy}>
          <Text style={styles.choiceTitle}>{sound.label}</Text>
          <Text style={styles.choiceMeta}>{selected ? 'Listening now' : sound.category}</Text>
        </View>
        <Ionicons name={selected ? 'volume-high-outline' : 'play-outline'} size={18} color={selected ? '#E6A85C' : '#76858C'} />
      </Pressable>;
    })}
  </ChoiceModal>
  <ChoiceModal visible={timer.isOpen} title="Fade out after" onClose={() => timer.setOpen(false)}>
    {[15, 30, 45, 60, 90].map(minutes => <Pressable key={minutes} onPress={() => { hapticTap(); timer.start(minutes); }} style={styles.choice}><Ionicons name="time-outline" size={20} color="#82949A" /><Text style={styles.choiceTitle}>{minutes} minutes</Text></Pressable>)}
    {timer.remainingMs ? <>
      <Pressable onPress={() => { hapticTap(); timer.extend(15); timer.setOpen(false); }} style={styles.choice}><Ionicons name="add-circle-outline" size={20} color="#E6A85C" /><Text style={[styles.choiceTitle, { color: '#E6A85C' }]}>+15 minutes</Text></Pressable>
      <Pressable onPress={() => { hapticTap(); timer.cancel(); }} style={styles.cancelTimer}><Text style={styles.cancelText}>Cancel current timer</Text></Pressable>
    </> : null}
  </ChoiceModal>
  <Modal visible={saveOpen} animationType="fade" transparent onRequestClose={() => setSaveOpen(false)}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.dialogBackdrop}>
      <View style={styles.dialog}>
        <Text style={styles.dialogTitle}>{activeSaved ? 'Save changes' : 'Name this mix'}</Text>
        <TextInput value={draft} onChangeText={setDraft} autoFocus selectTextOnFocus returnKeyType="done" onSubmitEditing={activeSaved ? doUpdate : doSave} placeholder="Quiet corner" placeholderTextColor="#6F7D81" style={styles.input} accessibilityLabel="Mix name" />
        <View style={styles.dialogActions}>
          <Pressable onPress={() => setSaveOpen(false)} style={styles.dialogSecondary}><Text style={styles.dialogSecondaryText}>Cancel</Text></Pressable>
          {activeSaved ? <>
            <Pressable onPress={doSave} style={styles.dialogOutline}><Text style={styles.dialogOutlineText}>Save as new</Text></Pressable>
            <Pressable onPress={doUpdate} style={styles.dialogPrimary}><Text style={styles.dialogPrimaryText}>Update saved</Text></Pressable>
          </> : (
            <Pressable onPress={doSave} style={styles.dialogPrimary}><Text style={styles.dialogPrimaryText}>Save</Text></Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>
  </Atmosphere>;
}

function ChoiceModal({ visible, title, subtitle, onClose, children, footer }: { visible: boolean; title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={styles.modalBackdrop} onPress={onClose}>
      <Pressable style={styles.sheet} onPress={() => {}}>
        <View style={styles.grabber} />
        <View style={styles.sheetHead}>
          <View style={styles.sheetCopy}>
            <Text style={styles.sheetTitle}>{title}</Text>
            {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
          </View>
          <Pressable hitSlop={12} onPress={onClose}><Ionicons name="close" size={24} color="#AAB5B5" /></Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} bounces={false}>{children}</ScrollView>
        {footer}
      </Pressable>
    </Pressable>
  </Modal>;
}

const serif = Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' });
const styles = StyleSheet.create({
  webContent: { width: 'calc(100% - 40px)' as never, maxWidth: 640, paddingHorizontal: 0 },
  content: { paddingHorizontal: 20, paddingBottom: 168, maxWidth: 680, width: '100%', alignSelf: 'center', boxSizing: 'border-box' }, brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, wordmark: { color: '#F2F1E9', fontFamily: serif, fontSize: 25 }, tagline: { color: '#8F9EA1', fontFamily: 'SpaceMono', fontSize: 8, letterSpacing: 1.8, marginTop: 2 }, offline: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(7,16,25,.58)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(231,236,232,.1)' }, offlineDot: { width: 5, height: 5, borderRadius: 5, backgroundColor: '#71846B', marginRight: 6 }, offlineText: { color: '#AAB5B2', fontFamily: 'SpaceMono', fontSize: 8, letterSpacing: 1 },
  hero: { marginTop: 36, marginBottom: 10, alignItems: 'center' }, kicker: { color: '#E6A85C', fontFamily: 'SpaceMono', fontSize: 9, letterSpacing: 2 }, mixName: { color: '#F4F1E8', fontFamily: serif, fontSize: 43, lineHeight: 52, marginTop: 7, textAlign: 'center' }, mixSubtitle: { color: '#C5D0CE', fontSize: 14, lineHeight: 20, marginTop: 6, textAlign: 'center', paddingHorizontal: 12 }, layerCount: { color: '#9BA8A9', fontSize: 12, marginTop: 2 }, playCue: { color: '#E6C089', fontSize: 13, textAlign: 'center', marginBottom: 12 }, controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34, marginBottom: 18 }, playButton: { width: 64, height: 64, borderRadius: 64, backgroundColor: '#E6A85C', alignItems: 'center', justifyContent: 'center', shadowColor: '#E6A85C', shadowOpacity: .28, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } }, sideButton: { minWidth: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center' }, sideLabel: { color: '#B2BDBB', fontSize: 10, marginTop: 4 },
  masterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(17,34,44,.65)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(231,236,232,.07)', marginBottom: 24 },
  masterLabel: { color: '#819098', fontFamily: 'SpaceMono', fontSize: 9, letterSpacing: 1.2 },
  masterSlider: { flex: 1, height: 34 },
  webAccent: { accentColor: '#E6A85C' } as never,
  masterPercent: { color: '#A5B0B3', fontFamily: 'SpaceMono', fontSize: 11, width: 28, textAlign: 'right' },
  hint: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: 'rgba(230,168,92,.1)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(230,168,92,.22)', marginBottom: 16 },
  hintText: { flex: 1, color: '#E6D3B0', fontSize: 13, lineHeight: 19 },
  error: { color: '#EDAD9F', backgroundColor: 'rgba(198,111,92,.12)', padding: 12, borderRadius: 12, marginBottom: 18 }, sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }, sectionTitle: { color: '#EFF0E8', fontFamily: serif, fontSize: 22 }, limit: { color: '#829095', fontFamily: 'SpaceMono', fontSize: 10 }, add: { height: 54, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(230,168,92,.34)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 2 }, addText: { color: '#D9B987', fontSize: 14, fontWeight: '600' }, save: { height: 54, borderRadius: 18, backgroundColor: '#E6A85C', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 14 }, saveText: { color: '#172027', fontSize: 15, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.64)', justifyContent: 'flex-end' },
  dialogBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.64)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#0D1B24', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 28, maxHeight: '78%' }, grabber: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#40515A', alignSelf: 'center', marginBottom: 18 }, sheetHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12, gap: 12 }, sheetCopy: { flex: 1 }, sheetTitle: { color: '#F1F1E9', fontFamily: serif, fontSize: 25 }, sheetSubtitle: { color: '#8B989E', fontSize: 12, marginTop: 4 }, choice: { minHeight: 58, borderBottomWidth: 1, borderBottomColor: 'rgba(231,236,232,.07)', flexDirection: 'row', alignItems: 'center', gap: 13 }, choiceSelected: { backgroundColor: 'rgba(230,168,92,.08)' }, choiceDot: { width: 10, height: 10, borderRadius: 10 }, choiceCopy: { flex: 1 }, choiceTitle: { color: '#E8ECE8', fontSize: 15, fontWeight: '600' }, choiceMeta: { color: '#79888D', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }, cancelTimer: { minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, cancelText: { color: '#D18776' },
  confirm: { marginTop: 14, minHeight: 50, borderRadius: 16, backgroundColor: '#E6A85C', alignItems: 'center', justifyContent: 'center' }, confirmText: { color: '#172027', fontSize: 15, fontWeight: '700' },
  dialog: { backgroundColor: '#10212B', borderRadius: 24, padding: 22 }, dialogTitle: { color: '#F1F1E9', fontFamily: serif, fontSize: 24, marginBottom: 16 }, input: { backgroundColor: '#08141C', color: '#EEF0E9', minHeight: 50, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, borderWidth: 1, borderColor: 'rgba(230,168,92,.35)' }, dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8, marginTop: 16 }, dialogSecondary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }, dialogSecondaryText: { color: '#AAB4B4' }, dialogOutline: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(230,168,92,.4)' }, dialogOutlineText: { color: '#E6A85C', fontWeight: '600' }, dialogPrimary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: '#E6A85C', borderRadius: 13 }, dialogPrimaryText: { color: '#152027', fontWeight: '700' },
});
