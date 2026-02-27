import { HIGH_RISK_JURISDICTIONS, MEDIUM_RISK_JURISDICTIONS } from "../config.js";
import type { RiskLevelEnum } from "../schemas/common.js";
import type { JurisdictionProfile } from "../schemas/jurisdiction.js";

interface JurisdictionData {
  code: string;
  sanctionsPrograms: string[];
  complianceNotes: string[];
  fatfStatus: "member" | "grey_list" | "black_list" | "not_listed";
  corruptionIndex: number;
}

const JURISDICTION_DATABASE: Record<string, JurisdictionData> = {
  US: { code: "US", sanctionsPrograms: ["OFAC SDN", "OFAC Consolidated"], complianceNotes: ["Full FATF member", "Comprehensive AML framework"], fatfStatus: "member", corruptionIndex: 69 },
  EU: { code: "EU", sanctionsPrograms: ["EU Consolidated Sanctions"], complianceNotes: ["AMLD6 compliant", "EBA guidelines"], fatfStatus: "member", corruptionIndex: 65 },
  UK: { code: "UK", sanctionsPrograms: ["UK Sanctions List", "OFSI"], complianceNotes: ["Full FATF member", "Companies House UBO register"], fatfStatus: "member", corruptionIndex: 73 },
  CN: { code: "CN", sanctionsPrograms: ["Unreliable Entity List"], complianceNotes: ["FATF member", "Limited transparency concerns"], fatfStatus: "member", corruptionIndex: 42 },
  RU: { code: "RU", sanctionsPrograms: ["OFAC Russia SDN", "EU Russia Sanctions", "UK Russia Sanctions"], complianceNotes: ["Suspended from FATF", "Comprehensive Western sanctions"], fatfStatus: "grey_list", corruptionIndex: 28 },
  IR: { code: "IR", sanctionsPrograms: ["OFAC Iran SDN", "EU Iran Sanctions", "UN Iran Sanctions"], complianceNotes: ["FATF black list", "Comprehensive sanctions"], fatfStatus: "black_list", corruptionIndex: 24 },
  KP: { code: "KP", sanctionsPrograms: ["OFAC DPRK SDN", "UN DPRK Sanctions"], complianceNotes: ["FATF black list", "Total economic isolation"], fatfStatus: "black_list", corruptionIndex: 17 },
  SY: { code: "SY", sanctionsPrograms: ["OFAC Syria SDN", "EU Syria Sanctions"], complianceNotes: ["Comprehensive sanctions", "Active conflict zone"], fatfStatus: "black_list", corruptionIndex: 13 },
  CU: { code: "CU", sanctionsPrograms: ["OFAC Cuba Sanctions"], complianceNotes: ["US comprehensive embargo", "Limited financial access"], fatfStatus: "grey_list", corruptionIndex: 46 },
  VE: { code: "VE", sanctionsPrograms: ["OFAC Venezuela SDN"], complianceNotes: ["Sectoral sanctions", "Political instability"], fatfStatus: "grey_list", corruptionIndex: 14 },
  MM: { code: "MM", sanctionsPrograms: ["OFAC Myanmar SDN", "EU Myanmar Sanctions"], complianceNotes: ["Military regime sanctions", "FATF grey list"], fatfStatus: "grey_list", corruptionIndex: 23 },
  BY: { code: "BY", sanctionsPrograms: ["OFAC Belarus SDN", "EU Belarus Sanctions"], complianceNotes: ["Targeted sanctions", "Regime-linked restrictions"], fatfStatus: "grey_list", corruptionIndex: 39 },
  AF: { code: "AF", sanctionsPrograms: ["OFAC Taliban SDN"], complianceNotes: ["Taliban regime", "Extremely limited banking"], fatfStatus: "grey_list", corruptionIndex: 24 },
  AE: { code: "AE", sanctionsPrograms: [], complianceNotes: ["FATF member", "Dubai financial center"], fatfStatus: "member", corruptionIndex: 67 },
  SG: { code: "SG", sanctionsPrograms: [], complianceNotes: ["FATF member", "Strong AML framework"], fatfStatus: "member", corruptionIndex: 83 },
  HK: { code: "HK", sanctionsPrograms: [], complianceNotes: ["FATF member", "Gateway to China"], fatfStatus: "member", corruptionIndex: 76 },
  JP: { code: "JP", sanctionsPrograms: ["Japan METI List"], complianceNotes: ["FATF member", "Comprehensive compliance"], fatfStatus: "member", corruptionIndex: 73 },
  CH: { code: "CH", sanctionsPrograms: ["SECO Sanctions"], complianceNotes: ["FATF member", "Banking secrecy reforms"], fatfStatus: "member", corruptionIndex: 82 },
  CA: { code: "CA", sanctionsPrograms: ["OSFI Sanctions"], complianceNotes: ["FATF member", "Strong AML framework"], fatfStatus: "member", corruptionIndex: 74 },
  AU: { code: "AU", sanctionsPrograms: ["DFAT Sanctions"], complianceNotes: ["FATF member", "Comprehensive AML/CTF"], fatfStatus: "member", corruptionIndex: 75 },
};

