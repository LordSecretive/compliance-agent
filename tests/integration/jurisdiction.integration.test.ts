import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { JurisdictionOutput } from "../../src/schemas/jurisdiction.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Jurisdiction Integration Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  it("should return valid output for known jurisdictions", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US,UK");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(JurisdictionOutput.safeParse(body).success).toBe(true);
  });

  it("should return correct number of profiles", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US,UK,IR");
    const body = await res.json();
    expect(body.jurisdictions.length).toBe(3);
  });

  it("should return 400 for missing jurisdictions", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk");
    expect(res.status).toBe(400);
    expect(ErrorEnvelope.safeParse(await res.json()).success).toBe(true);
  });

  it("should identify IR as critical risk", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=IR");
    const body = await res.json();
    expect(body.aggregate_risk).toBe("critical");
    expect(body.jurisdictions[0].risk_level).toBe("critical");
  });

  it("should return highest risk jurisdiction", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US,KP");
    const body = await res.json();
    expect(body.highest_risk_jurisdiction).toBe("KP");
  });

  it("should include freshness metadata", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.source).toBe("compliance-oracle");
  });

  it("should include confidence", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should include risk_summary", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US,IR");
    const body = await res.json();
    expect(body.risk_summary.length).toBeGreaterThan(0);
  });

  it("should handle unknown jurisdictions gracefully", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=XX");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.jurisdictions[0].code).toBe("XX");
    expect(body.jurisdictions[0].fatf_status).toBe("not_listed");
  });

  it("should include FATF status", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
    const body = await res.json();
    expect(body.jurisdictions[0].fatf_status).toBe("member");
  });

  it("should include sanctions programs for known jurisdictions", async () => {
    const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=IR");
    const body = await res.json();
    expect(body.jurisdictions[0].sanctions_programs.length).toBeGreaterThan(0);
  });
});
