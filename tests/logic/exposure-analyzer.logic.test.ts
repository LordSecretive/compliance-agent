import { describe, it, expect } from "vitest";
import {
  traceOwnershipChain,
  statusToRisk,
  aggregateChainRisk,
  countSanctionedConnections,
  generateRiskSummary,
} from "../../src/services/exposure-analyzer.js";

describe("Exposure Analyzer Logic Tests", () => {
  describe("traceOwnershipChain", () => {
    it("should return empty for unknown entity", () => {
      const chain = traceOwnershipChain("Totally Unknown Entity XYZ");
      expect(chain.length).toBe(0);
    });

    it("should find connections for known entity", () => {
      const chain = traceOwnershipChain("Petrochemical Trading Corp");
      expect(chain.length).toBeGreaterThan(0);
    });

    it("should respect depth limit", () => {
      const shallow = traceOwnershipChain("Ivan Petrov", 1);
      const deep = traceOwnershipChain("Ivan Petrov", 3);
      expect(shallow.length).toBeLessThanOrEqual(deep.length);
    });

    it("should not exceed max depth of 5", () => {
      const chain = traceOwnershipChain("Ivan Petrov", 10);
      for (const node of chain) {
        expect(node.depth).toBeLessThanOrEqual(5);
      }
    });

    it("should include required fields on each node", () => {
      const chain = traceOwnershipChain("Petrochemical Trading Corp");
      for (const node of chain) {
        expect(node.entityName).toBeTruthy();
        expect(node.entityType).toBeTruthy();
        expect(node.relationship).toBeTruthy();
        expect(node.screening_status).toBeTruthy();
        expect(node.risk_level).toBeTruthy();
        expect(node.depth).toBeGreaterThanOrEqual(0);
      }
    });

    it("should produce a non-empty chain for connected entities", () => {
      const chain = traceOwnershipChain("Ivan Petrov", 5);
      expect(chain.length).toBeGreaterThan(0);
      // Each node should have a valid entity name
      for (const node of chain) {
        expect(node.entityName.length).toBeGreaterThan(0);
      }
    });
  });

  describe("statusToRisk", () => {
    it("should map match to critical", () => {
      expect(statusToRisk("match")).toBe("critical");
    });
    it("should map escalate to high", () => {
      expect(statusToRisk("escalate")).toBe("high");
    });
    it("should map potential_match to medium", () => {
      expect(statusToRisk("potential_match")).toBe("medium");
    });
    it("should map clear to none", () => {
      expect(statusToRisk("clear")).toBe("none");
    });
  });

  describe("aggregateChainRisk", () => {
    it("should return none for empty chain", () => {
      expect(aggregateChainRisk([])).toBe("none");
    });

    it("should return highest risk from chain", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "clear" as const, risk_level: "none" as const, depth: 1 },
        { entityName: "B", entityType: "organization" as const, relationship: "sub", screening_status: "match" as const, risk_level: "critical" as const, depth: 2 },
      ];
      expect(aggregateChainRisk(nodes)).toBe("critical");
    });

    it("should handle single node", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "clear" as const, risk_level: "low" as const, depth: 1 },
      ];
      expect(aggregateChainRisk(nodes)).toBe("low");
    });
  });

  describe("countSanctionedConnections", () => {
    it("should return 0 for no sanctioned nodes", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "clear" as const, risk_level: "none" as const, depth: 1 },
      ];
      expect(countSanctionedConnections(nodes)).toBe(0);
    });

    it("should count match and escalate statuses", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "match" as const, risk_level: "critical" as const, depth: 1 },
        { entityName: "B", entityType: "organization" as const, relationship: "sub", screening_status: "escalate" as const, risk_level: "high" as const, depth: 2 },
        { entityName: "C", entityType: "organization" as const, relationship: "sub", screening_status: "clear" as const, risk_level: "none" as const, depth: 3 },
      ];
      expect(countSanctionedConnections(nodes)).toBe(2);
    });
  });

  describe("generateRiskSummary", () => {
    it("should describe no connections for empty chain", () => {
      const summary = generateRiskSummary("Test", [], "none");
      expect(summary).toContain("No ownership connections");
    });

    it("should mention connection count", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "clear" as const, risk_level: "none" as const, depth: 1 },
      ];
      const summary = generateRiskSummary("Test", nodes, "none");
      expect(summary).toContain("1 connection");
    });

    it("should mention aggregate risk", () => {
      const nodes = [
        { entityName: "A", entityType: "organization" as const, relationship: "sub", screening_status: "match" as const, risk_level: "critical" as const, depth: 1 },
      ];
      const summary = generateRiskSummary("Test", nodes, "critical");
      expect(summary).toContain("critical");
    });
  });
});
