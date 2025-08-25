"use client";

import { useAuthStore } from '@/stores/useAuthStore';
import { getPending, markSynced, queueUpsertNote, queueDeleteNote, queueUpsertEthos } from './syncQueue';
import { fetchNotesSince, upsertNoteServer, deleteNoteServer, subscribeNotes, ServerNote } from '@/services/supabase/notesApi';
import { fetchEthos, upsertEthosServer, subscribeEthos, ServerEthos } from '@/services/supabase/ethosApi';
import { useNotesStore } from '@/stores/useNotesStore';
import { useEthosStore } from '@/stores/useEthosStore';

type BackoffState = { delayMs: number };

const MIN_BACKOFF = 1000;
const MAX_BACKOFF = 30000;

function nextBackoff(curr: number): number {
  return Math.min(MAX_BACKOFF, Math.max(MIN_BACKOFF, Math.round(curr * 2)));
}

let unsubscribeRealtime: (() => void) | null = null;
let unsubscribeEthosRealtime: (() => void) | null = null;

export class SyncManager {
  private pushing = false;
  private pulling = false;
  private backoff: BackoffState = { delayMs: MIN_BACKOFF };
  private lastPulledAt: string | undefined;

  start() {
    const userId = useAuthStore.getState().getUserId();
    if (!userId || userId === 'anonymous') return;
    this.schedulePush();
    this.schedulePull();
    // Realtime
    if (unsubscribeRealtime) unsubscribeRealtime();
    unsubscribeRealtime = subscribeNotes(userId, (evt) => this.onRealtime(evt));
    // Ethos realtime
    if (unsubscribeEthosRealtime) unsubscribeEthosRealtime();
    unsubscribeEthosRealtime = subscribeEthos(userId, (evt) => this.onEthosRealtime(evt));
  }

  stop() {
    if (unsubscribeRealtime) unsubscribeRealtime();
    unsubscribeRealtime = null;
    if (unsubscribeEthosRealtime) unsubscribeEthosRealtime();
    unsubscribeEthosRealtime = null;
  }

  private schedulePush() {
    if (this.pushing) return;
    setTimeout(() => void this.pushLoop(), 0);
  }

  private schedulePull() {
    if (this.pulling) return;
    setTimeout(() => void this.pullLoop(), this.backoff.delayMs);
  }

  private async pushLoop() {
    this.pushing = true;
    try {
      const userId = useAuthStore.getState().getUserId();
      const pending = await getPending(userId);
      for (const op of pending) {
        if (op.entity === 'notes') {
          if (op.op === 'delete') {
            await deleteNoteServer(op.recordId);
            await markSynced(op.id);
          } else {
            const store = useNotesStore.getState();
            const note = store.notes.find((n) => n.id === op.recordId);
            if (!note) {
              await markSynced(op.id);
              continue;
            }
            // Guard against pushing empty content when server newer
            const server = await fetchNotesSince(userId, undefined);
            const currentServer = server.find((s) => s.id === note.id) || null;
            if (currentServer) {
              if (new Date(currentServer.updated_at).getTime() > new Date(note.updatedAt).getTime()) {
                // Server newer; skip push to prevent older overwrite
                await markSynced(op.id);
                continue;
              }
              if (!note.content || note.content.trim() === '') {
                // Never overwrite non-empty with empty
                await markSynced(op.id);
                continue;
              }
            }

            const { replacedId, note: saved } = await upsertNoteServer({
              id: note.id,
              user_id: userId,
              date: note.date,
              title: note.title,
              content: note.content,
            });
            if (replacedId) {
              // temp id reconciled
              useNotesStore.setState((s) => ({
                notes: s.notes.map((n) => (n.id === replacedId.tempId ? { ...n, id: replacedId.newId } : n)),
                currentNoteId: s.currentNoteId === replacedId.tempId ? replacedId.newId : s.currentNoteId,
              }));
            }
            await markSynced(op.id);
          }
        } else if (op.entity === 'ethos') {
          const store = useEthosStore.getState();
          const ethos = store.ethos;
          if (!ethos) {
            await markSynced(op.id);
            continue;
          }
          
          // Guard against pushing when server newer
          const server = await fetchEthos(userId);
          if (server) {
            if (new Date(server.updated_at).getTime() > new Date(ethos.updatedAt).getTime()) {
              // Server newer; skip push to prevent older overwrite
              await markSynced(op.id);
              continue;
            }
          }

          await upsertEthosServer({
            user_id: userId,
            content: ethos.content,
          });
          await markSynced(op.id);
        }
      }
      this.backoff.delayMs = MIN_BACKOFF;
    } catch (e) {
      this.backoff.delayMs = nextBackoff(this.backoff.delayMs);
    } finally {
      this.pushing = false;
      this.schedulePush();
    }
  }

