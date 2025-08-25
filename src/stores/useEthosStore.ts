import { create } from 'zustand';
import type { EthosRecord } from '@/shared/persistence/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';
import { getEthos, putEthos } from '@/services/storage/localRepo';
import { useAuthStore } from '@/stores/useAuthStore';
import { queueUpsertEthos } from '@/services/sync/syncQueue';
import { debounce } from '@/utils/debounce';

interface EthosStoreState {
  ethos: EthosRecord | null;
  isLoading: boolean;
  error: string | null;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';

  hydrate: () => Promise<void>;
  save: (content: string) => Promise<void>;
  updateContent: (content: string) => void;
}

export const useEthosStore = create<EthosStoreState>((set, get) => ({
  ethos: null,
  isLoading: false,
  error: null,
  syncStatus: 'idle',

  hydrate: async () => {
    // Check if we're on the client side
    if (typeof window === 'undefined') {
      set({ isLoading: false });
      return;
    }
    
    set({ isLoading: true });
    try {
      const userId = useAuthStore.getState().getUserId();
      const rec = await getEthos(userId);
      set({ ethos: rec || null, isLoading: false, error: null });
    } catch (e: any) {
      set({ isLoading: false, error: e?.message || 'Failed to load ethos' });
    }
  },

  save: async (content: string) => {
    // Check if we're on the client side
    if (typeof window === 'undefined') return;
    
    const userId = useAuthStore.getState().getUserId();
    const now = new Date().toISOString();
    
    const rec: EthosRecord = {
      userId,
      content,
      createdAt: get().ethos?.createdAt || now,
      updatedAt: now,
      syncStatus: 'pending',
    };
    
    try {
      set({ syncStatus: 'saving' });
      await putEthos(rec);
      set({ ethos: rec, syncStatus: 'saved' });
      
      // Queue for sync
      await queueUpsertEthos(userId);
      
      // Reset sync status after a delay
      setTimeout(() => {
        set({ syncStatus: 'idle' });
      }, 2000);
    } catch (e: any) {
      set({ syncStatus: 'error', error: e?.message || 'Failed to save ethos' });
    }
  },

  updateContent: debounce(async (content: string) => {
    await get().save(content);
  }, 1000),
}));


