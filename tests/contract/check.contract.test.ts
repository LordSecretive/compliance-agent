import { describe, it, expect } from "vitest";
import { CheckInput, CheckOutput, MatchEvidence } from "../../src/schemas/check.js";

describe("Check Contract Tests", () => {
  describe("CheckInput schema", () => {
    it("should accept valid input with all fields", () => {
      const result = CheckInput.safeParse({
        entityName: "Ivan Petrov",
        entityType: "individual",
        identifiers: ["PASSPORT-123"],
        addresses: ["Moscow, Russia"],
        jurisdictions: ["RU"],
        listSources: ["ofac_sdn", "eu_sanctions"],
      });
      expect(result.success).toBe(true);
    });

    it("should accept minimal input with only entityName", () => {
      const result = CheckInput.safeParse({ entityName: "Test Corp" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.entityType).toBe("individual");
        expect(result.data.identifiers).toEqual([]);
        expect(result.data.addresses).toEqual([]);
      }
    });

    it("should reject missing entityName", () => {
      expect(CheckInput.safeParse({}).success).toBe(false);
    });

    it("should reject empty entityName", () => {
      expect(CheckInput.safeParse({ entityName: "" }).success).toBe(false);
    });

    it("should reject invalid entityType", () => {
      expect(CheckInput.safeParse({ entityName: "Test", entityType: "robot" }).success).toBe(false);
    });

    it("should reject invalid listSource", () => {
      expect(CheckInput.safeParse({ entityName: "Test", listSources: ["fake_list"] }).success).toBe(false);
    });

    it("should accept all entity types", () => {
      for (const t of ["individual", "organization", "vessel", "aircraft"]) {
        expect(CheckInput.safeParse({ entityName: "Test", entityType: t }).success).toBe(true);
      }
    });
  });

  describe("CheckOutput schema", () => {
    const validOutput = {
      entityName: "Test Entity",
      entityType: "individual",
      screening_status: "clear",
      match_confidence: 0,
      risk_level: "none",
      matches: [],
      screened_lists: ["ofac_sdn"],
      evidence_bundle: {
        total_lists_checked: 1,
        total_matches: 0,
        highest_match_score: 0,
        recommendation: "approve",
      },
      confidence: 0.9,
      freshness: { timestampMs: Date.now(), ageMs: 0, source: "compliance-oracle" },
    };

    it("should accept valid output", () => {
      expect(CheckOutput.safeParse(validOutput).success).toBe(true);
    });

    it("should reject missing screening_status", () => {
      const { screening_status, ...incomplete } = validOutput;
      expect(CheckOutput.safeParse(incomplete).success).toBe(false);
    });

    it("should reject invalid screening_status", () => {
      expect(CheckOutput.safeParse({ ...validOutput, screening_status: "blocked" }).success).toBe(false);
    });

    it("should accept all screening statuses", () => {
      for (const s of ["clear", "match", "potential_match", "escalate"]) {
        expect(CheckOutput.safeParse({ ...validOutput, screening_status: s }).success).toBe(true);
      }
    });

    it("should accept all recommendations", () => {
      for (const r of ["approve", "review", "reject", "escalate"]) {
        const out = { ...validOutput, evidence_bundle: { ...validOutput.evidence_bundle, recommendation: r } };
        expect(CheckOutput.safeParse(out).success).toBe(true);
      }
    });

    it("should reject confidence > 1", () => {
      expect(CheckOutput.safeParse({ ...validOutput, confidence: 1.5 }).success).toBe(false);
    });
  });

  describe("MatchEvidence schema", () => {
    it("should accept valid evidence", () => {
      const result = MatchEvidence.safeParse({
        listSource: "ofac_sdn",
        listedName: "Ivan Petrov",
        matchScore: 0.95,
        matchType: "exact",
        listingDate: "2022-03-15",
        listingReason: "Sanctions",
      });
      expect(result.success).toBe(true);
    });

    it("should reject matchScore > 1", () => {
      expect(MatchEvidence.safeParse({
        listSource: "ofac_sdn", listedName: "Test", matchScore: 1.5, matchType: "exact",
      }).success).toBe(false);
    });

    it("should accept all match types", () => {
      for (const t of ["exact", "fuzzy", "alias", "phonetic"]) {
        expect(MatchEvidence.safeParse({
          listSource: "ofac_sdn", listedName: "Test", matchScore: 0.5, matchType: t,
        }).success).toBe(true);
      }
    });

    it("should reject empty listedName", () => {
      expect(MatchEvidence.safeParse({
        listSource: "ofac_sdn", listedName: "", matchScore: 0.5, matchType: "exact",
      }).success).toBe(false);
    });
  });
});
