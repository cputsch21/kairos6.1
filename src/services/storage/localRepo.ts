import { getDb } from './indexedDb';
import { v4 as uuidv4 } from 'uuid';
import type {
  NoteRecord,
  TaskRecord,
  TagRecord,
  NoteTagRecord,
  EthosRecord,
  SettingsRecord,
  UserProfileRecord,
  PendingQueueRecord,
  SyncStatus,
} from '@/shared/persistence/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';

// Utility to timestamp records
const nowIso = () => new Date().toISOString();

// Notes
export async function getNotesByDate(userId: string, date: string): Promise<NoteRecord[]> {
  console.log('LocalRepo: Getting notes by date:', { userId, date });
  try {
    const db = await getDb();
    console.log('LocalRepo: Database connection established');
    const tx = db.transaction('notes');
    console.log('LocalRepo: Transaction created');
    const index = tx.store.index('date');
    console.log('LocalRepo: Date index accessed');
    const all = await index.getAll(date);
    console.log('LocalRepo: Retrieved all notes for date:', all);
    const filtered = all.filter((n) => n.userId === userId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    console.log('LocalRepo: Filtered and sorted notes:', filtered);
    return filtered;
  } catch (error) {
    console.error('LocalRepo: Error getting notes by date:', error);
    throw error;
  }
}

export async function getNote(id: string): Promise<NoteRecord | undefined> {
  const db = await getDb();
  return db.get('notes', id);
}

export async function putNote(note: NoteRecord): Promise<void> {
  const db = await getDb();
  const record: NoteRecord = {
    ...note,
    updatedAt: nowIso(),
  };
  await db.put('notes', record);
}

export async function createNoteRecord(userId: string, date: string): Promise<NoteRecord> {
  console.log('LocalRepo: Creating note record:', { userId, date });
  const record: NoteRecord = {
    id: uuidv4(),
    userId,
    syncStatus: 'pending',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    date,
    title: 'Untitled Note',
    content: '',
  };
  await putNote(record);
  // Mark local success as synced for T1
  record.syncStatus = 'synced';
  await putNote(record);
  console.log('LocalRepo: Note record created:', record);
  return record;
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('notes', id);
}

// Tasks (stubs)
export async function listTasks(userId: string): Promise<TaskRecord[]> {
  const db = await getDb();
  const index = db.transaction('tasks').store.index('userId');
  const all = await index.getAll(userId);
  return all;
}

export async function listTasksByNote(noteId: string): Promise<TaskRecord[]> {
  const db = await getDb();
  const index = db.transaction('tasks').store.index('noteId');
  return index.getAll(noteId);
}

export async function putTask(task: TaskRecord): Promise<void> {
  const db = await getDb();
  await db.put('tasks', { ...task, updatedAt: nowIso() });
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('tasks', id);
}

// Tags (stubs)
export async function getOrCreateTag(userId: string, name: string): Promise<TagRecord> {
  const db = await getDb();
  const name_lc = name.toLowerCase();
  const all = await db.getAllFromIndex('tags', 'name_lc', name_lc);
  const existing = all.find((t) => t.userId === userId);
  if (existing) return existing;
  const newTag: TagRecord = {
    id: uuidv4(),
    userId,
    name,
    name_lc,
    syncStatus: 'pending',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await db.put('tags', newTag);
  newTag.syncStatus = 'synced';
  await db.put('tags', newTag);
  return newTag;
}

export async function linkTag(userId: string, noteId: string, tagId: string): Promise<void> {
  const db = await getDb();
  const rec: NoteTagRecord = {
    id: uuidv4(),
    userId,
    noteId,
    tagId,
    syncStatus: 'pending',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await db.put('note_tags', rec);
  rec.syncStatus = 'synced';
  await db.put('note_tags', rec);
}

export async function unlinkTag(noteId: string, tagId: string): Promise<void> {
  const db = await getDb();
  const all = await db.getAll('note_tags');
  const toDelete = all.find((nt) => nt.noteId === noteId && nt.tagId === tagId);
  if (toDelete) await db.delete('note_tags', toDelete.id);
}

export async function listTagsForNote(noteId: string): Promise<TagRecord[]> {
  const db = await getDb();
  const noteTags = (await db.getAllFromIndex('note_tags', 'noteId', noteId)) as NoteTagRecord[];
  const tagIds = new Set(noteTags.map((nt) => nt.tagId));
  const tags = await db.getAll('tags');
  return tags.filter((t) => tagIds.has(t.id));
}

export async function dedupeTagNames(userId: string): Promise<void> {
  const db = await getDb();
  const all = (await db.getAll('tags')) as TagRecord[];
  const map = new Map<string, TagRecord>();
  for (const tag of all.filter((t) => t.userId === userId)) {
    const key = tag.name_lc;
    if (!map.has(key)) {
      map.set(key, tag);
    } else {
      // Remove duplicate tag records by name_lc
      await db.delete('tags', tag.id);
    }
  }
}

// Ethos (stubs)
export async function getEthos(userId: string): Promise<EthosRecord | undefined> {
  const db = await getDb();
  return db.get('ethos', userId);
}

export async function putEthos(record: EthosRecord): Promise<void> {
  const db = await getDb();
  await db.put('ethos', { ...record, updatedAt: nowIso() });
}

// Settings/UserProfile (stubs)
export async function getSettings(userId: string): Promise<SettingsRecord | undefined> {
  const db = await getDb();
  return db.get('settings', userId);
}

export async function putSettings(record: SettingsRecord): Promise<void> {
  const db = await getDb();
  await db.put('settings', { ...record, updatedAt: nowIso() });
}

export async function getUserProfile(userId: string): Promise<UserProfileRecord | undefined> {
  const db = await getDb();
  return db.get('user_profile', userId);
}

export async function putUserProfile(record: UserProfileRecord): Promise<void> {
  const db = await getDb();
  await db.put('user_profile', { ...record, updatedAt: nowIso() });
}

// Queue (stubs for future sync)
export async function enqueue(rec: PendingQueueRecord): Promise<void> {
  const db = await getDb();
  await db.put('pendingQueue', rec);
}

export async function listPending(): Promise<PendingQueueRecord[]> {
  const db = await getDb();
  return db.getAll('pendingQueue');
}

export async function clearPending(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('pendingQueue', id);
}

// Bulk queries for auth/migration flows
export async function getAllNotes(userId: string): Promise<NoteRecord[]> {
  const db = await getDb();
  const index = db.transaction('notes').store.index('userId');
  return index.getAll(userId);
}

export async function getAllTasks(userId: string): Promise<TaskRecord[]> {
  const db = await getDb();
  const index = db.transaction('tasks').store.index('userId');
  return index.getAll(userId);
}

export async function getAllTags(userId: string): Promise<TagRecord[]> {
  const db = await getDb();
  const index = db.transaction('tags').store.index('userId');
  return index.getAll(userId);
}

// Migration: reassign anonymous local records to authenticated user
export async function migrateAnonymousDataToUser(newUserId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['notes','tasks','tags','note_tags','ethos','settings','user_profile'], 'readwrite');

  // Simple helper to re-key userId on a store where userId is a field
  async function rekeyStore(storeName: 'notes' | 'tasks' | 'tags' | 'note_tags') {
    const store = tx.objectStore(storeName);
    const idx = store.index('userId');
    const anon = await idx.getAll(ANONYMOUS_USER_ID);
    for (const rec of anon as any[]) {
      rec.userId = newUserId;
      rec.updatedAt = new Date().toISOString();
      await store.put(rec);
    }
  }

  await rekeyStore('notes');
  await rekeyStore('tasks');
  await rekeyStore('tags');
  await rekeyStore('note_tags');

  // Singletons keyed by userId
  for (const singleton of ['ethos','settings','user_profile'] as const) {
    const store = tx.objectStore(singleton);
    const anon = await store.get(ANONYMOUS_USER_ID as any);
    if (anon) {
      const existing = await store.get(newUserId as any);
      if (!existing) {
        const copy = { ...anon, userId: newUserId, updatedAt: new Date().toISOString() };
        await store.put(copy as any);
      }
      await store.delete(ANONYMOUS_USER_ID as any);
    }
  }

  await tx.done;
}


