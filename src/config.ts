export const RISK_LEVELS = ["none", "low", "medium", "high", "critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const SCREENING_STATUSES = ["clear", "match", "potential_match", "escalate"] as const;
export type ScreeningStatus = (typeof SCREENING_STATUSES)[number];

export const ENTITY_TYPES = ["individual", "organization", "vessel", "aircraft"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const LIST_SOURCES = [
  "ofac_sdn",
  "ofac_consolidated",
  "eu_sanctions",
  "un_sanctions",
  "uk_sanctions",
  "pep_global",
  "pep_domestic",
  "interpol_notices",
] as const;
export type ListSource = (typeof LIST_SOURCES)[number];

export const JURISDICTIONS = [
  "US", "EU", "UK", "CN", "RU", "IR", "KP", "SY", "CU", "VE",
  "MM", "BY", "AF", "IQ", "LB", "LY", "SO", "SD", "YE", "ZW",
  "AE", "SG", "HK", "JP", "CH", "CA", "AU", "BR", "IN", "ZA",
] as const;
export type Jurisdiction = (typeof JURISDICTIONS)[number];

export const HIGH_RISK_JURISDICTIONS: readonly string[] = [
  "IR", "KP", "SY", "CU", "RU", "MM", "BY", "VE", "SO", "SD", "YE", "ZW",
];

export const MEDIUM_RISK_JURISDICTIONS: readonly string[] = [
  "CN", "AF", "IQ", "LB", "LY",
];

export const MATCH_THRESHOLDS = {
  exact: 0.95,
  high: 0.80,
  potential: 0.60,
  minimum: 0.40,
} as const;

export const ENDPOINT_PRICES = {
  check: 200_000,          // $0.20 in USDC (6 decimals)
  exposureChain: 300_000,  // $0.30
  jurisdictionRisk: 100_000, // $0.10
} as const;

export const CACHE_TTL_MS = parseInt(process.env.CACHE_TTL_MS ?? "300000", 10); // 5 min
export const PORT = parseInt(process.env.PORT ?? "3000", 10);
export const MAX_OWNERSHIP_DEPTH = 5;
