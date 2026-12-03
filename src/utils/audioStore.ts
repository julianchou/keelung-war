import { BgmZoneId } from '../data/bgmTracks';

const DB_NAME = 'keelung_adv_custom_audio_db';
const STORE_NAME = 'tracks';

export interface StoredCustomTrack {
  zoneId: BgmZoneId;
  fileName: string;
  blob: Blob;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'zoneId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomTrack(zoneId: BgmZoneId, file: File): Promise<StoredCustomTrack> {
  const db = await openDb();
  const record: StoredCustomTrack = {
    zoneId,
    fileName: file.name,
    blob: file,
    updatedAt: Date.now(),
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCustomTrack(zoneId: BgmZoneId): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(zoneId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listCustomTracks(): Promise<Record<string, StoredCustomTrack>> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const map: Record<string, StoredCustomTrack> = {};
        (req.result as StoredCustomTrack[]).forEach((item) => {
          map[item.zoneId] = item;
        });
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}
