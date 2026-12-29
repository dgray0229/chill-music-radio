import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { MixLayer } from '@/src/sounds/types';
import { findSound } from '@/src/sounds/registry';

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const DEFAULT_LOCK_TITLE = 'Current soundscape';
const LOCK_ARTIST = 'Murmurfield';
const LOCK_ALBUM = 'Offline ambient mixer';

const CROSSFADE_MS = 2500;
const LEAD_TIME_SEC = 3.2;
const TICK_MS = 50;
const FALLBACK_DURATION_SEC = 24;
const STAGGER_OFFSETS = [0, 5.5, 11.5, 17.0];

interface LayerDeck {
  soundId: string;
  players: [AudioPlayer, AudioPlayer];
  activeIndex: 0 | 1;
  deckGains: [number, number];
  layerVolume: number;
  transitioning: boolean;
  transitionStartMs: number;
  initialOffsetSec: number;
  offsetApplied: boolean;
}

class MurmurfieldAudioEngine {
  private decks = new Map<string, LayerDeck>();
  private masterVolume = 1;
  private fadeScale = 1;
  private fadeToken = 0;
  private mixWithOthers = false;
  private configured = false;
  private leadId: string | null = null;
  private leadPlayer: AudioPlayer | null = null;
  private leadSub: { remove: () => void } | null = null;
  private expectedPlaying = false;
  private leadSynced = false;
  private syncing = false;
  private mixTitle = DEFAULT_LOCK_TITLE;
  private scheduler: ReturnType<typeof setInterval> | null = null;
  private onExternalPlaybackChange: ((playing: boolean) => void) | null = null;
  private previewPlayer: AudioPlayer | null = null;
  private previewSoundId: string | null = null;
  private previewDuck = 1;
  private previewToken = 0;

  setPlaybackChangeListener(cb: (playing: boolean) => void) {
    this.onExternalPlaybackChange = cb;
  }

  private get lockMetadata() {
    return {
      title: this.mixTitle,
      artist: LOCK_ARTIST,
      albumTitle: LOCK_ALBUM,
    };
  }

  updateMixTitle(title: string) {
    this.mixTitle = title.trim() || DEFAULT_LOCK_TITLE;
    this.leadPlayer?.updateLockScreenMetadata(this.lockMetadata);
  }

