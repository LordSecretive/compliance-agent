import { describe, it, expect } from "vitest";
import { computeConfidence, makeFreshness, isStale, degradeConfidence } from "../../src/services/confidence.js";

describe("Confidence Logic Tests", () => {
  describe("computeConfidence", () => {
    it("should return 1.0 for fresh data with many points", () => {
      expect(computeConfidence(0, 10)).toBe(1);
    });
    it("should degrade with age", () => {
      expect(computeConfidence(150_000, 5)).toBeLessThan(computeConfidence(0, 5));
    });
    it("should be lower with fewer data points", () => {
      expect(computeConfidence(0, 1)).toBeLessThan(computeConfidence(0, 10));
    });
    it("should be between 0 and 1", () => {
      const c = computeConfidence(50_000, 3);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(1);
    });
  });

  describe("makeFreshness", () => {
    it("should create valid freshness", () => {
      const f = makeFreshness(Date.now());
      expect(f.timestampMs).toBeGreaterThan(0);
      expect(f.ageMs).toBeGreaterThanOrEqual(0);
      expect(f.source).toBe("compliance-oracle");
    });
    it("should use custom source", () => {
      expect(makeFreshness(Date.now(), "custom").source).toBe("custom");
    });
  });

  describe("isStale", () => {
    it("should return false for fresh data", () => {
      expect(isStale(makeFreshness(Date.now()), 60_000)).toBe(false);
    });
    it("should return true for old data", () => {
      expect(isStale({ timestampMs: 0, ageMs: 999_999, source: "x" }, 60_000)).toBe(true);
    });
  });

  describe("degradeConfidence", () => {
    it("should return base for age 0", () => {
      expect(degradeConfidence(0.9, 0, 60_000)).toBe(0.9);
    });
    it("should degrade over time", () => {
      expect(degradeConfidence(0.9, 30_000, 60_000)).toBeLessThan(0.9);
    });
    it("should not go below 0", () => {
      expect(degradeConfidence(0.5, 500_000, 60_000)).toBeGreaterThanOrEqual(0);
    });
  });
});
