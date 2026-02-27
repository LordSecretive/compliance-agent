import { describe, it, expect } from "vitest";
import { ExposureInput, ExposureOutput, OwnershipNode } from "../../src/schemas/exposure.js";

describe("Exposure Contract Tests", () => {
  describe("ExposureInput schema", () => {
    it("should accept valid input", () => {
      const result = ExposureInput.safeParse({ entityName: "Test Corp", ownershipDepth: 3 });
      expect(result.success).toBe(true);
    });

    it("should default ownershipDepth to 3", () => {
      const result = ExposureInput.safeParse({ entityName: "Test" });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.ownershipDepth).toBe(3);
    });

    it("should reject missing entityName", () => {
      expect(ExposureInput.safeParse({}).success).toBe(false);
    });

    it("should reject empty entityName", () => {
      expect(ExposureInput.safeParse({ entityName: "" }).success).toBe(false);
    });

    it("should reject ownershipDepth > 5", () => {
      expect(ExposureInput.safeParse({ entityName: "Test", ownershipDepth: 6 }).success).toBe(false);
    });

    it("should reject ownershipDepth < 1", () => {
      expect(ExposureInput.safeParse({ entityName: "Test", ownershipDepth: 0 }).success).toBe(false);
    });

    it("should coerce string ownershipDepth", () => {
      const result = ExposureInput.safeParse({ entityName: "Test", ownershipDepth: "2" });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.ownershipDepth).toBe(2);
    });
  });

  describe("ExposureOutput schema", () => {
    const validOutput = {
      entityName: "Test Corp",
      exposure_chain: [],
      aggregate_risk: "none",
      max_depth_reached: 0,
      sanctioned_connections: 0,
      pep_connections: 0,
      risk_summary: "No connections found.",
      confidence: 0.9,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "compliance-oracle" },
    };

    it("should accept valid output", () => {
      expect(ExposureOutput.safeParse(validOutput).success).toBe(true);
    });

    it("should reject missing aggregate_risk", () => {
      const { aggregate_risk, ...incomplete } = validOutput;
      expect(ExposureOutput.safeParse(incomplete).success).toBe(false);
    });

    it("should accept all risk levels", () => {
      for (const r of ["none", "low", "medium", "high", "critical"]) {
        expect(ExposureOutput.safeParse({ ...validOutput, aggregate_risk: r }).success).toBe(true);
      }
    });

    it("should reject negative sanctioned_connections", () => {
      expect(ExposureOutput.safeParse({ ...validOutput, sanctioned_connections: -1 }).success).toBe(false);
    });

    it("should reject empty risk_summary", () => {
      expect(ExposureOutput.safeParse({ ...validOutput, risk_summary: "" }).success).toBe(false);
    });
  });

  describe("OwnershipNode schema", () => {
    it("should accept valid node", () => {
      const result = OwnershipNode.safeParse({
        entityName: "Sub Corp",
        entityType: "organization",
        relationship: "subsidiary",
        ownershipPct: 75,
        jurisdiction: "UK",
        screening_status: "clear",
        risk_level: "none",
        depth: 1,
      });
      expect(result.success).toBe(true);
    });

    it("should reject ownershipPct > 100", () => {
      expect(OwnershipNode.safeParse({
        entityName: "X", entityType: "organization", relationship: "sub",
        ownershipPct: 101, screening_status: "clear", risk_level: "none", depth: 1,
      }).success).toBe(false);
    });

    it("should accept optional ownershipPct", () => {
      expect(OwnershipNode.safeParse({
        entityName: "X", entityType: "individual", relationship: "director",
        screening_status: "clear", risk_level: "none", depth: 1,
      }).success).toBe(true);
    });
  });
});
