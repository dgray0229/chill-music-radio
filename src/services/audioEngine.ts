import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { MixLayer } from '@/src/sounds/types';
import { findSound } from '@/src/sounds/registry';

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const DEFAULT_LOCK_TITLE = 'Current soundscape';
const LOCK_ARTIST = 'Murmurfield';
const LOCK_ALBUM = 'Offline ambient mixer';

class MurmurfieldAudioEngine {
  private players = new Map<string, AudioPlayer>();
  private masterVolume = 1;
  private fadeScale = 1;
  private fadeToken = 0;
  private mixWithOthers = false;
  private configured = false;
  private leadId: string | null = null;
  private leadSub: { remove: () => void } | null = null;
  private expectedPlaying = false;
  private leadSynced = false;
  private syncing = false;
  private mixTitle = DEFAULT_LOCK_TITLE;
  private onExternalPlaybackChange: ((playing: boolean) => void) | null = null;

  setPlaybackChangeListener(cb: (playing: boolean) => void) {
    this.onExternalPlaybackChange = cb;
  }

  updateMixTitle(title: string) {
    this.mixTitle = title.trim() || DEFAULT_LOCK_TITLE;
    if (!this.leadId) return;
    const lead = this.players.get(this.leadId);
    lead?.updateLockScreenMetadata({
      title: this.mixTitle,
      artist: LOCK_ARTIST,
      albumTitle: LOCK_ALBUM,
    });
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

  private detachLead() {
    this.leadSub?.remove();
    this.leadSub = null;
    if (this.leadId) {
      this.players.get(this.leadId)?.clearLockScreenControls();
      this.leadId = null;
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

      for (const [id, player] of this.players) {
        if (!ids.has(id)) {
          if (id === this.leadId) {
            this.detachLead();
          }
          player.pause();
          player.remove();
          this.players.delete(id);
        }
      }

      for (const layer of enabled) {
        const sound = findSound(layer.soundId);
        if (!sound) continue;
        try {
          let player = this.players.get(layer.soundId);
          if (!player) {
            player = createAudioPlayer(sound.asset, {
              keepAudioSessionActive: true,
              updateInterval: 500,
              allowsExternalPlayback: false,
            });
            player.loop = true;
            this.players.set(layer.soundId, player);
          }
          player.volume = clamp01(layer.volume * this.masterVolume * this.fadeScale);
          if (shouldPlay && !player.playing) player.play();
          if (!shouldPlay && player.playing) player.pause();
        } catch (error) {
          console.warn(`[Murmurfield] Could not load ${layer.soundId}`, error);
          const failed = this.players.get(layer.soundId);
          if (layer.soundId === this.leadId) {
            this.detachLead();
          }
          failed?.remove();
          this.players.delete(layer.soundId);
        }
      }

      const firstEntry = this.players.entries().next().value as [string, AudioPlayer] | undefined;
      if (!firstEntry) {
        this.detachLead();
      } else {
        const [firstId, firstPlayer] = firstEntry;
        if (firstId !== this.leadId) {
          this.detachLead();
          this.leadId = firstId;
          this.leadSynced = false;
          this.leadSub = firstPlayer.addListener('playbackStatusUpdate', status => {
            if (this.syncing || !status.isLoaded) return;
            if (!this.leadSynced) {
              if (status.playing === this.expectedPlaying) {
                this.leadSynced = true;
              }
              return;
            }
            if (status.playing !== this.expectedPlaying) {
              this.expectedPlaying = status.playing;
              for (const [otherId, otherPlayer] of this.players) {
                if (otherId === this.leadId) continue;
                if (status.playing && !otherPlayer.playing) otherPlayer.play();
                if (!status.playing && otherPlayer.playing) otherPlayer.pause();
              }
              this.onExternalPlaybackChange?.(status.playing);
            }
          });
        }
        if (shouldPlay) {
          firstPlayer.setActiveForLockScreen(true, {
            title: this.mixTitle,
            artist: LOCK_ARTIST,
            albumTitle: LOCK_ALBUM,
          });
        } else {
          firstPlayer.updateLockScreenMetadata({
            title: this.mixTitle,
            artist: LOCK_ARTIST,
            albumTitle: LOCK_ALBUM,
          });
        }
      }
    } finally {
      this.syncing = false;
    }
  }

  applyVolumes(layers: MixLayer[]) {
    const scale = this.masterVolume * this.fadeScale;
    for (const layer of layers) {
      const player = this.players.get(layer.soundId);
      if (player) player.volume = clamp01(layer.volume * scale);
    }
  }

  setMasterVolume(value: number, layers: MixLayer[]) {
    this.masterVolume = clamp01(value);
    this.applyVolumes(layers);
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
    this.detachLead();
    for (const player of this.players.values()) {
      player.clearLockScreenControls();
      player.pause();
      player.remove();
    }
    this.players.clear();
    this.fadeScale = 1;
    this.expectedPlaying = false;
    this.leadSynced = false;
  }

  get activePlayerCount() { return this.players.size; }
}

export const engine = new MurmurfieldAudioEngine();
