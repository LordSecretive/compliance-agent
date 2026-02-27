import { z } from "zod";
import { RiskLevelEnum, FreshnessMeta, ConfidenceScore } from "./common.js";

export const JurisdictionInput = z.object({
  jurisdictions: z.array(z.string().min(1)).min(1),
});
export type JurisdictionInput = z.infer<typeof JurisdictionInput>;

export const JurisdictionProfile = z.object({
  code: z.string().min(1),
  risk_level: RiskLevelEnum,
  sanctions_programs: z.array(z.string()),
  compliance_notes: z.array(z.string()),
  fatf_status: z.enum(["member", "grey_list", "black_list", "not_listed"]),
  corruption_index: z.number().min(0).max(100).optional(),
});
export type JurisdictionProfile = z.infer<typeof JurisdictionProfile>;

export const JurisdictionOutput = z.object({
  jurisdictions: z.array(JurisdictionProfile).min(1),
  aggregate_risk: RiskLevelEnum,
  highest_risk_jurisdiction: z.string().min(1),
  risk_summary: z.string().min(1),
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type JurisdictionOutput = z.infer<typeof JurisdictionOutput>;
