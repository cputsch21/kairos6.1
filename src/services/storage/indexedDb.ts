import { openDB, IDBPDatabase } from 'idb';
import type {
  NoteRecord,
  TaskRecord,
  TagRecord,
  NoteTagRecord,
  EthosRecord,
  SettingsRecord,
  UserProfileRecord,
  PendingQueueRecord,
} from '@/shared/persistence/types';

type KairosDB = {
  notes: NoteRecord;
  tasks: TaskRecord;
  tags: TagRecord;
  note_tags: NoteTagRecord;
  ethos: EthosRecord;
  settings: SettingsRecord;
  user_profile: UserProfileRecord;
  pendingQueue: PendingQueueRecord;
};

const DB_NAME = 'kairos/v1';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<KairosDB>> | null = null;

export async function getDb(): Promise<IDBPDatabase<KairosDB>> {
  // Check if we're on the client side
  if (typeof window === 'undefined') {
    throw new Error('IndexedDB is not available on the server side');
  }
  
  console.log('IndexedDB: Getting database connection');
  if (!dbPromise) {
    console.log('IndexedDB: Creating new database connection');
    dbPromise = openDB<KairosDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        console.log('IndexedDB: Running database upgrade');
        // notes
        if (!db.objectStoreNames.contains('notes')) {
          console.log('IndexedDB: Creating notes store');
          const store = db.createObjectStore('notes', { keyPath: 'id' });
          store.createIndex('userId', 'userId');
          store.createIndex('date', 'date');
          store.createIndex('updatedAt', 'updatedAt');
        }

        // tasks
        if (!db.objectStoreNames.contains('tasks')) {
          console.log('IndexedDB: Creating tasks store');
          const store = db.createObjectStore('tasks', { keyPath: 'id' });
          store.createIndex('userId', 'userId');
          store.createIndex('noteId', 'noteId');
          store.createIndex('dueDate', 'dueDate');
          store.createIndex('updatedAt', 'updatedAt');
        }

        // tags
        if (!db.objectStoreNames.contains('tags')) {
          console.log('IndexedDB: Creating tags store');
          const store = db.createObjectStore('tags', { keyPath: 'id' });
          store.createIndex('userId', 'userId');
          store.createIndex('name_lc', 'name_lc', { unique: false });
        }

        // note_tags
        if (!db.objectStoreNames.contains('note_tags')) {
          console.log('IndexedDB: Creating note_tags store');
          const store = db.createObjectStore('note_tags', { keyPath: 'id' });
          store.createIndex('userId', 'userId');
          store.createIndex('noteId', 'noteId');
          store.createIndex('tagId', 'tagId');
        }

        // ethos
        if (!db.objectStoreNames.contains('ethos')) {
          console.log('IndexedDB: Creating ethos store');
          db.createObjectStore('ethos', { keyPath: 'userId' });
        }

        // settings
        if (!db.objectStoreNames.contains('settings')) {
          console.log('IndexedDB: Creating settings store');
          db.createObjectStore('settings', { keyPath: 'userId' });
        }

        // user_profile
        if (!db.objectStoreNames.contains('user_profile')) {
          console.log('IndexedDB: Creating user_profile store');
          db.createObjectStore('user_profile', { keyPath: 'userId' });
        }

        // pendingQueue
        if (!db.objectStoreNames.contains('pendingQueue')) {
          console.log('IndexedDB: Creating pendingQueue store');
          const store = db.createObjectStore('pendingQueue', { keyPath: 'id' });
          store.createIndex('entity', 'entity');
          // op can be grouped with entity if needed later
          store.createIndex('op', 'op');
          store.createIndex('createdAt', 'createdAt');
        }
        console.log('IndexedDB: Database upgrade complete');
      },
    });
  }
  console.log('IndexedDB: Database connection ready');
  return dbPromise;
}

export async function clearAll(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ['notes', 'tasks', 'tags', 'note_tags', 'ethos', 'settings', 'user_profile', 'pendingQueue'],
    'readwrite'
  );
  await Promise.all([
    tx.objectStore('notes').clear(),
    tx.objectStore('tasks').clear(),
    tx.objectStore('tags').clear(),
    tx.objectStore('note_tags').clear(),
    tx.objectStore('ethos').clear(),
    tx.objectStore('settings').clear(),
    tx.objectStore('user_profile').clear(),
    tx.objectStore('pendingQueue').clear(),
  ]);
  await tx.done;
}


