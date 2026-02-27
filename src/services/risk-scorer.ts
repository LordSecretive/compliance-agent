import type { RiskLevelEnum } from "../schemas/common.js";
import type { MatchEvidence } from "../schemas/check.js";

export function calculateEntityRisk(
  matches: MatchEvidence[],
  highestScore: number,
): RiskLevelEnum {
  if (matches.length === 0) return "none";
  if (highestScore >= 0.95) return "critical";
  if (highestScore >= 0.80) return "high";
  if (highestScore >= 0.60) return "medium";
  if (highestScore >= 0.40) return "low";
  return "none";
}

export function riskToNumeric(risk: RiskLevelEnum): number {
  const map: Record<RiskLevelEnum, number> = {
    none: 0,
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };
  return map[risk];
}

export function numericToRisk(value: number): RiskLevelEnum {
  if (value >= 4) return "critical";
  if (value >= 3) return "high";
  if (value >= 2) return "medium";
  if (value >= 1) return "low";
  return "none";
}

export function combineRisks(risks: RiskLevelEnum[]): RiskLevelEnum {
  if (risks.length === 0) return "none";
  const max = Math.max(...risks.map(riskToNumeric));
  return numericToRisk(max);
}

export function shouldEscalate(risk: RiskLevelEnum, matchCount: number): boolean {
  if (risk === "critical") return true;
  if (risk === "high" && matchCount >= 2) return true;
  return false;
}
