"use client";

import { create } from 'zustand';
import { supabase } from '@/services/supabase/client';
import { migrateAnonymousDataToUser } from '@/services/storage/localRepo';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';

type SessionUser = {
  id: string;
  email?: string | null;
};

type AuthState = {
  user: SessionUser | null;
  isLoading: boolean;
  error: string | null;
  // actions
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getUserId: () => string; // returns user id or ANONYMOUS_USER_ID
};

// The actual migration is implemented in localRepo, imported above.

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  error: null,

  init: async () => {
    // Only run on client side
    if (typeof window === 'undefined') {
      set({ isLoading: false });
      return;
    }
    
    set({ isLoading: true, error: null });
    
    if (!supabase) {
      set({ isLoading: false, error: 'Supabase client not available' });
      return;
    }
    
    try {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      set({
        user: session?.user ? { id: session.user.id, email: session.user.email } : null,
        isLoading: false,
      });

      // Subscribe to auth state changes
      supabase.auth.onAuthStateChange((_event, sess) => {
        set({ user: sess?.user ? { id: sess.user.id, email: sess.user.email } : null });
      });
    } catch (error) {
      set({ isLoading: false, error: 'Failed to initialize auth' });
    }
  },

  signIn: async (email: string, password: string) => {
    if (!supabase) {
      set({ error: 'Supabase client not available', isLoading: false });
      return;
    }
    
    set({ isLoading: true, error: null });
    try {
      const { error, data } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        set({ error: error.message, isLoading: false });
        return;
      }
      set({ user: data.user ? { id: data.user.id, email: data.user.email } : null, isLoading: false });
      if (data.user) await migrateAnonymousDataToUser(data.user.id);
    } catch (error) {
      set({ error: 'Failed to sign in', isLoading: false });
    }
  },

  signUp: async (email: string, password: string) => {
    if (!supabase) {
      set({ error: 'Supabase client not available', isLoading: false });
      return;
    }
    
    set({ isLoading: true, error: null });
    try {
      const { error, data } = await supabase.auth.signUp({ email, password });
      if (error) {
        set({ error: error.message, isLoading: false });
        return;
      }
      // Depending on email confirmation settings, user may be null until confirmed
      set({ user: data.user ? { id: data.user.id, email: data.user.email } : null, isLoading: false });
      if (data.user) await migrateAnonymousDataToUser(data.user.id);
    } catch (error) {
      set({ error: 'Failed to sign up', isLoading: false });
    }
  },

  signOut: async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (error) {
        console.error('Failed to sign out:', error);
      }
    }
    set({ user: null });
  },

  getUserId: () => {
    const user = get().user;
    return user?.id ?? ANONYMOUS_USER_ID;
  },
}));


