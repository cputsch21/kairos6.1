"use client";

import { getDb } from '@/services/storage/indexedDb';
import { v4 as uuidv4 } from 'uuid';
import type { EntityType } from '@/shared/persistence/types';

export type PendingOp = {
  id: string;
  userId: string;
  entity: EntityType;
  op: 'create' | 'update' | 'delete';
  recordId: string;
  createdAt: string;
};

export async function enqueueOp(op: Omit<PendingOp, 'id' | 'createdAt'>): Promise<PendingOp> {
  const db = await getDb();
  const rec: PendingOp = { id: uuidv4(), createdAt: new Date().toISOString(), ...op };
  await db.put('pendingQueue' as any, {
    id: rec.id,
    entity: rec.entity,
    op: rec.op,
    recordId: rec.recordId,
    createdAt: rec.createdAt,
  } as any);
  return rec;
}

export async function getPending(userId: string): Promise<PendingOp[]> {
  const db = await getDb();
  const all = await db.getAll('pendingQueue' as any);
  // For now pending queue is not per-user in IDB; filter using provided userId later when server sync is multi-user
  return (all as any[]).map((r) => ({ userId, id: r.id, entity: r.entity, op: r.op, recordId: r.recordId, createdAt: r.createdAt })) as PendingOp[];
}

export async function markSynced(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('pendingQueue' as any, id);
}

// Helpers specific to notes
export async function queueUpsertNote(userId: string, noteId: string) {
  return enqueueOp({ userId, entity: 'notes', op: 'update', recordId: noteId });
}

export async function queueCreateNote(userId: string, tempId: string) {
  return enqueueOp({ userId, entity: 'notes', op: 'create', recordId: tempId });
}

export async function queueDeleteNote(userId: string, id: string) {
  return enqueueOp({ userId, entity: 'notes', op: 'delete', recordId: id });
}

// Helpers specific to ethos
export async function queueUpsertEthos(userId: string) {
  return enqueueOp({ userId, entity: 'ethos', op: 'update', recordId: userId });
}



