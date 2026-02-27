import { describe, it, expect } from "vitest";
import { JurisdictionInput, JurisdictionOutput, JurisdictionProfile } from "../../src/schemas/jurisdiction.js";

describe("Jurisdiction Contract Tests", () => {
  describe("JurisdictionInput schema", () => {
    it("should accept valid input", () => {
      const result = JurisdictionInput.safeParse({ jurisdictions: ["US", "UK"] });
      expect(result.success).toBe(true);
    });

    it("should reject empty jurisdictions array", () => {
      expect(JurisdictionInput.safeParse({ jurisdictions: [] }).success).toBe(false);
    });

    it("should reject missing jurisdictions", () => {
      expect(JurisdictionInput.safeParse({}).success).toBe(false);
    });

    it("should reject empty string in jurisdictions", () => {
      expect(JurisdictionInput.safeParse({ jurisdictions: [""] }).success).toBe(false);
    });
  });

  describe("JurisdictionOutput schema", () => {
    const validOutput = {
      jurisdictions: [{
        code: "US",
        risk_level: "low",
        sanctions_programs: ["OFAC SDN"],
        compliance_notes: ["Full FATF member"],
        fatf_status: "member",
        corruption_index: 69,
      }],
      aggregate_risk: "low",
      highest_risk_jurisdiction: "US",
      risk_summary: "1 jurisdiction assessed.",
      confidence: 0.9,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "compliance-oracle" },
    };

    it("should accept valid output", () => {
      expect(JurisdictionOutput.safeParse(validOutput).success).toBe(true);
    });

    it("should reject empty jurisdictions array", () => {
      expect(JurisdictionOutput.safeParse({ ...validOutput, jurisdictions: [] }).success).toBe(false);
    });

    it("should reject invalid aggregate_risk", () => {
      expect(JurisdictionOutput.safeParse({ ...validOutput, aggregate_risk: "extreme" }).success).toBe(false);
    });

    it("should reject empty risk_summary", () => {
      expect(JurisdictionOutput.safeParse({ ...validOutput, risk_summary: "" }).success).toBe(false);
    });
  });

  describe("JurisdictionProfile schema", () => {
    it("should accept valid profile", () => {
      const result = JurisdictionProfile.safeParse({
        code: "IR",
        risk_level: "critical",
        sanctions_programs: ["OFAC Iran SDN"],
        compliance_notes: ["FATF black list"],
        fatf_status: "black_list",
        corruption_index: 24,
      });
      expect(result.success).toBe(true);
    });

    it("should accept all FATF statuses", () => {
      for (const s of ["member", "grey_list", "black_list", "not_listed"]) {
        expect(JurisdictionProfile.safeParse({
          code: "XX", risk_level: "low", sanctions_programs: [],
          compliance_notes: [], fatf_status: s,
        }).success).toBe(true);
      }
    });

    it("should reject corruption_index > 100", () => {
      expect(JurisdictionProfile.safeParse({
        code: "XX", risk_level: "low", sanctions_programs: [],
        compliance_notes: [], fatf_status: "member", corruption_index: 101,
      }).success).toBe(false);
    });

    it("should accept optional corruption_index", () => {
      expect(JurisdictionProfile.safeParse({
        code: "XX", risk_level: "low", sanctions_programs: [],
        compliance_notes: [], fatf_status: "member",
      }).success).toBe(true);
    });
  });
});
