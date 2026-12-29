import { create } from 'zustand';
import { engine } from '@/src/services/audioEngine';
import { DEFAULT_MIX, PRESETS, SOUND_LAYERS } from '@/src/sounds/registry';
import type { MixLayer, SoundMix } from '@/src/sounds/types';
import {
  DEFAULT_ONBOARDING,
  loadActiveMix,
  loadAppSettings,
  loadOnboarding,
  loadSavedMixes,
  persistActiveMix,
  persistAppSettings,
  persistOnboarding,
  persistSavedMixes,
} from '@/src/mixer/persistence';

interface MixerState {
  name: string;
  activeMixId: string | null;
  layers: MixLayer[];
  savedMixes: SoundMix[];
  isPlaying: boolean;
  masterVolume: number;
  mixWithOthers: boolean;
  hydrated: boolean;
  error: string | null;
  hasPlayed: boolean;
  mixHintDismissed: boolean;
  previewSoundId: string | null;
  hydrate: () => void;
  markPlayed: () => void;
  dismissMixHint: () => void;
  startPreview: (soundId: string) => Promise<void>;
  stopPreview: () => void;
  togglePlay: () => Promise<void>;
  setMasterVolume: (volume: number) => void;
  setMixWithOthers: (enabled: boolean) => Promise<void>;
  shuffleMix: () => Promise<void>;
  setLayerEnabled: (soundId: string, enabled: boolean) => Promise<void>;
  setLayerVolume: (soundId: string, volume: number) => void;
  replaceLayer: (fromSoundId: string, toSoundId: string) => Promise<void>;
  addLayer: (soundId: string) => Promise<void>;
  removeLayer: (soundId: string) => Promise<void>;
  loadPreset: (presetId: string) => Promise<void>;
  loadMix: (mix: SoundMix) => Promise<void>;
  saveMix: (name?: string) => SoundMix;
  updateMix: (id: string, name?: string) => SoundMix | null;
  renameMix: (id: string, name: string) => void;
  deleteMix: (id: string) => void;
  fadeOutAndPause: () => Promise<void>;
}

