import { toCsvString } from './audioLogic';
import type { FreqNadiDB } from './types';

export const STORAGE_KEY = 'freqnadi-v1';
export const THEME_KEY = 'freqnadi-theme';

export function emptyDB(): FreqNadiDB {
  return {
    ratings: [],
    mixes: [],
    sessions: [],
    journal: [],
    tests: [],
    favorites: [],
  };
}

export function loadDB(): { db: FreqNadiDB; storageAvailable: boolean } {
  const db = emptyDB();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(db) as (keyof FreqNadiDB)[]) {
        if (Array.isArray(raw[k])) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (db as any)[k] = raw[k];
        }
      }
    }
    return { db, storageAvailable: true };
  } catch {
    return { db, storageAvailable: false };
  }
}

export function saveDB(db: FreqNadiDB): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return true;
  } catch {
    return false;
  }
}

export function downloadBlob(data: Blob | string, filename: string, mime = 'application/json'): void {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function downloadCsv(rows: (string | number | null | undefined)[][], filename: string): void {
  downloadBlob(toCsvString(rows), filename, 'text/csv');
}

export function downloadJson(obj: unknown, filename: string): void {
  downloadBlob(JSON.stringify(obj, null, 2), filename, 'application/json');
}
