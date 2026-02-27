import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { FreshnessMeta } from "../../src/schemas/common.js";
import { isStale, degradeConfidence, makeFreshness } from "../../src/services/confidence.js";

describe("Freshness Quality Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  function post(path: string, body: unknown) {
    return app.request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("should include valid freshness in check response", async () => {
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const body = await res.json();
    expect(FreshnessMeta.safeParse(body.freshness).success).toBe(true);
  });

  it("should include valid freshness in exposure response", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Test");
    const body = await res.json();
    expect(FreshnessMeta.safeParse(body.freshness).success).toBe(true);
  });

  it("should include valid freshness in jurisdiction response", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
    const body = await res.json();
    expect(FreshnessMeta.safeParse(body.freshness).success).toBe(true);
  });

  it("should have recent timestamp", async () => {
    const before = Date.now() - 100;
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const after = Date.now() + 100;
    const body = await res.json();
    expect(body.freshness.timestampMs).toBeGreaterThanOrEqual(before);
    expect(body.freshness.timestampMs).toBeLessThanOrEqual(after);
  });

  it("should have small ageMs for fresh requests", async () => {
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const body = await res.json();
    expect(body.freshness.ageMs).toBeLessThan(1000);
  });

  it("should identify source as compliance-oracle", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
    const body = await res.json();
    expect(body.freshness.source).toBe("compliance-oracle");
  });

  it("should detect stale data", () => {
    expect(isStale({ timestampMs: 0, ageMs: 999_999, source: "x" }, 60_000)).toBe(true);
  });

  it("should not flag fresh data as stale", () => {
    expect(isStale(makeFreshness(Date.now()), 60_000)).toBe(false);
  });

  it("should maintain confidence for age 0", () => {
    expect(degradeConfidence(0.95, 0, 60_000)).toBe(0.95);
  });

  it("should degrade confidence proportionally", () => {
    const half = degradeConfidence(1.0, 30_000, 60_000);
    const full = degradeConfidence(1.0, 60_000, 60_000);
    expect(half).toBeGreaterThan(full);
  });
});
