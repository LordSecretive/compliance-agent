import { describe, it, expect } from "vitest";
import {
  normalizeString,
  calculateMatchScore,
  determineMatchType,
  screenEntity,
  determineScreeningStatus,
  determineRecommendation,
  getDatabase,
} from "../../src/services/entity-matcher.js";

describe("Entity Matcher Logic Tests", () => {
  describe("normalizeString", () => {
    it("should lowercase", () => {
      expect(normalizeString("HELLO")).toBe("hello");
    });
    it("should trim whitespace", () => {
      expect(normalizeString("  hello  ")).toBe("hello");
    });
    it("should remove special characters", () => {
      expect(normalizeString("hello-world!")).toBe("helloworld");
    });
    it("should collapse multiple spaces", () => {
      expect(normalizeString("hello   world")).toBe("hello world");
    });
  });

  describe("calculateMatchScore", () => {
    it("should return 1.0 for exact match", () => {
      expect(calculateMatchScore("Ivan Petrov", "Ivan Petrov")).toBe(1.0);
    });
    it("should return 1.0 for case-insensitive exact match", () => {
      expect(calculateMatchScore("ivan petrov", "IVAN PETROV")).toBe(1.0);
    });
    it("should return high score for partial match", () => {
      const score = calculateMatchScore("Ivan", "Ivan Petrov");
      expect(score).toBeGreaterThan(0.5);
    });
    it("should return low score for completely different names", () => {
      const score = calculateMatchScore("John Smith", "XYZ Corporation");
      expect(score).toBeLessThan(0.5);
    });
    it("should be between 0 and 1", () => {
      const score = calculateMatchScore("Test Name", "Other Name");
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });
    it("should handle containment matches", () => {
      const score = calculateMatchScore("Petrov", "Ivan Petrov");
      expect(score).toBeGreaterThan(0.6);
    });
  });

  describe("determineMatchType", () => {
    it("should return exact for scores >= 0.95", () => {
      expect(determineMatchType(0.95)).toBe("exact");
      expect(determineMatchType(1.0)).toBe("exact");
    });
    it("should return fuzzy for scores >= 0.80", () => {
      expect(determineMatchType(0.80)).toBe("fuzzy");
      expect(determineMatchType(0.94)).toBe("fuzzy");
    });
    it("should return alias for scores >= 0.60", () => {
      expect(determineMatchType(0.60)).toBe("alias");
      expect(determineMatchType(0.79)).toBe("alias");
    });
    it("should return phonetic for lower scores", () => {
      expect(determineMatchType(0.40)).toBe("phonetic");
      expect(determineMatchType(0.59)).toBe("phonetic");
    });
  });

  describe("screenEntity", () => {
    it("should find exact match for known sanctioned entity", () => {
      const matches = screenEntity("Ivan Petrov");
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matchScore).toBeGreaterThan(0.8);
    });

    it("should return empty for clearly clean entity", () => {
      const matches = screenEntity("Totally Unknown Random Name XYZ123");
      expect(matches.length).toBe(0);
    });

    it("should filter by list sources", () => {
      const matches = screenEntity("Ivan Petrov", ["eu_sanctions"]);
      const allFromEu = matches.every((m) => m.listSource === "eu_sanctions");
      expect(allFromEu).toBe(true);
    });

    it("should sort by matchScore descending", () => {
      const matches = screenEntity("Petrov");
      for (let i = 1; i < matches.length; i++) {
        expect(matches[i].matchScore).toBeLessThanOrEqual(matches[i - 1].matchScore);
      }
    });

    it("should find PEP entries", () => {
      const matches = screenEntity("Minister Chen Wei");
      expect(matches.length).toBeGreaterThan(0);
      expect(matches.some((m) => m.listSource === "pep_global")).toBe(true);
    });

    it("should match aliases", () => {
      const matches = screenEntity("PTC Corp");
      expect(matches.length).toBeGreaterThan(0);
    });

    it("should find vessel entries", () => {
      const matches = screenEntity("MV Dark Star");
      expect(matches.length).toBeGreaterThan(0);
    });
  });

  describe("determineScreeningStatus", () => {
    it("should return clear for no matches", () => {
      expect(determineScreeningStatus([])).toBe("clear");
    });
    it("should return match for high score", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "Test", matchScore: 0.98, matchType: "exact" as const }];
      expect(determineScreeningStatus(matches)).toBe("match");
    });
    it("should return escalate for high-but-not-exact score", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "Test", matchScore: 0.85, matchType: "fuzzy" as const }];
      expect(determineScreeningStatus(matches)).toBe("escalate");
    });
    it("should return potential_match for moderate score", () => {
      const matches = [{ listSource: "ofac_sdn" as const, listedName: "Test", matchScore: 0.65, matchType: "alias" as const }];
      expect(determineScreeningStatus(matches)).toBe("potential_match");
    });
  });

  describe("determineRecommendation", () => {
    it("should recommend approve for clear", () => {
      expect(determineRecommendation("clear")).toBe("approve");
    });
    it("should recommend review for potential_match", () => {
      expect(determineRecommendation("potential_match")).toBe("review");
    });
    it("should recommend reject for match", () => {
      expect(determineRecommendation("match")).toBe("reject");
    });
    it("should recommend escalate for escalate", () => {
      expect(determineRecommendation("escalate")).toBe("escalate");
    });
  });

  describe("getDatabase", () => {
    it("should return non-empty database", () => {
      expect(getDatabase().length).toBeGreaterThan(0);
    });
    it("should have entries with required fields", () => {
      for (const entry of getDatabase()) {
        expect(entry.name).toBeTruthy();
        expect(entry.listSource).toBeTruthy();
        expect(entry.listingDate).toBeTruthy();
      }
    });
  });
});
