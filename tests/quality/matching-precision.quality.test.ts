import { describe, it, expect } from "vitest";
import { calculateMatchScore, screenEntity, normalizeString } from "../../src/services/entity-matcher.js";
import { classifyJurisdictionRisk } from "../../src/services/jurisdiction-assessor.js";

describe("Matching Precision Quality Tests", () => {
  describe("Exact name matching", () => {
    it("should score 1.0 for identical names", () => {
      expect(calculateMatchScore("Ivan Petrov", "Ivan Petrov")).toBe(1.0);
    });

    it("should be case-insensitive", () => {
      expect(calculateMatchScore("IVAN PETROV", "ivan petrov")).toBe(1.0);
    });

    it("should handle extra whitespace", () => {
      expect(calculateMatchScore("Ivan  Petrov", "Ivan Petrov")).toBe(1.0);
    });
  });

  describe("Fuzzy matching precision", () => {
    it("should score high for partial names within full names", () => {
      const score = calculateMatchScore("Petrov", "Ivan Petrov");
      expect(score).toBeGreaterThan(0.5);
      expect(score).toBeLessThan(1.0);
    });

    it("should score low for completely different names", () => {
      const score = calculateMatchScore("Alice Johnson", "XYZ Trading Corp");
      expect(score).toBeLessThan(0.5);
    });

    it("should differentiate between similar and dissimilar names", () => {
      const similar = calculateMatchScore("Ivan P.", "Ivan Petrov");
      const different = calculateMatchScore("Bob Smith", "Ivan Petrov");
      expect(similar).toBeGreaterThan(different);
    });
  });

  describe("Entity resolution coverage", () => {
    it("should find all 8 entries in database", () => {
      const knownEntities = [
        "Ivan Petrov",
        "Petrochemical Trading Corp",
        "Kim Yong-nam",
        "Global Defense Systems Ltd",
        "Ahmad Al-Rashid",
        "Minister Chen Wei",
        "Senator Maria Gonzalez",
        "Vessel MV Dark Star",
      ];
      for (const name of knownEntities) {
        const matches = screenEntity(name);
        expect(matches.length).toBeGreaterThan(0);
      }
    });
  });

  describe("Jurisdiction risk classification consistency", () => {
    it("should classify all high-risk jurisdictions consistently", () => {
      const highRisk = ["IR", "KP", "SY", "CU", "RU", "MM", "BY", "VE", "SO", "SD", "YE", "ZW"];
      for (const j of highRisk) {
        expect(classifyJurisdictionRisk(j)).toBe("critical");
      }
    });

    it("should classify low-risk jurisdictions consistently", () => {
      const lowRisk = ["US", "UK", "SG", "JP", "CH", "CA", "AU"];
      for (const j of lowRisk) {
        expect(classifyJurisdictionRisk(j)).toBe("low");
      }
    });
  });

  describe("String normalization", () => {
    it("should normalize special characters", () => {
      expect(normalizeString("O'Brien")).toBe("obrien");
    });

    it("should normalize dashes", () => {
      expect(normalizeString("Kim Yong-nam")).toBe("kim yongnam");
    });

    it("should trim and collapse spaces", () => {
      expect(normalizeString("  Multiple   Spaces  ")).toBe("multiple spaces");
    });
  });
});
