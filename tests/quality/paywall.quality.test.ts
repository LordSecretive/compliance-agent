import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { ENDPOINT_PRICES } from "../../src/config.js";

describe("Paywall Quality Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  function post(path: string, body: unknown) {
    return app.request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  describe("Endpoint pricing configuration", () => {
    it("should have check price configured", () => {
      expect(ENDPOINT_PRICES.check).toBeGreaterThan(0);
    });
    it("should have exposureChain price configured", () => {
      expect(ENDPOINT_PRICES.exposureChain).toBeGreaterThan(0);
    });
    it("should have jurisdictionRisk price configured", () => {
      expect(ENDPOINT_PRICES.jurisdictionRisk).toBeGreaterThan(0);
    });
    it("should have exposure chain more expensive than check", () => {
      expect(ENDPOINT_PRICES.exposureChain).toBeGreaterThan(ENDPOINT_PRICES.check);
    });
  });

  describe("Paid endpoint behavior (test mode)", () => {
    it("should return valid data for check", async () => {
      const res = await post("/v1/screening/check", { entityName: "Test" });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.screening_status).toBeDefined();
    });

    it("should return valid data for exposure-chain", async () => {
      const res = await app.request("/v1/screening/exposure-chain?entityName=Test");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.exposure_chain).toBeDefined();
    });

    it("should return valid data for jurisdiction-risk", async () => {
      const res = await app.request("/v1/screening/jurisdiction-risk?jurisdictions=US");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.jurisdictions).toBeDefined();
    });
  });

  describe("Error responses for paid endpoints", () => {
    it("should return error for bad check request", async () => {
      const res = await post("/v1/screening/check", {});
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
      expect(body.error.code).toBe(400);
    });

    it("should return error for bad exposure request", async () => {
      const res = await app.request("/v1/screening/exposure-chain");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
    });

    it("should return error for bad jurisdiction request", async () => {
      const res = await app.request("/v1/screening/jurisdiction-risk");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBeDefined();
    });
  });
});
