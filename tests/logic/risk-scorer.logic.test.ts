import { describe, it, expect } from "vitest";
import {
  calculateEntityRisk,
  riskToNumeric,
  numericToRisk,
  combineRisks,
  shouldEscalate,
} from "../../src/services/risk-scorer.js";

describe("Risk Scorer Logic Tests", () => {
  describe("calculateEntityRisk", () => {
    it("should return none for no matches", () => {
      expect(calculateEntityRisk([], 0)).toBe("none");
    });
    it("should return critical for score >= 0.95", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "X", matchScore: 0.98, matchType: "exact" as const }];
      expect(calculateEntityRisk(matches, 0.98)).toBe("critical");
    });
    it("should return high for score >= 0.80", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "X", matchScore: 0.85, matchType: "fuzzy" as const }];
      expect(calculateEntityRisk(matches, 0.85)).toBe("high");
    });
    it("should return medium for score >= 0.60", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "X", matchScore: 0.65, matchType: "alias" as const }];
      expect(calculateEntityRisk(matches, 0.65)).toBe("medium");
    });
    it("should return low for score >= 0.40", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "X", matchScore: 0.45, matchType: "phonetic" as const }];
      expect(calculateEntityRisk(matches, 0.45)).toBe("low");
    });
  });

  describe("riskToNumeric", () => {
    it("should map risk levels to numbers", () => {
      expect(riskToNumeric("none")).toBe(0);
      expect(riskToNumeric("low")).toBe(1);
      expect(riskToNumeric("medium")).toBe(2);
      expect(riskToNumeric("high")).toBe(3);
      expect(riskToNumeric("critical")).toBe(4);
    });
  });

  describe("numericToRisk", () => {
    it("should map numbers back to risk levels", () => {
      expect(numericToRisk(0)).toBe("none");
      expect(numericToRisk(1)).toBe("low");
      expect(numericToRisk(2)).toBe("medium");
      expect(numericToRisk(3)).toBe("high");
      expect(numericToRisk(4)).toBe("critical");
    });
    it("should clamp high values to critical", () => {
      expect(numericToRisk(10)).toBe("critical");
    });
  });

  describe("combineRisks", () => {
    it("should return none for empty array", () => {
      expect(combineRisks([])).toBe("none");
    });
    it("should return max risk", () => {
      expect(combineRisks(["low", "critical", "medium"])).toBe("critical");
    });
    it("should handle single element", () => {
      expect(combineRisks(["high"])).toBe("high");
    });
  });

  describe("shouldEscalate", () => {
    it("should escalate for critical risk", () => {
      expect(shouldEscalate("critical", 1)).toBe(true);
    });
    it("should escalate for high risk with multiple matches", () => {
      expect(shouldEscalate("high", 2)).toBe(true);
    });
    it("should not escalate for high risk with single match", () => {
      expect(shouldEscalate("high", 1)).toBe(false);
    });
    it("should not escalate for medium risk", () => {
      expect(shouldEscalate("medium", 5)).toBe(false);
    });
    it("should not escalate for low risk", () => {
      expect(shouldEscalate("low", 10)).toBe(false);
    });
  });
});
