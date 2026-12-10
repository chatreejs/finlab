import { describe, expect, it } from 'vitest';

import {
  LEGACY_STORE_KEY,
  migrateLegacyStorage,
  STORE_KEY,
} from './legacy-storage';

const memoryStorage = (items: Record<string, string>): Storage => {
  const map = new Map(Object.entries(items));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, value),
  };
};

const legacy = JSON.stringify({
  loan: JSON.stringify({ details: { name: 'Mine' } }),
  _persist: JSON.stringify({ version: 1, rehydrated: true }),
});

describe('migrateLegacyStorage', () => {
  it('moves the loan to the loanTracker key', () => {
    const storage = memoryStorage({ [LEGACY_STORE_KEY]: legacy });
    migrateLegacyStorage(storage);
    const saved = JSON.parse(storage.getItem(STORE_KEY)!) as Record<
      string,
      string
    >;
    expect(JSON.parse(saved.loanTracker)).toEqual({
      details: { name: 'Mine' },
    });
    expect(storage.getItem(LEGACY_STORE_KEY)).toBeNull();
  });

  it('keeps FinLab data that already exists', () => {
    const storage = memoryStorage({
      [LEGACY_STORE_KEY]: legacy,
      [STORE_KEY]: 'current',
    });
    migrateLegacyStorage(storage);
    expect(storage.getItem(STORE_KEY)).toBe('current');
  });
});
