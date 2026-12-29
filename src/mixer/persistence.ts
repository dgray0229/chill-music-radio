import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import type { SoundMix } from '@/src/sounds/types';

const DB_NAME = 'murmurfield.db';
const WEB_MIXES = 'murmurfield.saved-mixes.v1';
const WEB_ACTIVE = 'murmurfield.active-mix.v1';
const WEB_SETTINGS = 'murmurfield.settings.v1';
const WEB_ONBOARDING = 'murmurfield.onboarding.v1';
let initialized = false;

export interface AppSettings {
  mixWithOthers: boolean;
  masterVolume: number;
}

export interface OnboardingState {
  hasPlayed: boolean;
  mixHintDismissed: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  mixWithOthers: false,
  masterVolume: 0.72,
};

const DEFAULT_ONBOARDING: OnboardingState = {
  hasPlayed: false,
  mixHintDismissed: false,
};

function database() {
  const db = SQLite.openDatabaseSync(DB_NAME);
  if (!initialized) {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS saved_mixes (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        layers_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS app_state (
        key TEXT PRIMARY KEY NOT NULL,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      PRAGMA user_version = 1;
    `);
    initialized = true;
  }
  return db;
}

const isWeb = Platform.OS === 'web';

export function loadSavedMixes(): SoundMix[] {
  if (isWeb) {
    try { return JSON.parse(localStorage.getItem(WEB_MIXES) ?? '[]'); } catch { return []; }
  }
  return database().getAllSync<{ id: string; name: string; layers_json: string; created_at: string; updated_at: string }>(
    'SELECT * FROM saved_mixes ORDER BY updated_at DESC'
  ).map(row => ({ id: row.id, name: row.name, layers: JSON.parse(row.layers_json), createdAt: row.created_at, updatedAt: row.updated_at }));
}

export function persistSavedMixes(mixes: SoundMix[]) {
  if (isWeb) {
    localStorage.setItem(WEB_MIXES, JSON.stringify(mixes));
    return;
  }
  const db = database();
  db.withTransactionSync(() => {
    db.execSync('DELETE FROM saved_mixes');
    for (const mix of mixes) {
      db.runSync('INSERT INTO saved_mixes (id, name, layers_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', mix.id, mix.name, JSON.stringify(mix.layers), mix.createdAt, mix.updatedAt);
    }
  });
}

export type ActiveMixState = Pick<SoundMix, 'name' | 'layers'> & {
  activeMixId?: string | null;
};

export function loadActiveMix(): ActiveMixState | null {
  if (isWeb) {
    try { return JSON.parse(localStorage.getItem(WEB_ACTIVE) ?? 'null'); } catch { return null; }
  }
  const row = database().getFirstSync<{ value_json: string }>('SELECT value_json FROM app_state WHERE key = ?', 'active_mix');
  try { return row ? JSON.parse(row.value_json) : null; } catch { return null; }
}

export function persistActiveMix(mix: ActiveMixState) {
  if (isWeb) {
    localStorage.setItem(WEB_ACTIVE, JSON.stringify(mix));
    return;
  }
  const now = new Date().toISOString();
  database().runSync(
    'INSERT INTO app_state (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
    'active_mix', JSON.stringify(mix), now
  );
}

export function loadAppSettings(): AppSettings {
  let raw: Partial<AppSettings> | null = null;
  if (isWeb) {
    try { raw = JSON.parse(localStorage.getItem(WEB_SETTINGS) ?? 'null'); } catch { raw = null; }
  } else {
    const row = database().getFirstSync<{ value_json: string }>('SELECT value_json FROM app_state WHERE key = ?', 'settings');
    try { raw = row ? JSON.parse(row.value_json) : null; } catch { raw = null; }
  }
  return {
    mixWithOthers: typeof raw?.mixWithOthers === 'boolean' ? raw.mixWithOthers : DEFAULT_SETTINGS.mixWithOthers,
    masterVolume: typeof raw?.masterVolume === 'number' ? Math.max(0, Math.min(1, raw.masterVolume)) : DEFAULT_SETTINGS.masterVolume,
  };
}

export function persistAppSettings(settings: AppSettings) {
  if (isWeb) {
    localStorage.setItem(WEB_SETTINGS, JSON.stringify(settings));
    return;
  }
  const now = new Date().toISOString();
  database().runSync(
    'INSERT INTO app_state (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
    'settings', JSON.stringify(settings), now
  );
}

export function loadOnboarding(): OnboardingState | null {
  let raw: Partial<OnboardingState> | null = null;
  if (isWeb) {
    try { raw = JSON.parse(localStorage.getItem(WEB_ONBOARDING) ?? 'null'); } catch { raw = null; }
  } else {
    const row = database().getFirstSync<{ value_json: string }>('SELECT value_json FROM app_state WHERE key = ?', 'onboarding');
    try { raw = row ? JSON.parse(row.value_json) : null; } catch { raw = null; }
  }
  if (!raw) return null;
  return {
    hasPlayed: typeof raw.hasPlayed === 'boolean' ? raw.hasPlayed : DEFAULT_ONBOARDING.hasPlayed,
    mixHintDismissed: typeof raw.mixHintDismissed === 'boolean' ? raw.mixHintDismissed : DEFAULT_ONBOARDING.mixHintDismissed,
  };
}

export function persistOnboarding(state: OnboardingState) {
  try {
    if (isWeb) {
      localStorage.setItem(WEB_ONBOARDING, JSON.stringify(state));
      return;
    }
    const now = new Date().toISOString();
    database().runSync(
      'INSERT INTO app_state (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
      'onboarding', JSON.stringify(state), now
    );
  } catch (error) {
    console.warn('[Murmurfield] Could not persist onboarding state', error);
  }
}

export { DEFAULT_ONBOARDING };

