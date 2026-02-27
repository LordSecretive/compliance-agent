import { z } from "zod";

export const RiskLevelEnum = z.enum(["none", "low", "medium", "high", "critical"]);
export type RiskLevelEnum = z.infer<typeof RiskLevelEnum>;

export const ScreeningStatusEnum = z.enum(["clear", "match", "potential_match", "escalate"]);
export type ScreeningStatusEnum = z.infer<typeof ScreeningStatusEnum>;

export const EntityTypeEnum = z.enum(["individual", "organization", "vessel", "aircraft"]);
export type EntityTypeEnum = z.infer<typeof EntityTypeEnum>;

export const ListSourceEnum = z.enum([
  "ofac_sdn",
  "ofac_consolidated",
  "eu_sanctions",
  "un_sanctions",
  "uk_sanctions",
  "pep_global",
  "pep_domestic",
  "interpol_notices",
]);
export type ListSourceEnum = z.infer<typeof ListSourceEnum>;

export const FreshnessMeta = z.object({
  timestampMs: z.number().int().nonnegative(),
  ageMs: z.number().int().nonnegative(),
  source: z.string().min(1),
});
export type FreshnessMeta = z.infer<typeof FreshnessMeta>;

export const ConfidenceScore = z.number().min(0).max(1);
export type ConfidenceScore = z.infer<typeof ConfidenceScore>;
