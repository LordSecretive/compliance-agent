import { z } from "zod";
import {
  RiskLevelEnum,
  ScreeningStatusEnum,
  FreshnessMeta,
  ConfidenceScore,
} from "./common.js";

export const ExposureInput = z.object({
  entityName: z.string().min(1),
  ownershipDepth: z.coerce.number().int().min(1).max(5).optional().default(3),
});
export type ExposureInput = z.infer<typeof ExposureInput>;

export const OwnershipNode = z.object({
  entityName: z.string().min(1),
  entityType: z.enum(["individual", "organization", "vessel", "aircraft"]),
  relationship: z.string().min(1),
  ownershipPct: z.number().min(0).max(100).optional(),
  jurisdiction: z.string().optional(),
  screening_status: ScreeningStatusEnum,
  risk_level: RiskLevelEnum,
  depth: z.number().int().nonnegative(),
});
export type OwnershipNode = z.infer<typeof OwnershipNode>;

export const ExposureOutput = z.object({
  entityName: z.string().min(1),
  exposure_chain: z.array(OwnershipNode),
  aggregate_risk: RiskLevelEnum,
  max_depth_reached: z.number().int().nonnegative(),
  sanctioned_connections: z.number().int().nonnegative(),
  pep_connections: z.number().int().nonnegative(),
  risk_summary: z.string().min(1),
  confidence: ConfidenceScore,
  freshness: FreshnessMeta,
});
export type ExposureOutput = z.infer<typeof ExposureOutput>;
