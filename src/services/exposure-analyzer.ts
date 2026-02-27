import type { OwnershipNode } from "../schemas/exposure.js";
import type { RiskLevelEnum, ScreeningStatusEnum } from "../schemas/common.js";
import { screenEntity, determineScreeningStatus } from "./entity-matcher.js";
import { MAX_OWNERSHIP_DEPTH } from "../config.js";

interface OwnershipRecord {
  parentEntity: string;
  childEntity: string;
  relationship: string;
  ownershipPct: number;
  entityType: "individual" | "organization" | "vessel" | "aircraft";
  jurisdiction: string;
}

const OWNERSHIP_DATABASE: OwnershipRecord[] = [
  {
    parentEntity: "Petrochemical Trading Corp",
    childEntity: "PetroGas Holdings",
    relationship: "subsidiary",
    ownershipPct: 100,
    entityType: "organization",
    jurisdiction: "IR",
  },
  {
    parentEntity: "PetroGas Holdings",
    childEntity: "EuroFuel Distribution GmbH",
    relationship: "subsidiary",
    ownershipPct: 75,
    entityType: "organization",
    jurisdiction: "EU",
  },
  {
    parentEntity: "Global Defense Systems Ltd",
    childEntity: "Baltic Arms Trading",
    relationship: "subsidiary",
    ownershipPct: 80,
    entityType: "organization",
    jurisdiction: "BY",
  },
  {
    parentEntity: "Baltic Arms Trading",
    childEntity: "Tech Components International",
    relationship: "subsidiary",
    ownershipPct: 60,
    entityType: "organization",
    jurisdiction: "UK",
  },
  {
    parentEntity: "Ivan Petrov",
    childEntity: "Kremlin Capital Management",
    relationship: "beneficial_owner",
    ownershipPct: 51,
    entityType: "organization",
    jurisdiction: "RU",
  },
  {
    parentEntity: "Kremlin Capital Management",
    childEntity: "Arctic Shipping LLC",
    relationship: "subsidiary",
    ownershipPct: 90,
    entityType: "organization",
    jurisdiction: "RU",
  },
  {
    parentEntity: "Ahmad Al-Rashid",
    childEntity: "Levant Import Export",
    relationship: "beneficial_owner",
    ownershipPct: 45,
    entityType: "organization",
    jurisdiction: "SY",
  },
  {
    parentEntity: "Minister Chen Wei",
    childEntity: "Jade Dragon Holdings",
    relationship: "beneficial_owner",
    ownershipPct: 30,
    entityType: "organization",
    jurisdiction: "CN",
  },
];

export function traceOwnershipChain(
  entityName: string,
  maxDepth: number = 3,
): OwnershipNode[] {
  const effectiveDepth = Math.min(maxDepth, MAX_OWNERSHIP_DEPTH);
  const nodes: OwnershipNode[] = [];
  const visited = new Set<string>();

  function traverse(name: string, depth: number): void {
    if (depth > effectiveDepth || visited.has(name.toLowerCase())) return;
    visited.add(name.toLowerCase());

    const children = OWNERSHIP_DATABASE.filter(
      (r) => r.parentEntity.toLowerCase() === name.toLowerCase(),
    );

    for (const child of children) {
      const matches = screenEntity(child.childEntity);
      const status = determineScreeningStatus(matches);
      const riskLevel = statusToRisk(status);

      nodes.push({
        entityName: child.childEntity,
        entityType: child.entityType,
        relationship: child.relationship,
        ownershipPct: child.ownershipPct,
        jurisdiction: child.jurisdiction,
        screening_status: status,
        risk_level: riskLevel,
        depth,
      });

      traverse(child.childEntity, depth + 1);
    }

    // Also check upward ownership
    const parents = OWNERSHIP_DATABASE.filter(
      (r) => r.childEntity.toLowerCase() === name.toLowerCase(),
    );

    for (const parent of parents) {
      const matches = screenEntity(parent.parentEntity);
      const status = determineScreeningStatus(matches);
      const riskLevel = statusToRisk(status);

      nodes.push({
        entityName: parent.parentEntity,
        entityType: parent.entityType,
        relationship: `${parent.relationship}_of`,
        ownershipPct: parent.ownershipPct,
        jurisdiction: parent.jurisdiction,
        screening_status: status,
        risk_level: riskLevel,
        depth,
      });

      traverse(parent.parentEntity, depth + 1);
    }
  }

  traverse(entityName, 1);
  return nodes;
}

export function statusToRisk(status: ScreeningStatusEnum): RiskLevelEnum {
  switch (status) {
    case "match": return "critical";
    case "escalate": return "high";
    case "potential_match": return "medium";
    case "clear": return "none";
  }
}

export function aggregateChainRisk(nodes: OwnershipNode[]): RiskLevelEnum {
  if (nodes.length === 0) return "none";

  const riskOrder: RiskLevelEnum[] = ["none", "low", "medium", "high", "critical"];
  let maxRisk = 0;

  for (const node of nodes) {
    const idx = riskOrder.indexOf(node.risk_level);
    if (idx > maxRisk) maxRisk = idx;
  }

  return riskOrder[maxRisk];
}

export function countSanctionedConnections(nodes: OwnershipNode[]): number {
  return nodes.filter(
    (n) => n.screening_status === "match" || n.screening_status === "escalate",
  ).length;
}

export function countPepConnections(nodes: OwnershipNode[]): number {
  return nodes.filter((n) => {
    const matches = screenEntity(n.entityName);
    return matches.some(
      (m) => m.listSource === "pep_global" || m.listSource === "pep_domestic",
    );
  }).length;
}

export function generateRiskSummary(
  entityName: string,
  nodes: OwnershipNode[],
  aggregateRisk: RiskLevelEnum,
): string {
  const sanctioned = countSanctionedConnections(nodes);
  const pep = countPepConnections(nodes);

  if (nodes.length === 0) {
    return `No ownership connections found for ${entityName}.`;
  }

  const parts = [`Ownership analysis for ${entityName}: ${nodes.length} connection(s) found.`];
  if (sanctioned > 0) parts.push(`${sanctioned} sanctioned connection(s).`);
  if (pep > 0) parts.push(`${pep} PEP connection(s).`);
  parts.push(`Aggregate risk: ${aggregateRisk}.`);

  return parts.join(" ");
}
