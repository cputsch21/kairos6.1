"use client";

import { supabase } from '@/services/supabase/client';

export type ServerNote = {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export async function fetchNotesSince(userId: string, sinceIso?: string): Promise<ServerNote[]> {
  let query = supabase.from('notes').select('*').eq('user_id', userId).order('updated_at', { ascending: true });
  if (sinceIso) query = query.gte('updated_at', sinceIso);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ServerNote[];
}

export async function fetchNoteById(id: string): Promise<ServerNote | null> {
  const { data, error } = await supabase.from('notes').select('*').eq('id', id).maybeSingle();
  if (error && error.code !== 'PGRST116') throw error; // not found OK
  return (data as ServerNote) || null;
}

export type UpsertResult = { note: ServerNote; replacedId?: { tempId: string; newId: string } };

export async function upsertNoteServer(
  input: Partial<ServerNote> & { user_id: string; date: string; content: string; title: string; id?: string },
): Promise<UpsertResult> {
  // If id starts with temp_, insert without id to let server assign, return new id
  if (input.id && input.id.startsWith('temp_')) {
    const toInsert = { ...input };
    delete (toInsert as any).id;
    const { data, error } = await supabase.from('notes').insert(toInsert).select('*').single();
    if (error) throw error;
    return { note: data as ServerNote, replacedId: { tempId: input.id, newId: (data as any).id } };
  }

  // Upsert with ON CONFLICT id. supabase-js upsert updates blindly; we'll protect in calling code by checking timestamps/content first
  const { data, error } = await supabase
    .from('notes')
    .upsert(input, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw error;
  return { note: data as ServerNote };
}

export async function deleteNoteServer(id: string): Promise<void> {
  const { error } = await supabase.from('notes').delete().eq('id', id);
  if (error) throw error;
}

export function subscribeNotes(userId: string, onEvent: (e: { type: 'INSERT' | 'UPDATE' | 'DELETE'; row: ServerNote }) => void) {
  const channel = supabase
    .channel(`notes-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notes', filter: `user_id=eq.${userId}` }, (payload) => {
      onEvent({ type: payload.eventType as any, row: payload.new as ServerNote });
    })
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}



