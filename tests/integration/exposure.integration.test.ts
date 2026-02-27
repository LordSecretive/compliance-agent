import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { ExposureOutput } from "../../src/schemas/exposure.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Exposure Integration Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  it("should return valid output for known entity", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Ivan%20Petrov");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(ExposureOutput.safeParse(body).success).toBe(true);
  });

  it("should return empty chain for unknown entity", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Unknown%20Entity%20XYZ");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.exposure_chain.length).toBe(0);
    expect(body.aggregate_risk).toBe("none");
  });

  it("should return 400 for missing entityName", async () => {
    const res = await app.request("/v1/screening/exposure-chain");
    expect(res.status).toBe(400);
    expect(ErrorEnvelope.safeParse(await res.json()).success).toBe(true);
  });

  it("should respect ownershipDepth parameter", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Ivan%20Petrov&ownershipDepth=1");
    const body = await res.json();
    for (const node of body.exposure_chain) {
      expect(node.depth).toBeLessThanOrEqual(1);
    }
  });

  it("should include freshness metadata", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Test");
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.source).toBe("compliance-oracle");
  });

  it("should include confidence", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Test");
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should include risk_summary", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Ivan%20Petrov");
    const body = await res.json();
    expect(body.risk_summary.length).toBeGreaterThan(0);
  });

  it("should find ownership connections for Petrochemical Trading Corp", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Petrochemical%20Trading%20Corp");
    const body = await res.json();
    expect(body.exposure_chain.length).toBeGreaterThan(0);
  });

  it("should report sanctioned connections", async () => {
    const res = await app.request("/v1/screening/exposure-chain?entityName=Ivan%20Petrov");
    const body = await res.json();
    expect(body.sanctioned_connections).toBeGreaterThanOrEqual(0);
  });
});
