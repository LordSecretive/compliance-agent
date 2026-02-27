import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Cache } from "../../src/services/cache.js";

describe("Cache Logic Tests", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("should store and retrieve values", () => {
    const cache = new Cache<string>(60_000);
    cache.set("k", "v");
    expect(cache.get("k")!.value).toBe("v");
  });

  it("should return null for missing keys", () => {
    const cache = new Cache<string>();
    expect(cache.get("nope")).toBeNull();
  });

  it("should expire after TTL", () => {
    const cache = new Cache<string>(1000);
    cache.set("k", "v");
    vi.advanceTimersByTime(1001);
    expect(cache.get("k")).toBeNull();
  });

  it("should not expire before TTL", () => {
    const cache = new Cache<string>(1000);
    cache.set("k", "v");
    vi.advanceTimersByTime(999);
    expect(cache.get("k")).not.toBeNull();
  });

  it("should support custom TTL per entry", () => {
    const cache = new Cache<string>(60_000);
    cache.set("short", "v", 500);
    cache.set("long", "v", 5000);
    vi.advanceTimersByTime(600);
    expect(cache.get("short")).toBeNull();
    expect(cache.get("long")).not.toBeNull();
  });

  it("should report correct ageMs", () => {
    const cache = new Cache<string>(60_000);
    cache.set("k", "v");
    vi.advanceTimersByTime(500);
    expect(cache.get("k")!.ageMs).toBe(500);
  });

  it("should delete entries", () => {
    const cache = new Cache<string>(60_000);
    cache.set("k", "v");
    cache.delete("k");
    expect(cache.get("k")).toBeNull();
  });

  it("should clear all entries", () => {
    const cache = new Cache<string>(60_000);
    cache.set("a", "1");
    cache.set("b", "2");
    cache.clear();
    expect(cache.size).toBe(0);
  });

  it("should return stale entries via getStale", () => {
    const cache = new Cache<string>(1000);
    cache.set("k", "v");
    vi.advanceTimersByTime(2000);
    const stale = cache.getStale("k");
    expect(stale).not.toBeNull();
    expect(stale!.value).toBe("v");
  });

  it("makeKey should join parts with colons", () => {
    expect(Cache.makeKey("a", "b", "c")).toBe("a:b:c");
  });

  it("makeKey should filter undefined", () => {
    expect(Cache.makeKey("a", undefined, "c")).toBe("a:c");
  });
});
