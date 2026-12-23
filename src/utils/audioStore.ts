import { UploadedAudioMeta } from '../types/clinic';

const DB_NAME = 'radwan_clinic_audio_db';
const STORE_NAME = 'reminder_audio';
const AUDIO_KEY = 'one_hour_reminder';
const META_KEY = 'radwan_clinic_audio_meta';

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveReminderAudio(file: File): Promise<UploadedAudioMeta> {
  const meta: UploadedAudioMeta = {
    name: file.name,
    sizeBytes: file.size,
    mimeType: file.type || 'audio/mpeg',
    uploadedAt: Date.now(),
  };

  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, AUDIO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Graceful fallback: caller still holds ObjectURL in memory
  }
  return meta;
}

export async function loadReminderAudio(): Promise<{
  blob: Blob | null;
  meta: UploadedAudioMeta | null;
}> {
  try {
    const metaRaw = localStorage.getItem(META_KEY);
    const meta = metaRaw ? (JSON.parse(metaRaw) as UploadedAudioMeta) : null;
    const db = await openAudioDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(AUDIO_KEY);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
    return { blob, meta: blob ? meta : null };
  } catch {
    return { blob: null, meta: null };
  }
}

export async function clearReminderAudio(): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(AUDIO_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    localStorage.removeItem(META_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}
