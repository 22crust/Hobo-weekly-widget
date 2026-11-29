import { getMobileIndexedDbName } from "../../../shared/profiles";

const DB_VERSION = 3;

export type StoreName =
  | "tasks"
  | "local_events"
  | "note_pages"
  | "calendar_events"
  | "bucket_definitions"
  | "bucket_layouts"
  | "bucket_text_entries"
  | "meta";

let dbPromise: Promise<IDBDatabase> | null = null;
let activeDbName: string | null = null;
const updateListeners = new Set<(source?: string) => void>();

export function onDatabaseUpdated(
  callback: (source?: string) => void
): () => void {
  updateListeners.add(callback);
  return () => {
    updateListeners.delete(callback);
  };
}

export function notifyDatabaseUpdated(source?: string): void {
  for (const listener of updateListeners) {
    try {
      listener(source);
    } catch {
      // Ignore listener error
    }
  }
}

function openNamedIndexedDb(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("tasks")) {
        db.createObjectStore("tasks", { keyPath: "sync_id" });
      }
      if (!db.objectStoreNames.contains("local_events")) {
        db.createObjectStore("local_events", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("note_pages")) {
        db.createObjectStore("note_pages", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("calendar_events")) {
        db.createObjectStore("calendar_events", { keyPath: "instance_key" });
      }
      if (!db.objectStoreNames.contains("bucket_definitions")) {
        db.createObjectStore("bucket_definitions", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("bucket_layouts")) {
        db.createObjectStore("bucket_layouts", {
          keyPath: "effective_from_week",
        });
      }
      if (!db.objectStoreNames.contains("bucket_text_entries")) {
        db.createObjectStore("bucket_text_entries", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta", { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function resetIndexedDbConnection(): Promise<void> {
  const prevPromise = dbPromise;
  dbPromise = null;
  activeDbName = null;
  if (prevPromise) {
    try {
      const db = await prevPromise;
      db.close();
    } catch {
      // Ignore close errors
    }
  }
}

export async function deleteProfileIndexedDb(profileId: string): Promise<void> {
  const targetName = getMobileIndexedDbName(profileId);
  if (activeDbName === targetName) {
    await resetIndexedDbConnection();
  }
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(targetName);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export async function openIndexedDb(): Promise<IDBDatabase> {
  const targetName = getMobileIndexedDbName();
  if (dbPromise && activeDbName === targetName) {
    return dbPromise;
  }
  if (dbPromise && activeDbName !== targetName) {
    await resetIndexedDbConnection();
  }

  activeDbName = targetName;
  dbPromise = openNamedIndexedDb(targetName);
  return dbPromise;
}

export async function putInNamedIndexedDb<T>(
  dbName: string,
  storeName: StoreName,
  value: T
): Promise<void> {
  const db = await openNamedIndexedDb(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    if (activeDbName !== dbName) {
      db.close();
    }
  }
}

export async function getFromNamedIndexedDb<T>(
  dbName: string,
  storeName: StoreName,
  key: IDBValidKey
): Promise<T | undefined> {
  const db = await openNamedIndexedDb(dbName);
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } finally {
    if (activeDbName !== dbName) {
      db.close();
    }
  }
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function getByKeyFromStore<T>(
  storeName: StoreName,
  key: IDBValidKey
): Promise<T | undefined> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function putInStore<T>(
  storeName: StoreName,
  value: T
): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteFromStore(
  storeName: StoreName,
  key: IDBValidKey
): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function replaceStoreContents<T>(
  storeName: StoreName,
  items: T[]
): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
