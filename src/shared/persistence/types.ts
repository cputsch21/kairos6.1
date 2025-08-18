export type SyncStatus = 'pending' | 'synced' | 'error';

export type EntityType =
  | 'notes'
  | 'tasks'
  | 'tags'
  | 'note_tags'
  | 'ethos'
  | 'settings'
  | 'user_profile';

export interface BaseRecord {
  id?: string; // Some tables key by userId
  userId: string;
  syncStatus: SyncStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface NoteRecord extends BaseRecord {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string; // TipTap HTML
}

export interface TaskRecord extends BaseRecord {
  id: string;
  noteId: string | null;
  content: string;
  completed: boolean;
  dueDate?: string | null; // ISO date
}

export interface TagRecord extends BaseRecord {
  id: string;
  name: string;
  name_lc: string;
}

export interface NoteTagRecord extends BaseRecord {
  id: string; // uuid
  noteId: string;
  tagId: string;
}

export interface EthosRecord extends BaseRecord {
  userId: string; // key
  content: string;
}

export interface SettingsRecord extends BaseRecord {
  userId: string; // key
  colorMode?: 'light' | 'dark' | 'arc';
}

export interface UserProfileRecord extends BaseRecord {
  userId: string; // key
  goals?: unknown;
  beliefs?: unknown;
  family?: unknown;
  kai_context?: unknown;
}

export interface PendingQueueRecord {
  id: string;
  entity: EntityType;
  op: 'create' | 'update' | 'delete';
  recordId: string; // id of the affected record
  createdAt: string; // ISO
}

export const ANONYMOUS_USER_ID = 'anonymous';


