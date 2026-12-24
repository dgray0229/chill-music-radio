import { AppState } from 'react-native';
import { create } from 'zustand';
import { useMixerStore } from '@/src/store/useMixerStore';

interface TimerState {
  endsAt: number | null;
  remainingMs: number | null;
  isOpen: boolean;
  start: (minutes: number) => void;
  extend: (minutes: number) => void;
  cancel: () => void;
  reconcile: () => void;
  setOpen: (open: boolean) => void;
}

let interval: ReturnType<typeof setInterval> | null = null;
let appStateSub: { remove: () => void } | null = null;

function stopInterval() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}

export const useSleepTimer = create<TimerState>((set, get) => ({
  endsAt: null,
  remainingMs: null,
  isOpen: false,

  start: minutes => {
    stopInterval();
    const endsAt = Date.now() + minutes * 60_000;
    set({ endsAt, remainingMs: minutes * 60_000, isOpen: false });
    interval = setInterval(() => {
      get().reconcile();
    }, 1000);
  },

  extend: minutes => {
    const currentEndsAt = get().endsAt;
    if (!currentEndsAt) {
      get().start(minutes);
      return;
    }
    const base = Math.max(currentEndsAt, Date.now());
    const endsAt = base + minutes * 60_000;
    set({ endsAt, remainingMs: Math.max(0, endsAt - Date.now()) });
    if (!interval) {
      interval = setInterval(() => {
        get().reconcile();
      }, 1000);
    }
  },

  reconcile: () => {
    const endsAt = get().endsAt;
    if (!endsAt) return;
    const remainingMs = Math.max(0, endsAt - Date.now());
    set({ remainingMs });
    if (remainingMs === 0) {
      stopInterval();
      set({ endsAt: null, remainingMs: null });
      void useMixerStore.getState().fadeOutAndPause();
    }
  },

  cancel: () => {
    stopInterval();
    set({ endsAt: null, remainingMs: null, isOpen: false });
  },

  setOpen: isOpen => set({ isOpen }),
}));

if (!appStateSub) {
  appStateSub = AppState.addEventListener('change', nextState => {
    if (nextState === 'active') {
      useSleepTimer.getState().reconcile();
    }
  });
}

export default useSleepTimer;
