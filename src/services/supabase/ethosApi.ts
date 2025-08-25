"use client";

import { supabase } from '@/services/supabase/client';

export type ServerEthos = {
  user_id: string;
  content: string;
  updated_at: string;
};

export async function fetchEthos(userId: string): Promise<ServerEthos | null> {
  if (!supabase) return null;
  
  const { data, error } = await supabase
    .from('ethos')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
    
  if (error && error.code !== 'PGRST116') throw error; // not found OK
  return (data as ServerEthos) || null;
}

export async function upsertEthosServer(
  input: { user_id: string; content: string }
): Promise<ServerEthos> {
  if (!supabase) throw new Error('Supabase client not available');
  
  const { data, error } = await supabase
    .from('ethos')
    .upsert(input, { onConflict: 'user_id' })
    .select('*')
    .single();
    
  if (error) throw error;
  return data as ServerEthos;
}

export function subscribeEthos(userId: string, onEvent: (e: { type: 'UPDATE'; row: ServerEthos }) => void) {
  if (!supabase) return () => {};
  
  const channel = supabase
    .channel(`ethos-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethos', filter: `user_id=eq.${userId}` }, (payload: any) => {
      onEvent({ type: payload.eventType as any, row: payload.new as ServerEthos });
    })
    .subscribe();
    
  return () => {
    supabase.removeChannel(channel);
  };
}
