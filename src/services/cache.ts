interface CacheEntry<T> {
  value: T;
  createdAt: number;
  ttlMs: number;
}

export class Cache<T = unknown> {
  private store = new Map<string, CacheEntry<T>>();
  private defaultTtlMs: number;

  constructor(defaultTtlMs: number = 300_000) {
    this.defaultTtlMs = defaultTtlMs;
  }

  static makeKey(...parts: (string | number | undefined)[]): string {
    return parts
      .filter((p) => p !== undefined)
      .map(String)
      .join(":");
  }

  set(key: string, value: T, ttlMs?: number): void {
    this.store.set(key, {
      value,
      createdAt: Date.now(),
      ttlMs: ttlMs ?? this.defaultTtlMs,
    });
  }

  get(key: string): { value: T; ageMs: number } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    const ageMs = Date.now() - entry.createdAt;
    if (ageMs > entry.ttlMs) {
      this.store.delete(key);
      return null;
    }

    return { value: entry.value, ageMs };
  }

  getStale(key: string): { value: T; ageMs: number } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    return { value: entry.value, ageMs: Date.now() - entry.createdAt };
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
