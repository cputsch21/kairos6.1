/**
 * Notes Store - Zustand store for managing note state
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Note, NoteStore, getTodayString, generateNoteTitle } from '@/shared/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';
import { useAuthStore } from '@/stores/useAuthStore';
import { getNotesByDate, createNoteRecord, putNote as repoPutNote, deleteNote as repoDeleteNote, listTagsForNote, getOrCreateTag, linkTag, unlinkTag } from '@/services/storage/localRepo';
import { debounce } from '@/utils/debounce';
import { queueCreateNote, queueUpsertNote, queueDeleteNote } from '@/services/sync/syncQueue';
import { syncManager } from '@/services/sync/syncManager';

interface NotesStore extends NoteStore {
  // Actions
  hydrate: (date?: string) => Promise<void>;
  loadNotesForDate: (date: string) => Promise<void>;
  createNote: () => void;
  updateNote: (id: string, content: string) => void;
  updateNoteTags: (id: string, tags: string[]) => void;
  setCurrentNote: (id: string) => void;
  navigateToPrevious: () => void;
  navigateToNext: () => void;
  getCurrentNote: () => Note | null;
  getNotesForToday: () => Note[];
  getCurrentNoteIndex: () => number;
  hasMultipleNotes: () => boolean;
  deleteNote: (id: string) => void;
}

export const useNotesStore = create<NotesStore>((set, get) => ({
  // State
  notes: [],
  currentNoteId: null,
  isLoading: false,
  error: null,

  // Actions
  hydrate: async (date?: string) => {
    // Check if we're on the client side
    if (typeof window === 'undefined') {
      console.log('NotesStore: Skipping hydration on server side');
      return;
    }
    
    console.log('NotesStore: Starting hydration with date:', date);
    const targetDate = date || getTodayString();
    set({ isLoading: true });
    try {
      console.log('NotesStore: Getting notes by date:', targetDate);
      const userId = useAuthStore.getState().getUserId();
      const noteRecords = await getNotesByDate(userId, targetDate);
      console.log('NotesStore: Retrieved note records:', noteRecords);
      
      // Resolve tags per note
      const notes: Note[] = await Promise.all(
        noteRecords.map(async (nr) => {
          const tagRecords = await listTagsForNote(nr.id);
          return {
            id: nr.id,
            userId: nr.userId,
            content: nr.content,
            date: nr.date,
            title: nr.title,
            tags: tagRecords.map((t) => t.name),
            syncStatus: nr.syncStatus,
            createdAt: nr.createdAt,
            updatedAt: nr.updatedAt,
          } as Note;
        })
      );
      console.log('NotesStore: Processed notes with tags:', notes);
      set({ notes, isLoading: false, error: null, currentNoteId: notes[0]?.id ?? null });
      console.log('NotesStore: Hydration complete');
    } catch (e: any) {
      console.error('NotesStore: Hydration error:', e);
      set({ isLoading: false, error: e?.message || 'Failed to hydrate notes' });
    }
  },

  loadNotesForDate: async (date: string) => {
    await get().hydrate(date);
  },

  createNote: () => {
    // Check if we're on the client side
    if (typeof window === 'undefined') {
      console.log('NotesStore: Skipping note creation on server side');
      return;
    }
    
    console.log('NotesStore: Creating new note');
    const today = getTodayString();
    const userId = useAuthStore.getState().getUserId();
    // Create in IDB first
    void (async () => {
      const record = await createNoteRecord(userId, today);
      const newNote: Note = {
        id: record.id,
        userId: record.userId,
        content: record.content,
        date: record.date,
        title: record.title,
        tags: [],
        syncStatus: record.syncStatus,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      };
      set((state) => ({
        notes: [...state.notes, newNote],
        currentNoteId: newNote.id,
        error: null,
      }));
      // Queue for sync (create)
      await queueCreateNote(userId, newNote.id);
      syncManager.start();
      console.log('NotesStore: New note created:', newNote);
    })();
  },

  updateNote: (id: string, content: string) => {
    set((state) => ({
      notes: state.notes.map((note) =>
        note.id === id
          ? {
              ...note,
              content,
              title: generateNoteTitle(content),
              updatedAt: new Date().toISOString(),
            }
          : note
      ),
    }));

    // Debounced write-through to IDB and schedule sync
    debouncedSaveNote(id, get);
    const userId = useAuthStore.getState().getUserId();
    void queueUpsertNote(userId, id);
    syncManager.start();
  },

  updateNoteTags: (id: string, tags: string[]) => {
    set((state) => ({
      notes: state.notes.map((note) =>
        note.id === id
          ? {
              ...note,
              tags,
              updatedAt: new Date().toISOString(),
            }
          : note
      ),
    }));

    // Persist tag changes to IDB (simplistic replace strategy)
    void (async () => {
      const state = get();
      const note = state.notes.find((n) => n.id === id);
      if (!note) return;

      // Fetch current linked tag names
      const currentTags = await listTagsForNote(id);
      const currentNames = new Set(currentTags.map((t) => t.name));
      const nextNames = new Set(tags);

      // Unlink removed
      for (const name of currentNames) {
        if (!nextNames.has(name)) {
          const tagRec = currentTags.find((t) => t.name === name);
          if (tagRec) await unlinkTag(id, tagRec.id);
        }
      }
      // Link added
      for (const name of nextNames) {
        if (!currentNames.has(name)) {
          const tagRec = await getOrCreateTag(ANONYMOUS_USER_ID, name);
          await linkTag(ANONYMOUS_USER_ID, id, tagRec.id);
        }
      }
    })();
  },

  setCurrentNote: (id: string) => {
    set({ currentNoteId: id });
  },

  navigateToPrevious: () => {
    const state = get();
    const currentIndex = state.getCurrentNoteIndex();
    
    if (currentIndex > 0) {
      const todayNotes = state.getNotesForToday();
      const previousNote = todayNotes[currentIndex - 1];
      set({ currentNoteId: previousNote.id });
    }
  },

  navigateToNext: () => {
    const state = get();
    const currentIndex = state.getCurrentNoteIndex();
    const todayNotes = state.getNotesForToday();
    
    if (currentIndex < todayNotes.length - 1) {
      const nextNote = todayNotes[currentIndex + 1];
      set({ currentNoteId: nextNote.id });
    }
  },

  getCurrentNote: () => {
    const state = get();
    return state.notes.find((note) => note.id === state.currentNoteId) || null;
  },

  getNotesForToday: () => {
    const state = get();
    const today = getTodayString();
    return state.notes.filter((note) => note.date === today);
  },

  getCurrentNoteIndex: () => {
    const state = get();
    const todayNotes = state.getNotesForToday();
    return todayNotes.findIndex((note) => note.id === state.currentNoteId);
  },

  hasMultipleNotes: () => {
    const state = get();
    return state.getNotesForToday().length > 1;
  },

  deleteNote: (id: string) => {
    void (async () => {
      await repoDeleteNote(id);
      const userId = useAuthStore.getState().getUserId();
      await queueDeleteNote(userId, id);
      syncManager.start();
      set((state) => {
        const updatedNotes = state.notes.filter((note) => note.id !== id);
        const todayNotes = updatedNotes.filter((note) => note.date === getTodayString());
        return {
          notes: updatedNotes,
          currentNoteId: todayNotes.length > 0 ? todayNotes[0].id : null,
        };
      });
    })();
  },
}));

// Debounced saver map per note
const debouncers = new Map<string, ReturnType<typeof debounce>>();

function debouncedSaveNote(id: string, get: () => NotesStore) {
  if (!debouncers.has(id)) {
    const fn = debounce(async () => {
      const state = get();
      const note = state.notes.find((n) => n.id === id);
      if (!note) return;
      // Write-through to IDB, mark as synced on success
      await repoPutNote({
        id: note.id,
        userId: note.userId || ANONYMOUS_USER_ID,
        content: note.content,
        date: note.date,
        title: note.title,
        syncStatus: 'synced',
        createdAt: note.createdAt,
        updatedAt: new Date().toISOString(),
      });
    }, 800);
    // Store the debounced function
    debouncers.set(id, fn);
  }
  const saved = debouncers.get(id);
  if (saved) saved();
}
