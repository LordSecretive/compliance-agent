import { z } from "zod";
import {
  EntityTypeEnum,
  ListSourceEnum,
  ScreeningStatusEnum,
  RiskLevelEnum,
  FreshnessMeta,
  ConfidenceScore,
} from "./common.js";

export const CheckInput = z.object({
  entityName: z.string().min(1),
  entityType: EntityTypeEnum.optional().default("individual"),
  identifiers: z.array(z.string()).optional().default([]),
  addresses: z.array(z.string()).optional().default([]),
  jurisdictions: z.array(z.string()).optional().default([]),
  listSources: z.array(ListSourceEnum).optional(),
});
export type CheckInput = z.infer<typeof CheckInput>;

export const MatchEvidence = z.object({
  listSource: ListSourceEnum,
  listedName: z.string().min(1),
  matchScore: z.number().min(0).max(1),
  matchType: z.enum(["exact", "fuzzy", "alias", "phonetic"]),
  listingDate: z.string().optional(),
  listingReason: z.string().optional(),
  additionalInfo: z.record(z.string(), z.string()).optional(),
});
export type MatchEvidence = z.infer<typeof MatchEvidence>;

export const CheckOutput = z.object({
  entityName: z.string().min(1),
  entityType: EntityTypeEnum,
  screening_status: ScreeningStatusEnum,
  match_confidence: ConfidenceScore,
  risk_level: RiskLevelEnum,
  matches: z.array(MatchEvidence),
  screened_lists: z.array(ListSourceEnum),
  evidence_bundle: z.object({
    total_lists_checked: z.number().int().positive(),
    total_matches: z.number().int().nonnegative(),
    highest_match_score: z.number().min(0).max(1),
    recommendation: z.enum(["approve", "review", "reject", "escalate"]),
  }),
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type CheckOutput = z.infer<typeof CheckOutput>;
