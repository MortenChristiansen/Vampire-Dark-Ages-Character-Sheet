type BookmarkRecord = {
  id: string;
  name: string;
  handle: FileSystemFileHandle;
  createdAt: number;
  updatedAt: number;
};

const DB_NAME = "vda-character-sheet";
const DB_VERSION = 1;
const STORE = "bookmarks";

const openDb = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const createId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // Reasonable fallback: short random + timestamp.
  return `${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
};

export const upsertBookmark = async (
  id: string | null,
  file: { name: string; handle: FileSystemFileHandle }
): Promise<string> => {
  const db = await openDb();
  const nextId = id ?? createId();

  const now = Date.now();
  const record: BookmarkRecord = {
    id: nextId,
    name: file.name,
    handle: file.handle,
    createdAt: now,
    updatedAt: now,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.objectStore(STORE).put(record);
  });

  return nextId;
};

export const getBookmark = async (
  id: string
): Promise<BookmarkRecord | null> => {
  const db = await openDb();

  return await new Promise<BookmarkRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as BookmarkRecord | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
};

export const deleteBookmark = async (id: string): Promise<void> => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.objectStore(STORE).delete(id);
  });
};
