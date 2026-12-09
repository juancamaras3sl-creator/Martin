import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface SyncQueueItem {
  id: string;
  entity: 'puntero' | 'fiscal' | 'relevamiento' | 'nota' | 'evento' | 'acta' | 'documento';
  action: 'upsert' | 'delete';
  payload: unknown;
  createdAt: string;
}

interface TerritorioDB extends DBSchema {
  kv: {
    key: string;
    value: {
      key: string;
      data: unknown;
      updatedAt: string;
    };
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem;
  };
}

let dbPromise: Promise<IDBPDatabase<TerritorioDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<TerritorioDB>('territorio-2027-offline', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadOfflineState<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    const record = await db.get('kv', key);
    if (record && record.data !== undefined) {
      return record.data as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function saveOfflineState<T>(key: string, data: T): Promise<void> {
  try {
    const db = await getDb();
    await db.put('kv', {
      key,
      data,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Fallback gracefully if IndexedDB is blocked in private iframe
  }
}

export async function enqueueSync(item: Omit<SyncQueueItem, 'id' | 'createdAt'>): Promise<SyncQueueItem[]> {
  try {
    const db = await getDb();
    const entry: SyncQueueItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    };
    await db.put('syncQueue', entry);
    return await db.getAll('syncQueue');
  } catch {
    return [];
  }
}

export async function getPendingSyncQueue(): Promise<SyncQueueItem[]> {
  try {
    const db = await getDb();
    return await db.getAll('syncQueue');
  } catch {
    return [];
  }
}

export async function flushSyncQueue(): Promise<{ synced: number; remaining: number; lastSync: string | null }> {
  try {
    const db = await getDb();
    const items = await db.getAll('syncQueue');
    if (items.length === 0) {
      return { synced: 0, remaining: 0, lastSync: null };
    }
    const res = await fetch('/api/sync/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    if (!res.ok) {
      return { synced: 0, remaining: items.length, lastSync: null };
    }
    const data = (await res.json()) as { syncedIds: string[]; serverTimestamp: string };
    const tx = db.transaction('syncQueue', 'readwrite');
    for (const id of data.syncedIds) {
      await tx.store.delete(id);
    }
    await tx.done;
    const remaining = (await db.getAll('syncQueue')).length;
    return {
      synced: data.syncedIds.length,
      remaining,
      lastSync: data.serverTimestamp,
    };
  } catch {
    const pending = await getPendingSyncQueue();
    return { synced: 0, remaining: pending.length, lastSync: null };
  }
}