  private async pullLoop() {
    this.pulling = true;
    try {
      const userId = useAuthStore.getState().getUserId();
      
      // Pull notes
      const updates = await fetchNotesSince(userId, this.lastPulledAt);
      if (updates.length > 0) {
        this.lastPulledAt = updates[updates.length - 1].updated_at;
        const store = useNotesStore.getState();
        for (const s of updates) {
          const local = store.notes.find((n) => n.id === s.id);
          if (!local) {
            // Add new note
            useNotesStore.setState((st) => ({
              notes: [
                ...st.notes,
                {
                  id: s.id,
                  userId: s.user_id,
                  date: s.date,
                  title: s.title,
                  content: s.content,
                  tags: [],
                  syncStatus: 'synced',
                  createdAt: s.created_at,
                  updatedAt: s.updated_at,
                },
              ],
            }));
          } else {
            // LWW merge, prevent empty overwrite
            if (new Date(s.updated_at).getTime() > new Date(local.updatedAt).getTime() && s.content.trim() !== '') {
              useNotesStore.setState((st) => ({
                notes: st.notes.map((n) => (n.id === s.id ? { ...n, title: s.title, content: s.content, updatedAt: s.updated_at, syncStatus: 'synced' } : n)),
              }));
            }
          }
        }
      }
      
      // Pull ethos
      const serverEthos = await fetchEthos(userId);
      if (serverEthos) {
        const store = useEthosStore.getState();
        const localEthos = store.ethos;
        
        if (!localEthos || new Date(serverEthos.updated_at).getTime() > new Date(localEthos.updatedAt).getTime()) {
          // Server is newer or no local ethos
          useEthosStore.setState({
            ethos: {
              userId: serverEthos.user_id,
              content: serverEthos.content,
              syncStatus: 'synced',
              createdAt: serverEthos.updated_at, // Use updated_at as created_at for ethos
              updatedAt: serverEthos.updated_at,
            },
          });
        }
      }
      
      this.backoff.delayMs = MIN_BACKOFF;
    } catch (e) {
      this.backoff.delayMs = nextBackoff(this.backoff.delayMs);
    } finally {
      this.pulling = false;
      this.schedulePull();
    }
  }

  private onRealtime(evt: { type: 'INSERT' | 'UPDATE' | 'DELETE'; row: ServerNote }) {
    const s = evt.row;
    const store = useNotesStore.getState();
    if (evt.type === 'DELETE') {
      useNotesStore.setState((st) => ({ notes: st.notes.filter((n) => n.id !== s.id) }));
      return;
    }
    const local = store.notes.find((n) => n.id === s.id);
    if (!local) {
      useNotesStore.setState((st) => ({
        notes: [
          ...st.notes,
          { id: s.id, userId: s.user_id, date: s.date, title: s.title, content: s.content, tags: [], syncStatus: 'synced', createdAt: s.created_at, updatedAt: s.updated_at },
        ],
      }));
      return;
    }
    if (new Date(s.updated_at).getTime() > new Date(local.updatedAt).getTime() && s.content.trim() !== '') {
      useNotesStore.setState((st) => ({
        notes: st.notes.map((n) => (n.id === s.id ? { ...n, title: s.title, content: s.content, updatedAt: s.updated_at, syncStatus: 'synced' } : n)),
      }));
    }
  }

  private onEthosRealtime(evt: { type: 'UPDATE'; row: ServerEthos }) {
    const s = evt.row;
    const store = useEthosStore.getState();
    const localEthos = store.ethos;
    
    if (!localEthos || new Date(s.updated_at).getTime() > new Date(localEthos.updatedAt).getTime()) {
      useEthosStore.setState({
        ethos: {
          userId: s.user_id,
          content: s.content,
          syncStatus: 'synced',
          createdAt: s.updated_at,
          updatedAt: s.updated_at,
        },
      });
    }
  }
}

export const syncManager = new SyncManager();



