import { create } from 'zustand';
import type { EthosRecord } from '@/shared/persistence/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';
import { getEthos, putEthos } from '@/services/storage/localRepo';

interface EthosStoreState {
  ethos: EthosRecord | null;
  isLoading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  save: (content: string) => Promise<void>;
}

export const useEthosStore = create<EthosStoreState>((set, get) => ({
  ethos: null,
  isLoading: false,
  error: null,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const rec = await getEthos(ANONYMOUS_USER_ID);
      set({ ethos: rec || null, isLoading: false, error: null });
    } catch (e: any) {
      set({ isLoading: false, error: e?.message || 'Failed to load ethos' });
    }
  },

  save: async (content: string) => {
    const rec: EthosRecord = {
      userId: ANONYMOUS_USER_ID,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncStatus: 'synced',
    };
    await putEthos(rec);
    set({ ethos: rec });
  },
}));


