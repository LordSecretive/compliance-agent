import type { FreshnessMeta } from "../schemas/common.js";

export function computeConfidence(dataAgeMs: number, dataPointCount: number): number {
  const ageFactor = Math.max(0, 1 - dataAgeMs / 300_000);
  const dataFactor = Math.min(1, dataPointCount / 5);
  return Math.round((ageFactor * 0.7 + dataFactor * 0.3) * 10000) / 10000;
}

export function makeFreshness(fetchedAtMs: number, source: string = "compliance-oracle"): FreshnessMeta {
  return {
    timestampMs: fetchedAtMs,
    ageMs: Math.max(0, Date.now() - fetchedAtMs),
    source,
  };
}

export function isStale(freshness: FreshnessMeta, maxAgeMs: number): boolean {
  return freshness.ageMs > maxAgeMs;
}

export function degradeConfidence(baseConfidence: number, ageMs: number, maxAgeMs: number): number {
  if (ageMs <= 0) return baseConfidence;
  const degradation = Math.min(1, ageMs / maxAgeMs);
  return Math.round(Math.max(0, baseConfidence * (1 - degradation * 0.5)) * 10000) / 10000;
}