export function assessJurisdiction(code: string): JurisdictionProfile {
  const data = JURISDICTION_DATABASE[code.toUpperCase()];

  if (data) {
    return {
      code: data.code,
      risk_level: classifyJurisdictionRisk(data.code),
      sanctions_programs: data.sanctionsPrograms,
      compliance_notes: data.complianceNotes,
      fatf_status: data.fatfStatus,
      corruption_index: data.corruptionIndex,
    };
  }

  // Unknown jurisdiction
  return {
    code: code.toUpperCase(),
    risk_level: "medium",
    sanctions_programs: [],
    compliance_notes: ["Jurisdiction data not available", "Manual review recommended"],
    fatf_status: "not_listed",
    corruption_index: undefined,
  };
}

export function classifyJurisdictionRisk(code: string): RiskLevelEnum {
  const upper = code.toUpperCase();
  if (HIGH_RISK_JURISDICTIONS.includes(upper)) return "critical";
  if (MEDIUM_RISK_JURISDICTIONS.includes(upper)) return "medium";
  return "low";
}

export function aggregateJurisdictionRisk(profiles: JurisdictionProfile[]): RiskLevelEnum {
  if (profiles.length === 0) return "none";

  const riskOrder: RiskLevelEnum[] = ["none", "low", "medium", "high", "critical"];
  let maxRisk = 0;

  for (const profile of profiles) {
    const idx = riskOrder.indexOf(profile.risk_level);
    if (idx > maxRisk) maxRisk = idx;
  }

  return riskOrder[maxRisk];
}

export function findHighestRiskJurisdiction(profiles: JurisdictionProfile[]): string {
  if (profiles.length === 0) return "none";

  const riskOrder: RiskLevelEnum[] = ["none", "low", "medium", "high", "critical"];
  let highest = profiles[0];

  for (const p of profiles) {
    if (riskOrder.indexOf(p.risk_level) > riskOrder.indexOf(highest.risk_level)) {
      highest = p;
    }
  }

  return highest.code;
}

export function generateJurisdictionSummary(
  profiles: JurisdictionProfile[],
  aggregateRisk: RiskLevelEnum,
): string {
  const highRisk = profiles.filter(
    (p) => p.risk_level === "critical" || p.risk_level === "high",
  );

  if (highRisk.length === 0) {
    return `${profiles.length} jurisdiction(s) assessed. Aggregate risk: ${aggregateRisk}. No high-risk jurisdictions detected.`;
  }

  return `${profiles.length} jurisdiction(s) assessed. Aggregate risk: ${aggregateRisk}. ${highRisk.length} high-risk jurisdiction(s): ${highRisk.map((p) => p.code).join(", ")}.`;
}

export function getKnownJurisdictions(): string[] {
  return Object.keys(JURISDICTION_DATABASE);
}
