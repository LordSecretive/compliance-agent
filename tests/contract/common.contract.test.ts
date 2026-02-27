import { describe, it, expect } from "vitest";
import {
  RiskLevelEnum,
  ScreeningStatusEnum,
  EntityTypeEnum,
  ListSourceEnum,
  FreshnessMeta,
  ConfidenceScore,
} from "../../src/schemas/common.js";

describe("Common Schema Contract Tests", () => {
  describe("RiskLevelEnum", () => {
    it("should accept all risk levels", () => {
      for (const level of ["none", "low", "medium", "high", "critical"]) {
        expect(RiskLevelEnum.safeParse(level).success).toBe(true);
      }
    });
    it("should reject invalid risk level", () => {
      expect(RiskLevelEnum.safeParse("extreme").success).toBe(false);
    });
  });

  describe("ScreeningStatusEnum", () => {
    it("should accept all statuses", () => {
      for (const s of ["clear", "match", "potential_match", "escalate"]) {
        expect(ScreeningStatusEnum.safeParse(s).success).toBe(true);
      }
    });
    it("should reject invalid status", () => {
      expect(ScreeningStatusEnum.safeParse("blocked").success).toBe(false);
    });
  });

  describe("EntityTypeEnum", () => {
    it("should accept all entity types", () => {
      for (const t of ["individual", "organization", "vessel", "aircraft"]) {
        expect(EntityTypeEnum.safeParse(t).success).toBe(true);
      }
    });
    it("should reject invalid entity type", () => {
      expect(EntityTypeEnum.safeParse("robot").success).toBe(false);
    });
  });

  describe("ListSourceEnum", () => {
    it("should accept all list sources", () => {
      const sources = [
        "ofac_sdn", "ofac_consolidated", "eu_sanctions", "un_sanctions",
        "uk_sanctions", "pep_global", "pep_domestic", "interpol_notices",
      ];
      for (const s of sources) {
        expect(ListSourceEnum.safeParse(s).success).toBe(true);
      }
    });
    it("should reject invalid source", () => {
      expect(ListSourceEnum.safeParse("fbi_list").success).toBe(false);
    });
  });

  describe("FreshnessMeta", () => {
    it("should accept valid freshness", () => {
      const result = FreshnessMeta.safeParse({
        timestampMs: Date.now(), ageMs: 0, source: "compliance-oracle",
      });
      expect(result.success).toBe(true);
    });
    it("should reject negative timestampMs", () => {
      expect(FreshnessMeta.safeParse({ timestampMs: -1, ageMs: 0, source: "x" }).success).toBe(false);
    });
    it("should reject empty source", () => {
      expect(FreshnessMeta.safeParse({ timestampMs: 1, ageMs: 0, source: "" }).success).toBe(false);
    });
    it("should reject negative ageMs", () => {
      expect(FreshnessMeta.safeParse({ timestampMs: 1, ageMs: -1, source: "x" }).success).toBe(false);
    });
  });

  describe("ConfidenceScore", () => {
    it("should accept values 0 to 1", () => {
      expect(ConfidenceScore.safeParse(0).success).toBe(true);
      expect(ConfidenceScore.safeParse(0.5).success).toBe(true);
      expect(ConfidenceScore.safeParse(1).success).toBe(true);
    });
    it("should reject > 1", () => {
      expect(ConfidenceScore.safeParse(1.1).success).toBe(false);
    });
    it("should reject < 0", () => {
      expect(ConfidenceScore.safeParse(-0.1).success).toBe(false);
    });
  });
});
