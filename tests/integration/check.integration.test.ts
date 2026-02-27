import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { CheckOutput } from "../../src/schemas/check.js";
import { ErrorEnvelope } from "../../src/utils/errors.js";

describe("Check Integration Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  function post(path: string, body: unknown) {
    return app.request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("should return valid output for known sanctioned entity", async () => {
    const res = await post("/v1/screening/check", { entityName: "Ivan Petrov" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(CheckOutput.safeParse(body).success).toBe(true);
    expect(body.screening_status).not.toBe("clear");
    expect(body.matches.length).toBeGreaterThan(0);
  });

  it("should return clear for unknown entity", async () => {
    const res = await post("/v1/screening/check", { entityName: "Totally Unknown Random Person 999" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.screening_status).toBe("clear");
    expect(body.matches.length).toBe(0);
  });

  it("should return 400 for missing entityName", async () => {
    const res = await post("/v1/screening/check", {});
    expect(res.status).toBe(400);
    expect(ErrorEnvelope.safeParse(await res.json()).success).toBe(true);
  });

  it("should return 400 for empty entityName", async () => {
    const res = await post("/v1/screening/check", { entityName: "" });
    expect(res.status).toBe(400);
  });

  it("should return 400 for invalid JSON", async () => {
    const res = await app.request("/v1/screening/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    });
    expect(res.status).toBe(400);
  });

  it("should default entityType to individual", async () => {
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const body = await res.json();
    expect(body.entityType).toBe("individual");
  });

  it("should include freshness metadata", async () => {
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const body = await res.json();
    expect(body.freshness).toBeDefined();
    expect(body.freshness.source).toBe("compliance-oracle");
  });

  it("should include confidence", async () => {
    const res = await post("/v1/screening/check", { entityName: "Test" });
    const body = await res.json();
    expect(body.confidence).toBeGreaterThan(0);
    expect(body.confidence).toBeLessThanOrEqual(1);
  });

  it("should include evidence_bundle", async () => {
    const res = await post("/v1/screening/check", { entityName: "Ivan Petrov" });
    const body = await res.json();
    expect(body.evidence_bundle).toBeDefined();
    expect(body.evidence_bundle.total_lists_checked).toBeGreaterThan(0);
    expect(body.evidence_bundle.recommendation).toBeDefined();
  });

  it("should filter by list sources when specified", async () => {
    const res = await post("/v1/screening/check", {
      entityName: "Ivan Petrov",
      listSources: ["eu_sanctions"],
    });
    const body = await res.json();
    for (const match of body.matches) {
      expect(match.listSource).toBe("eu_sanctions");
    }
  });

  it("should find PEP entities", async () => {
    const res = await post("/v1/screening/check", { entityName: "Minister Chen Wei" });
    const body = await res.json();
    expect(body.matches.length).toBeGreaterThan(0);
    expect(body.matches.some((m: any) => m.listSource === "pep_global")).toBe(true);
  });

  it("should recommend reject for exact match", async () => {
    const res = await post("/v1/screening/check", { entityName: "Ivan Petrov" });
    const body = await res.json();
    expect(["reject", "escalate"]).toContain(body.evidence_bundle.recommendation);
  });

  it("should recommend approve for clean entity", async () => {
    const res = await post("/v1/screening/check", { entityName: "Totally Random Name XYZ" });
    const body = await res.json();
    expect(body.evidence_bundle.recommendation).toBe("approve");
  });
});