  private async configure(force = false) {
    if (this.configured && !force) return;
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: this.mixWithOthers ? 'mixWithOthers' : 'doNotMix',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    });
    this.configured = true;
  }

  async setMixWithOthers(enabled: boolean) {
    this.mixWithOthers = enabled;
    await this.configure(true);
  }

  private applyDeckVolumes(deck: LayerDeck) {
    const base = deck.layerVolume * this.masterVolume * this.fadeScale * this.previewDuck;
    deck.players[0].volume = clamp01(base * deck.deckGains[0]);
    deck.players[1].volume = clamp01(base * deck.deckGains[1]);
  }

  private applyAllDeckVolumes() {
    for (const deck of this.decks.values()) this.applyDeckVolumes(deck);
  }

  private detachLead() {
    this.leadSub?.remove();
    this.leadSub = null;
    if (this.leadPlayer) {
      this.leadPlayer.clearLockScreenControls();
      this.leadPlayer = null;
    }
    this.leadId = null;
    this.leadSynced = false;
  }

  private bindLead(soundId: string, player: AudioPlayer, shouldPlay: boolean) {
    if (this.leadId !== soundId || this.leadPlayer !== player) {
      this.detachLead();
      this.leadId = soundId;
      this.leadPlayer = player;
      this.leadSynced = false;
      this.leadSub = player.addListener('playbackStatusUpdate', status => {
        if (this.syncing || !status.isLoaded) return;
        if (!this.leadSynced) {
          if (status.playing === this.expectedPlaying) {
            this.leadSynced = true;
          }
          return;
        }
        if (status.playing !== this.expectedPlaying) {
          this.expectedPlaying = status.playing;
          if (status.playing) {
            this.stopPreview();
            this.startScheduler();
          } else {
            this.stopScheduler();
          }
          for (const deck of this.decks.values()) {
            const active = deck.players[deck.activeIndex];
            if (active !== this.leadPlayer) {
              if (status.playing && !active.playing) active.play();
              if (!status.playing && active.playing) active.pause();
            }
            if (deck.transitioning) {
              const standby = deck.players[deck.activeIndex === 0 ? 1 : 0];
              if (standby !== this.leadPlayer) {
                if (status.playing && !standby.playing) standby.play();
                if (!status.playing && standby.playing) standby.pause();
              }
            }
          }
          this.onExternalPlaybackChange?.(status.playing);
        }
      });
    }

    if (shouldPlay) {
      player.setActiveForLockScreen(true, this.lockMetadata);
    } else {
      player.updateLockScreenMetadata(this.lockMetadata);
    }
  }

  private createDeck(soundId: string, asset: number, volume: number, slotIndex: number): LayerDeck {
    const options = {
      keepAudioSessionActive: true,
      updateInterval: 500,
      allowsExternalPlayback: false,
    };
    const playerA = createAudioPlayer(asset, options);
    const playerB = createAudioPlayer(asset, options);
    playerA.loop = true;
    playerB.loop = true;
    playerA.volume = 0;
    playerB.volume = 0;

    return {
      soundId,
      players: [playerA, playerB],
      activeIndex: 0,
      deckGains: [1, 0],
      layerVolume: volume,
      transitioning: false,
      transitionStartMs: 0,
      initialOffsetSec: STAGGER_OFFSETS[slotIndex % STAGGER_OFFSETS.length],
      offsetApplied: false,
    };
  }

  private destroyDeck(deck: LayerDeck) {
    if (deck.soundId === this.leadId) {
      this.detachLead();
    }
    for (const player of deck.players) {
      player.pause();
      player.remove();
    }
  }

  private startScheduler() {
    if (this.scheduler) return;
    this.scheduler = setInterval(() => {
      this.tickCrossfades();
    }, TICK_MS);
  }

  private stopScheduler() {
    if (this.scheduler) {
      clearInterval(this.scheduler);
      this.scheduler = null;
    }
  }

  private tickCrossfades() {
    if (!this.expectedPlaying || this.syncing) return;

    const now = Date.now();
    for (const deck of this.decks.values()) {
      const activeIdx = deck.activeIndex;
      const standbyIdx: 0 | 1 = activeIdx === 0 ? 1 : 0;
      const active = deck.players[activeIdx];
      const standby = deck.players[standbyIdx];

      if (!deck.transitioning) {
        if (!active.playing) continue;
        const dur = active.duration > 1 ? active.duration : FALLBACK_DURATION_SEC;
        const cur = active.currentTime || 0;
        if (dur - cur <= LEAD_TIME_SEC) {
          deck.transitioning = true;
          deck.transitionStartMs = now;
          deck.deckGains[standbyIdx] = 0;
          standby.volume = 0;
          if (!standby.playing) standby.play();
        }
        continue;
      }

      const t = Math.min(1, (now - deck.transitionStartMs) / CROSSFADE_MS);
      deck.deckGains[activeIdx] = Math.cos(t * Math.PI * 0.5);
      deck.deckGains[standbyIdx] = Math.sin(t * Math.PI * 0.5);
      this.applyDeckVolumes(deck);

      if (t >= 1) {
        this.syncing = true;
        try {
          deck.activeIndex = standbyIdx;
          deck.transitioning = false;
          deck.deckGains = standbyIdx === 0 ? [1, 0] : [0, 1];

          // Rebind lock screen controls & status listener BEFORE pausing the outgoing deck.
          if (deck.soundId === this.leadId) {
            this.bindLead(deck.soundId, standby, this.expectedPlaying);
            this.leadSynced = true;
          }

          active.pause();
          active.volume = 0;
          void active.seekTo(0).catch(() => {});
          this.applyDeckVolumes(deck);
        } finally {
          this.syncing = false;
        }
      }
    }
  }

  async sync(layers: MixLayer[], shouldPlay: boolean, title?: string) {
    this.syncing = true;
    try {
      await this.configure();
      if (this.expectedPlaying !== shouldPlay) {
        this.leadSynced = false;
      }
      this.expectedPlaying = shouldPlay;
      if (title !== undefined) {
        this.mixTitle = title.trim() || DEFAULT_LOCK_TITLE;
      }

      const enabled = layers.filter(layer => layer.enabled).slice(0, 4);
      const ids = new Set(enabled.map(layer => layer.soundId));

      for (const [id, deck] of this.decks) {
        if (!ids.has(id)) {
          this.destroyDeck(deck);
          this.decks.delete(id);
        }
      }

      for (let slotIndex = 0; slotIndex < enabled.length; slotIndex++) {
        const layer = enabled[slotIndex];
        const sound = findSound(layer.soundId);
        if (!sound) continue;
        try {
          let deck = this.decks.get(layer.soundId);
          if (!deck) {
            deck = this.createDeck(layer.soundId, sound.asset, layer.volume, slotIndex);
            this.decks.set(layer.soundId, deck);
          } else {
            deck.layerVolume = layer.volume;
          }

          const active = deck.players[deck.activeIndex];
          const standby = deck.players[deck.activeIndex === 0 ? 1 : 0];

          if (shouldPlay) {
            if (!deck.offsetApplied && deck.initialOffsetSec > 0) {
              deck.offsetApplied = true;
              void active.seekTo(deck.initialOffsetSec).catch(() => {});
            }
            this.applyDeckVolumes(deck);
            if (!active.playing) active.play();
            if (deck.transitioning && !standby.playing) standby.play();
          } else {
            if (deck.transitioning) {
              standby.pause();
              standby.volume = 0;
              void standby.seekTo(0).catch(() => {});
              deck.transitioning = false;
              deck.deckGains = deck.activeIndex === 0 ? [1, 0] : [0, 1];
            }
            this.applyDeckVolumes(deck);
            if (active.playing) active.pause();
            if (standby.playing) standby.pause();
          }
        } catch (error) {
          console.warn(`[Murmurfield] Could not load ${layer.soundId}`, error);
          const failed = this.decks.get(layer.soundId);
          if (failed) {
            this.destroyDeck(failed);
            this.decks.delete(layer.soundId);
          }
        }
      }

      const firstEntry = this.decks.entries().next().value as [string, LayerDeck] | undefined;
      if (!firstEntry) {
        this.detachLead();
        this.stopScheduler();
      } else {
        const [firstId, firstDeck] = firstEntry;
        this.bindLead(firstId, firstDeck.players[firstDeck.activeIndex], shouldPlay);
        if (shouldPlay) {
          this.startScheduler();
        } else {
          this.stopScheduler();
        }
      }
    } finally {
      this.syncing = false;
    }
  }

  applyVolumes(layers: MixLayer[]) {
    for (const layer of layers) {
      const deck = this.decks.get(layer.soundId);
      if (deck) {
        deck.layerVolume = layer.volume;
        this.applyDeckVolumes(deck);
      }
    }
  }

  setMasterVolume(value: number, layers: MixLayer[]) {
    this.masterVolume = clamp01(value);
    this.applyVolumes(layers);
    if (this.previewPlayer) this.previewPlayer.volume = clamp01(0.78 * this.masterVolume);
  }

  async startPreview(soundId: string) {
    const sound = findSound(soundId);
    if (!sound) return;
    const token = ++this.previewToken;
    await this.configure();
    if (token !== this.previewToken) return;
    this.stopPreviewPlayer();
    this.previewSoundId = soundId;
    this.previewDuck = this.expectedPlaying ? 0.14 : 1;
    this.applyAllDeckVolumes();
    const player = createAudioPlayer(sound.asset, {
      keepAudioSessionActive: true,
      updateInterval: 500,
      allowsExternalPlayback: false,
    });
    player.loop = true;
    player.volume = clamp01(0.78 * this.masterVolume);
    this.previewPlayer = player;
    player.play();
  }

  stopPreview() {
    this.previewToken++;
    this.stopPreviewPlayer();
    this.previewSoundId = null;
    this.previewDuck = 1;
    this.applyAllDeckVolumes();
  }

  private stopPreviewPlayer() {
    if (!this.previewPlayer) return;
    this.previewPlayer.pause();
    this.previewPlayer.remove();
    this.previewPlayer = null;
  }

  setFadeScale(scale: number, layers: MixLayer[]) {
    this.fadeToken++;
    this.fadeScale = clamp01(scale);
    this.applyVolumes(layers);
  }

  async fadeTo(targetScale: number, durationMs: number, layers: MixLayer[]): Promise<boolean> {
    const token = ++this.fadeToken;
    const from = this.fadeScale;
    const to = clamp01(targetScale);
    if (durationMs <= 0) {
      this.fadeScale = to;
      this.applyVolumes(layers);
      return true;
    }

    const start = Date.now();
    while (this.fadeToken === token) {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / durationMs);
      this.fadeScale = from + (to - from) * t;
      this.applyVolumes(layers);
      if (t >= 1) break;
      await new Promise(resolve => setTimeout(resolve, 40));
    }

    if (this.fadeToken !== token) return false;
    this.fadeScale = to;
    this.applyVolumes(layers);
    return true;
  }

  async teardown() {
    this.fadeToken++;
    this.stopPreview();
    this.stopScheduler();
    this.detachLead();
    for (const deck of this.decks.values()) {
      for (const player of deck.players) {
        player.clearLockScreenControls();
        player.pause();
        player.remove();
      }
    }
    this.decks.clear();
    this.fadeScale = 1;
    this.expectedPlaying = false;
    this.leadSynced = false;
  }

  get activePlayerCount() { return this.decks.size; }
  get currentPreviewSoundId() { return this.previewSoundId; }
}

export const engine = new MurmurfieldAudioEngine();
