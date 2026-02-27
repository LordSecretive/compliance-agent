import { describe, it, expect } from "vitest";
import {
  assessJurisdiction,
  classifyJurisdictionRisk,
  aggregateJurisdictionRisk,
  findHighestRiskJurisdiction,
  generateJurisdictionSummary,
  getKnownJurisdictions,
} from "../../src/services/jurisdiction-assessor.js";

describe("Jurisdiction Assessor Logic Tests", () => {
  describe("classifyJurisdictionRisk", () => {
    it("should classify high-risk jurisdictions as critical", () => {
      for (const j of ["IR", "KP", "SY", "CU", "RU"]) {
        expect(classifyJurisdictionRisk(j)).toBe("critical");
      }
    });

    it("should classify medium-risk as medium", () => {
      for (const j of ["CN", "AF", "IQ"]) {
        expect(classifyJurisdictionRisk(j)).toBe("medium");
      }
    });

    it("should classify safe jurisdictions as low", () => {
      for (const j of ["US", "UK", "EU", "SG", "JP"]) {
        expect(classifyJurisdictionRisk(j)).toBe("low");
      }
    });

    it("should be case-insensitive", () => {
      expect(classifyJurisdictionRisk("ir")).toBe("critical");
      expect(classifyJurisdictionRisk("us")).toBe("low");
    });
  });

  describe("assessJurisdiction", () => {
    it("should return complete profile for known jurisdiction", () => {
      const profile = assessJurisdiction("US");
      expect(profile.code).toBe("US");
      expect(profile.risk_level).toBe("low");
      expect(profile.sanctions_programs.length).toBeGreaterThan(0);
      expect(profile.fatf_status).toBe("member");
      expect(profile.corruption_index).toBeDefined();
    });

    it("should return critical risk for Iran", () => {
      const profile = assessJurisdiction("IR");
      expect(profile.risk_level).toBe("critical");
      expect(profile.fatf_status).toBe("black_list");
    });

    it("should handle unknown jurisdiction", () => {
      const profile = assessJurisdiction("XX");
      expect(profile.code).toBe("XX");
      expect(profile.risk_level).toBe("medium");
      expect(profile.fatf_status).toBe("not_listed");
    });

    it("should be case-insensitive", () => {
      const profile = assessJurisdiction("us");
      expect(profile.code).toBe("US");
    });
  });

  describe("aggregateJurisdictionRisk", () => {
    it("should return none for empty array", () => {
      expect(aggregateJurisdictionRisk([])).toBe("none");
    });

    it("should return highest risk from profiles", () => {
      const profiles = [
        assessJurisdiction("US"),
        assessJurisdiction("IR"),
      ];
      expect(aggregateJurisdictionRisk(profiles)).toBe("critical");
    });

    it("should return low for all low-risk jurisdictions", () => {
      const profiles = [assessJurisdiction("US"), assessJurisdiction("UK")];
      expect(aggregateJurisdictionRisk(profiles)).toBe("low");
    });
  });

  describe("findHighestRiskJurisdiction", () => {
    it("should return none for empty array", () => {
      expect(findHighestRiskJurisdiction([])).toBe("none");
    });

    it("should find the highest risk jurisdiction", () => {
      const profiles = [assessJurisdiction("US"), assessJurisdiction("KP")];
      expect(findHighestRiskJurisdiction(profiles)).toBe("KP");
    });
  });

  describe("generateJurisdictionSummary", () => {
    it("should mention jurisdiction count", () => {
      const profiles = [assessJurisdiction("US")];
      const summary = generateJurisdictionSummary(profiles, "low");
      expect(summary).toContain("1 jurisdiction");
    });

    it("should mention high-risk jurisdictions when present", () => {
      const profiles = [assessJurisdiction("US"), assessJurisdiction("IR")];
      const summary = generateJurisdictionSummary(profiles, "critical");
      expect(summary).toContain("high-risk");
      expect(summary).toContain("IR");
    });

    it("should note no high-risk when all are safe", () => {
      const profiles = [assessJurisdiction("US"), assessJurisdiction("UK")];
      const summary = generateJurisdictionSummary(profiles, "low");
      expect(summary).toContain("No high-risk");
    });
  });

  describe("getKnownJurisdictions", () => {
    it("should return non-empty list", () => {
      expect(getKnownJurisdictions().length).toBeGreaterThan(0);
    });
    it("should include US", () => {
      expect(getKnownJurisdictions()).toContain("US");
    });
  });
});
