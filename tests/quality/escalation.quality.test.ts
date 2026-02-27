import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";
import { shouldEscalate, combineRisks } from "../../src/services/risk-scorer.js";
import { determineRecommendation, determineScreeningStatus } from "../../src/services/entity-matcher.js";

describe("Escalation Quality Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  function post(path: string, body: unknown) {
    return app.request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  describe("High-risk escalation rules", () => {
    it("should escalate critical risk entities", () => {
      expect(shouldEscalate("critical", 1)).toBe(true);
    });

    it("should escalate high risk with multiple matches", () => {
      expect(shouldEscalate("high", 3)).toBe(true);
    });

    it("should not escalate medium risk", () => {
      expect(shouldEscalate("medium", 5)).toBe(false);
    });

    it("should recommend reject or escalate for sanctioned entity", async () => {
      const res = await post("/v1/screening/check", { entityName: "Ivan Petrov" });
      const body = await res.json();
      expect(["reject", "escalate"]).toContain(body.evidence_bundle.recommendation);
    });

    it("should recommend approve for clean entity", async () => {
      const res = await post("/v1/screening/check", { entityName: "Random Clean Person 123" });
      const body = await res.json();
      expect(body.evidence_bundle.recommendation).toBe("approve");
    });
  });

  describe("Risk combination", () => {
    it("should take the maximum risk", () => {
      expect(combineRisks(["low", "critical"])).toBe("critical");
    });

    it("should return none for empty", () => {
      expect(combineRisks([])).toBe("none");
    });
  });

  describe("Screening status to recommendation mapping", () => {
    it("clear -> approve", () => {
      expect(determineRecommendation("clear")).toBe("approve");
    });
    it("potential_match -> review", () => {
      expect(determineRecommendation("potential_match")).toBe("review");
    });
    it("match -> reject", () => {
      expect(determineRecommendation("match")).toBe("reject");
    });
    it("escalate -> escalate", () => {
      expect(determineRecommendation("escalate")).toBe("escalate");
    });
  });

  describe("Entity resolution precision", () => {
    it("should have high match score for exact name", async () => {
      const res = await post("/v1/screening/check", { entityName: "Ivan Petrov" });
      const body = await res.json();
      expect(body.match_confidence).toBeGreaterThan(0.8);
    });

    it("should have zero confidence for completely unknown entity", async () => {
      const res = await post("/v1/screening/check", { entityName: "Zzz Unknown Xxx 999" });
      const body = await res.json();
      expect(body.match_confidence).toBe(0);
    });
  });
});
