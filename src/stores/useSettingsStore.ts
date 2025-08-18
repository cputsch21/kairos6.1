import { create } from 'zustand';
import type { SettingsRecord } from '@/shared/persistence/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';
import { getSettings, putSettings } from '@/services/storage/localRepo';

interface SettingsStoreState {
  settings: SettingsRecord | null;
  isLoading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  save: (patch: Partial<SettingsRecord>) => Promise<void>;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  settings: null,
  isLoading: false,
  error: null,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const rec = await getSettings(ANONYMOUS_USER_ID);
      set({ settings: rec || null, isLoading: false, error: null });
    } catch (e: any) {
      set({ isLoading: false, error: e?.message || 'Failed to load settings' });
    }
  },

  save: async (patch: Partial<SettingsRecord>) => {
    const current = get().settings || {
      userId: ANONYMOUS_USER_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncStatus: 'synced',
    } as SettingsRecord;
    const next: SettingsRecord = { ...current, ...patch, updatedAt: new Date().toISOString() };
    await putSettings(next);
    set({ settings: next });
  },
}));


