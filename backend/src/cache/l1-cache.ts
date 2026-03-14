type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class L1Cache {
  private readonly entries = new Map<string, CacheEntry<unknown>>();

  constructor(private readonly maxItems: number) {}

  get<T>(key: string): T | null {
    const entry = this.entries.get(key);
    if (!entry) return null;

    if (entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return null;
    }

    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSec: number): void {
    if (ttlSec <= 0) return;

    const expiresAt = Date.now() + ttlSec * 1000;
    this.entries.set(key, { value, expiresAt });
    this.trimIfNeeded();
  }

  delete(key: string): void {
    this.entries.delete(key);
  }

  deleteByPrefixes(prefixes: string[]): void {
    if (prefixes.length === 0) return;

    for (const key of this.entries.keys()) {
      if (prefixes.some((prefix) => key.startsWith(prefix))) {
        this.entries.delete(key);
      }
    }
  }

  private trimIfNeeded(): void {
    if (this.entries.size <= this.maxItems) return;

    this.removeExpiredEntries();

    while (this.entries.size > this.maxItems) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }

  private removeExpiredEntries(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries.entries()) {
      if (entry.expiresAt <= now) {
        this.entries.delete(key);
      }
    }
  }
}
