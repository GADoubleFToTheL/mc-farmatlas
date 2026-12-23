/**
 * IndexedDB-Zugriff. Alle persönlichen Daten bleiben auf dem Gerät.
 * Ist IndexedDB nicht verfügbar (z. B. privater Modus), arbeitet die App
 * im Arbeitsspeicher weiter und weist in den Einstellungen darauf hin.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LocalFarmRecord } from '../lib/localfarm';
import type { FarmState, Settings } from '../lib/userdata';

interface FarmatlasDB extends DBSchema {
  farmState: { key: string; value: FarmState };
  settings: { key: string; value: Settings };
  /** Lokal importierte Farmen. */
  userFarms: { key: string; value: LocalFarmRecord };
}

const DB_NAME = 'farmatlas';
const DB_VERSION = 1;
const SETTINGS_KEY = 'app';

let dbPromise: Promise<IDBPDatabase<FarmatlasDB> | null> | null = null;
let wasOpen = false;

function open(): Promise<IDBPDatabase<FarmatlasDB> | null> {
  dbPromise ??= (async () => {
    try {
      const db = await openDB<FarmatlasDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('farmState')) db.createObjectStore('farmState', { keyPath: 'farmId' });
          if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
          if (!db.objectStoreNames.contains('userFarms')) db.createObjectStore('userFarms', { keyPath: 'id' });
        },
        // Handys kappen die Verbindung, wenn die App lange im Hintergrund liegt: beim nächsten Zugriff neu öffnen.
        terminated() {
          dbPromise = null;
        },
      });
      wasOpen = true;
      return db;
    } catch (e) {
      console.warn('IndexedDB nicht verfügbar – Daten werden nicht dauerhaft gespeichert.', e);
      // Beim nächsten Zugriff noch einmal versuchen. Nicht nach einem gescheiterten Start: Dann ist hier alles leer
      // und würde überschreiben, was gespeichert ist.
      if (wasOpen) dbPromise = null;
      return null;
    }
  })();
  return dbPromise;
}

/** Zum Schreiben: Ohne Datenbank gibt es einen Fehler, damit der Hinweis in den Einstellungen erscheint. */
async function openForWriting(): Promise<IDBPDatabase<FarmatlasDB>> {
  const db = await open();
  if (!db) throw new Error('IndexedDB nicht verfügbar');
  return db;
}

export async function isPersistent(): Promise<boolean> {
  return (await open()) !== null;
}

export async function loadAllFarmStates(): Promise<FarmState[]> {
  const db = await open();
  return db ? db.getAll('farmState') : [];
}

export async function saveFarmState(state: FarmState): Promise<void> {
  await (await openForWriting()).put('farmState', state);
}

export async function deleteFarmState(farmId: string): Promise<void> {
  const db = await open();
  await db?.delete('farmState', farmId);
}

export async function replaceAllFarmStates(states: FarmState[]): Promise<void> {
  const db = await openForWriting();
  const tx = db.transaction('farmState', 'readwrite');
  await tx.store.clear();
  await Promise.all(states.map((s) => tx.store.put(s)));
  await tx.done;
}

export async function loadSettings(): Promise<Settings | undefined> {
  const db = await open();
  return db?.get('settings', SETTINGS_KEY);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await (await openForWriting()).put('settings', settings, SETTINGS_KEY);
}

export async function loadUserFarms(): Promise<unknown[]> {
  const db = await open();
  return db ? db.getAll('userFarms') : [];
}

export async function saveUserFarm(record: LocalFarmRecord): Promise<void> {
  await (await openForWriting()).put('userFarms', record);
}

export async function deleteUserFarm(id: string): Promise<void> {
  const db = await open();
  await db?.delete('userFarms', id);
}

export async function replaceAllUserFarms(records: LocalFarmRecord[]): Promise<void> {
  const db = await openForWriting();
  const tx = db.transaction('userFarms', 'readwrite');
  await tx.store.clear();
  await Promise.all(records.map((r) => tx.store.put(r)));
  await tx.done;
}
