"use client";

import { supabase } from '@/services/supabase/client';

export type ServerTag = {
  id: string;
  user_id: string;
  name: string;
  name_lc: string;
  usage_count: number;
  created_at: string;
  updated_at: string;
};

export async function getOrCreateTagServer(userId: string, name: string): Promise<ServerTag> {
  const name_lc = name.toLowerCase();
  const { data: existing, error: selErr } = await supabase
    .from('tags')
    .select('*')
    .eq('user_id', userId)
    .eq('name_lc', name_lc)
    .maybeSingle();
  if (selErr && selErr.code !== 'PGRST116') throw selErr;
  if (existing) return existing as ServerTag;

  const { data, error } = await supabase
    .from('tags')
    .insert({ user_id: userId, name, name_lc })
    .select('*')
    .single();
  if (error) throw error;
  return data as ServerTag;
}

export async function linkTagToNote(noteId: string, tagId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('note_tags').insert({ id: null, note_id: noteId, tag_id: tagId, user_id: userId });
  if (error && error.code !== '23505') throw error; // ignore unique violation
}

export async function unlinkTagFromNote(noteId: string, tagId: string): Promise<void> {
  const { error } = await supabase.from('note_tags').delete().match({ note_id: noteId, tag_id: tagId });
  if (error) throw error;
}

export async function listTagsForNoteServer(noteId: string): Promise<ServerTag[]> {
  const { data, error } = await supabase
    .from('note_tags')
    .select('tags:*')
    .eq('note_id', noteId);
  if (error) throw error;
  return (data ?? []).map((row: any) => row.tags as ServerTag);
}

export function subscribeTags(userId: string, onTag: (tag: ServerTag) => void) {
  const ch = supabase
    .channel(`tags-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tags', filter: `user_id=eq.${userId}` }, (p) => {
      onTag(p.new as ServerTag);
    })
    .subscribe();
  return () => supabase.removeChannel(ch);
}



