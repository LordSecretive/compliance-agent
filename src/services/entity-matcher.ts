import { MATCH_THRESHOLDS, LIST_SOURCES } from "../config.js";
import type { ListSource, ScreeningStatus } from "../config.js";
import type { MatchEvidence } from "../schemas/check.js";
import type { ScreeningStatusEnum } from "../schemas/common.js";

export interface SanctionsEntry {
  name: string;
  aliases: string[];
  listSource: ListSource;
  entityType: string;
  listingDate: string;
  listingReason: string;
  jurisdiction: string;
}

const SANCTIONS_DATABASE: SanctionsEntry[] = [
  {
    name: "Ivan Petrov",
    aliases: ["Ivan P.", "I. Petrov"],
    listSource: "ofac_sdn",
    entityType: "individual",
    listingDate: "2022-03-15",
    listingReason: "Executive order sanctions",
    jurisdiction: "RU",
  },
  {
    name: "Petrochemical Trading Corp",
    aliases: ["PTC Corp", "Petrochem Trading"],
    listSource: "eu_sanctions",
    entityType: "organization",
    listingDate: "2023-01-10",
    listingReason: "Energy sector sanctions",
    jurisdiction: "IR",
  },
  {
    name: "Kim Yong-nam",
    aliases: ["Kim Yongnam", "Y.N. Kim"],
    listSource: "un_sanctions",
    entityType: "individual",
    listingDate: "2017-09-01",
    listingReason: "WMD proliferation",
    jurisdiction: "KP",
  },
  {
    name: "Global Defense Systems Ltd",
    aliases: ["GDS Ltd", "Global Defence"],
    listSource: "uk_sanctions",
    entityType: "organization",
    listingDate: "2022-06-20",
    listingReason: "Arms trade violations",
    jurisdiction: "BY",
  },
  {
    name: "Ahmad Al-Rashid",
    aliases: ["A. Rashid", "Ahmad Rashid"],
    listSource: "ofac_consolidated",
    entityType: "individual",
    listingDate: "2021-11-05",
    listingReason: "Terrorism financing",
    jurisdiction: "SY",
  },
  {
    name: "Minister Chen Wei",
    aliases: ["Chen Wei", "Wei Chen"],
    listSource: "pep_global",
    entityType: "individual",
    listingDate: "2020-01-01",
    listingReason: "Politically exposed person - government official",
    jurisdiction: "CN",
  },
  {
    name: "Senator Maria Gonzalez",
    aliases: ["M. Gonzalez", "Maria G."],
    listSource: "pep_domestic",
    entityType: "individual",
    listingDate: "2019-06-15",
    listingReason: "Politically exposed person - elected official",
    jurisdiction: "VE",
  },
  {
    name: "Vessel MV Dark Star",
    aliases: ["Dark Star", "MV DarkStar"],
    listSource: "ofac_sdn",
    entityType: "vessel",
    listingDate: "2023-04-01",
    listingReason: "Sanctions evasion - oil transport",
    jurisdiction: "IR",
  },
];

export function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

export function calculateMatchScore(query: string, target: string): number {
  const normQuery = normalizeString(query);
  const normTarget = normalizeString(target);

  if (normQuery === normTarget) return 1.0;

  // Check containment
  if (normTarget.includes(normQuery) || normQuery.includes(normTarget)) {
    const lenRatio = Math.min(normQuery.length, normTarget.length) /
      Math.max(normQuery.length, normTarget.length);
    return Math.round(Math.min(0.95, 0.7 + lenRatio * 0.25) * 10000) / 10000;
  }

  // Token overlap scoring
  const queryTokens = normQuery.split(" ");
  const targetTokens = normTarget.split(" ");
  let matchedTokens = 0;

  for (const qt of queryTokens) {
    for (const tt of targetTokens) {
      if (qt === tt || (qt.length > 3 && tt.startsWith(qt.slice(0, 3)))) {
        matchedTokens++;
        break;
      }
    }
  }

  const tokenScore = matchedTokens / Math.max(queryTokens.length, targetTokens.length);

  // Levenshtein-inspired character overlap
  const commonChars = [...new Set(normQuery)].filter((c) =>
    normTarget.includes(c)
  ).length;
  const charScore = commonChars / Math.max(new Set(normQuery).size, new Set(normTarget).size);

  const combined = tokenScore * 0.6 + charScore * 0.4;
  return Math.round(Math.min(1, combined) * 10000) / 10000;
}

export function determineMatchType(score: number): "exact" | "fuzzy" | "alias" | "phonetic" {
  if (score >= MATCH_THRESHOLDS.exact) return "exact";
  if (score >= MATCH_THRESHOLDS.high) return "fuzzy";
  if (score >= MATCH_THRESHOLDS.potential) return "alias";
  return "phonetic";
}

export function screenEntity(
  entityName: string,
  listSources?: ListSource[],
): MatchEvidence[] {
  const sourcesToCheck = listSources ?? (LIST_SOURCES as unknown as ListSource[]);
  const matches: MatchEvidence[] = [];

  for (const entry of SANCTIONS_DATABASE) {
    if (!sourcesToCheck.includes(entry.listSource)) continue;

    const nameScore = calculateMatchScore(entityName, entry.name);
    let bestScore = nameScore;
    let bestName = entry.name;

    for (const alias of entry.aliases) {
      const aliasScore = calculateMatchScore(entityName, alias);
      if (aliasScore > bestScore) {
        bestScore = aliasScore;
        bestName = alias;
      }
    }

    if (bestScore >= MATCH_THRESHOLDS.minimum) {
      matches.push({
        listSource: entry.listSource,
        listedName: bestName,
        matchScore: bestScore,
        matchType: determineMatchType(bestScore),
        listingDate: entry.listingDate,
        listingReason: entry.listingReason,
      });
    }
  }

  return matches.sort((a, b) => b.matchScore - a.matchScore);
}

export function determineScreeningStatus(
  matches: MatchEvidence[],
): ScreeningStatusEnum {
  if (matches.length === 0) return "clear";
  const topScore = matches[0].matchScore;
  if (topScore >= MATCH_THRESHOLDS.exact) return "match";
  if (topScore >= MATCH_THRESHOLDS.high) return "escalate";
  if (topScore >= MATCH_THRESHOLDS.potential) return "potential_match";
  return "clear";
}

export function determineRecommendation(
  status: ScreeningStatusEnum,
): "approve" | "review" | "reject" | "escalate" {
  switch (status) {
    case "clear": return "approve";
    case "potential_match": return "review";
    case "match": return "reject";
    case "escalate": return "escalate";
  }
}

export function getDatabase(): SanctionsEntry[] {
  return SANCTIONS_DATABASE;
}