const cloneLayers = (layers: readonly MixLayer[]) => layers.map(layer => ({ ...layer }));
const uid = () => `mix-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const playbackStarted = () => engine.activePlayerCount > 0;

function commitActive(name: string, layers: MixLayer[], activeMixId: string | null) {
  persistActiveMix({ name, layers, activeMixId });
}

function buildRandomLayers(): MixLayer[] {
  const pool = [...SOUND_LAYERS].sort(() => Math.random() - 0.5);
  const count = Math.random() < 0.45 ? 2 : 3;
  const picked: typeof pool = [];
  const usedCategories = new Set<string>();

  for (const sound of pool) {
    if (picked.length >= count) break;
    if (!usedCategories.has(sound.category)) {
      picked.push(sound);
      usedCategories.add(sound.category);
    }
  }
  for (const sound of pool) {
    if (picked.length >= count) break;
    if (!picked.includes(sound)) picked.push(sound);
  }

  return picked.map((sound, index) => ({
    soundId: sound.id,
    enabled: true,
    volume: Number((index === 0 ? 0.48 + Math.random() * 0.27 : 0.22 + Math.random() * 0.36).toFixed(2)),
  }));
}

export const useMixerStore = create<MixerState>((set, get) => ({
  name: DEFAULT_MIX.name,
  activeMixId: null,
  layers: cloneLayers(DEFAULT_MIX.layers),
  savedMixes: [],
  isPlaying: false,
  masterVolume: 0.72,
  mixWithOthers: false,
  hydrated: false,
  error: null,
  hasPlayed: false,
  mixHintDismissed: false,
  previewSoundId: null,

  hydrate: () => {
    if (get().hydrated) return;
    try {
      const active = loadActiveMix();
      const settings = loadAppSettings();
      const savedMixes = loadSavedMixes();
      const storedOnboarding = loadOnboarding();
      const returning = Boolean(active);
      const onboarding = storedOnboarding ?? (returning
        ? { hasPlayed: true, mixHintDismissed: true }
        : DEFAULT_ONBOARDING);
      const layers = cloneLayers(active?.layers ?? DEFAULT_MIX.layers);
      const activeMixId = active?.activeMixId && savedMixes.some(m => m.id === active.activeMixId)
        ? active.activeMixId
        : null;
      const name = active?.name ?? DEFAULT_MIX.name;
      set({
        name,
        activeMixId,
        layers,
        savedMixes,
        masterVolume: settings.masterVolume,
        mixWithOthers: settings.mixWithOthers,
        hasPlayed: onboarding.hasPlayed,
        mixHintDismissed: onboarding.mixHintDismissed,
        hydrated: true,
      });
      engine.setMasterVolume(settings.masterVolume, layers);
      engine.updateMixTitle(name);
      void engine.setMixWithOthers(settings.mixWithOthers);
      if (!storedOnboarding) persistOnboarding(onboarding);
    } catch (error) {
      console.warn('[Murmurfield] Local store initialization failed', error);
      set({ hydrated: true, error: 'Saved mixes are temporarily unavailable.' });
    }
  },

  markPlayed: () => {
    if (get().hasPlayed) return;
    set({ hasPlayed: true });
    persistOnboarding({ hasPlayed: true, mixHintDismissed: get().mixHintDismissed });
  },

  dismissMixHint: () => {
    if (get().mixHintDismissed) return;
    set({ mixHintDismissed: true });
    persistOnboarding({ hasPlayed: get().hasPlayed, mixHintDismissed: true });
  },

  startPreview: async soundId => {
    set({ previewSoundId: soundId });
    await engine.startPreview(soundId);
    if (engine.currentPreviewSoundId !== soundId) return;
    set({ previewSoundId: soundId });
  },

  stopPreview: () => {
    engine.stopPreview();
    set({ previewSoundId: null });
  },

  togglePlay: async () => {
    get().stopPreview();
    const next = !get().isPlaying;
    let layers = get().layers;

    if (next) {
      if (layers.length === 0) {
        set({ isPlaying: false, error: 'Add a sound layer before playing.' });
        return;
      }
      if (layers.every(layer => !layer.enabled)) {
        layers = layers.map((layer, index) => index === 0 ? { ...layer, enabled: true } : layer);
        set({ layers });
        commitActive(get().name, layers, get().activeMixId);
      }
      set({ isPlaying: true, error: null });
      try {
        engine.setFadeScale(0, layers);
        await engine.sync(layers, true, get().name);
        await engine.fadeTo(1, 600, get().layers);
        if (playbackStarted()) get().markPlayed();
        else set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
      } catch {
        engine.setFadeScale(1, get().layers);
        set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
      }
    } else {
      set({ isPlaying: false, error: null });
      try {
        const completed = await engine.fadeTo(0, 450, layers);
        if (completed && !get().isPlaying) {
          await engine.sync(get().layers, false, get().name);
          engine.setFadeScale(1, get().layers);
        }
      } catch {
        engine.setFadeScale(1, get().layers);
        set({ isPlaying: false, error: 'This soundscape could not pause cleanly.' });
      }
    }
  },

  setMasterVolume: volume => {
    const clamped = Math.max(0, Math.min(1, volume));
    set({ masterVolume: clamped });
    engine.setMasterVolume(clamped, get().layers);
    persistAppSettings({ mixWithOthers: get().mixWithOthers, masterVolume: clamped });
  },

  setMixWithOthers: async enabled => {
    set({ mixWithOthers: enabled });
    persistAppSettings({ mixWithOthers: enabled, masterVolume: get().masterVolume });
    await engine.setMixWithOthers(enabled);
  },

  shuffleMix: async () => {
    get().stopPreview();
    get().dismissMixHint();
    const layers = buildRandomLayers();
    const name = 'Drifting Field';
    const wasPlaying = get().isPlaying;
    set({ name, activeMixId: null, layers, isPlaying: true, error: null });
    commitActive(name, layers, null);
    try {
      if (!wasPlaying) {
        engine.setFadeScale(0, layers);
        await engine.sync(layers, true, name);
        await engine.fadeTo(1, 600, get().layers);
      } else {
        engine.setFadeScale(1, layers);
        await engine.sync(layers, true, name);
      }
      if (playbackStarted()) get().markPlayed();
      else set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    } catch {
      engine.setFadeScale(1, layers);
      set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    }
  },

  setLayerEnabled: async (soundId, enabled) => {
    get().dismissMixHint();
    const layers = get().layers.map(layer => layer.soundId === soundId ? { ...layer, enabled } : layer);
    if (enabled && layers.filter(layer => layer.enabled).length > 4) return;
    const hasEnabled = layers.some(layer => layer.enabled);
    const shouldPlay = hasEnabled && get().isPlaying;
    set({ layers, isPlaying: shouldPlay, error: null });
    commitActive(get().name, layers, get().activeMixId);
    await engine.sync(layers, shouldPlay, get().name);
  },

  setLayerVolume: (soundId, volume) => {
    get().dismissMixHint();
    const layers = get().layers.map(layer => layer.soundId === soundId ? { ...layer, volume } : layer);
    set({ layers });
    commitActive(get().name, layers, get().activeMixId);
    engine.applyVolumes(layers);
  },

  replaceLayer: async (fromSoundId, toSoundId) => {
    get().stopPreview();
    get().dismissMixHint();
    if (get().layers.some(layer => layer.soundId === toSoundId)) return;
    const layers = get().layers.map(layer => layer.soundId === fromSoundId ? { ...layer, soundId: toSoundId } : layer);
    set({ layers });
    commitActive(get().name, layers, get().activeMixId);
    await engine.sync(layers, get().isPlaying, get().name);
  },

  addLayer: async soundId => {
    get().stopPreview();
    get().dismissMixHint();
    if (get().layers.length >= 4 || get().layers.some(layer => layer.soundId === soundId) || !SOUND_LAYERS.some(sound => sound.id === soundId)) return;
    const layers = [...get().layers, { soundId, enabled: true, volume: .5 }];
    set({ layers, error: null });
    commitActive(get().name, layers, get().activeMixId);
    await engine.sync(layers, get().isPlaying, get().name);
  },

  removeLayer: async soundId => {
    get().dismissMixHint();
    const layers = get().layers.filter(layer => layer.soundId !== soundId);
    const hasEnabled = layers.some(layer => layer.enabled);
    const shouldPlay = hasEnabled && get().isPlaying;
    set({ layers, isPlaying: shouldPlay });
    commitActive(get().name, layers, get().activeMixId);
    await engine.sync(layers, shouldPlay, get().name);
  },

  loadPreset: async presetId => {
    get().stopPreview();
    get().dismissMixHint();
    const preset = PRESETS.find(item => item.id === presetId);
    if (!preset) return;
    const layers = cloneLayers(preset.layers);
    const wasPlaying = get().isPlaying;
    set({ name: preset.name, activeMixId: null, layers, isPlaying: true, error: null });
    commitActive(preset.name, layers, null);
    try {
      if (!wasPlaying) {
        engine.setFadeScale(0, layers);
        await engine.sync(layers, true, preset.name);
        await engine.fadeTo(1, 500, get().layers);
      } else {
        engine.setFadeScale(1, layers);
        await engine.sync(layers, true, preset.name);
      }
      if (playbackStarted()) get().markPlayed();
      else set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    } catch {
      engine.setFadeScale(1, layers);
      set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    }
  },

  loadMix: async mix => {
    get().stopPreview();
    get().dismissMixHint();
    const layers = cloneLayers(mix.layers);
    const wasPlaying = get().isPlaying;
    set({ name: mix.name, activeMixId: mix.id, layers, isPlaying: true, error: null });
    commitActive(mix.name, layers, mix.id);
    try {
      if (!wasPlaying) {
        engine.setFadeScale(0, layers);
        await engine.sync(layers, true, mix.name);
        await engine.fadeTo(1, 500, get().layers);
      } else {
        engine.setFadeScale(1, layers);
        await engine.sync(layers, true, mix.name);
      }
      if (playbackStarted()) get().markPlayed();
      else set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    } catch {
      engine.setFadeScale(1, layers);
      set({ isPlaying: false, error: 'This soundscape could not start. Try another layer.' });
    }
  },

  saveMix: name => {
    const now = new Date().toISOString();
    const trimmed = (name ?? get().name).trim() || 'Untitled Field';
    const mix: SoundMix = { id: uid(), name: trimmed, layers: cloneLayers(get().layers), createdAt: now, updatedAt: now };
    const savedMixes = [mix, ...get().savedMixes];
    set({ savedMixes, name: mix.name, activeMixId: mix.id });
    persistSavedMixes(savedMixes);
    commitActive(mix.name, mix.layers, mix.id);
    engine.updateMixTitle(mix.name);
    return mix;
  },

  updateMix: (id, name) => {
    const existing = get().savedMixes.find(mix => mix.id === id);
    if (!existing) return null;
    const trimmed = (name ?? get().name).trim() || existing.name;
    const updated: SoundMix = {
      ...existing,
      name: trimmed,
      layers: cloneLayers(get().layers),
      updatedAt: new Date().toISOString(),
    };
    const savedMixes = [updated, ...get().savedMixes.filter(mix => mix.id !== id)];
    set({ savedMixes, name: updated.name, activeMixId: id });
    persistSavedMixes(savedMixes);
    commitActive(updated.name, updated.layers, id);
    engine.updateMixTitle(updated.name);
    return updated;
  },

  renameMix: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const savedMixes = get().savedMixes.map(mix =>
      mix.id === id ? { ...mix, name: trimmed, updatedAt: new Date().toISOString() } : mix
    );
    const isCurrent = get().activeMixId === id;
    if (isCurrent) {
      set({ savedMixes, name: trimmed });
      commitActive(trimmed, get().layers, id);
      engine.updateMixTitle(trimmed);
    } else {
      set({ savedMixes });
    }
    persistSavedMixes(savedMixes);
  },

  deleteMix: id => {
    const savedMixes = get().savedMixes.filter(mix => mix.id !== id);
    const isCurrent = get().activeMixId === id;
    if (isCurrent) {
      set({ savedMixes, activeMixId: null });
      commitActive(get().name, get().layers, null);
    } else {
      set({ savedMixes });
    }
    persistSavedMixes(savedMixes);
  },

  fadeOutAndPause: async () => {
    get().stopPreview();
    const { layers, isPlaying, name } = get();
    if (!isPlaying) return;
    const completed = await engine.fadeTo(0, 5000, layers);
    if (completed) {
      set({ isPlaying: false });
      await engine.sync(get().layers, false, name);
      engine.setFadeScale(1, get().layers);
    }
  },
}));

engine.setPlaybackChangeListener(playing => {
  if (playing) useMixerStore.getState().stopPreview();
  useMixerStore.setState({ isPlaying: playing });
});
