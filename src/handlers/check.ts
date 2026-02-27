import type { Context } from "hono";
import { CheckInput, type CheckOutput } from "../schemas/check.js";
import { Cache } from "../services/cache.js";
import { screenEntity, determineScreeningStatus, determineRecommendation } from "../services/entity-matcher.js";
import { calculateEntityRisk } from "../services/risk-scorer.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS, LIST_SOURCES } from "../config.js";
import type { ListSource } from "../config.js";

const cache = new Cache<CheckOutput>(CACHE_TTL_MS);

export async function handleCheck(c: Context): Promise<Response> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json(badRequest("Invalid JSON body"), 400);
  }

  const parsed = CheckInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { entityName, entityType, identifiers, addresses, jurisdictions, listSources } = parsed.data;
  const cacheKey = Cache.makeKey("check", entityName, entityType, listSources?.join(","));

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: CheckOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const effectiveSources = listSources ?? (LIST_SOURCES as unknown as ListSource[]);
    const matches = screenEntity(entityName, effectiveSources);
    const fetchedAt = Date.now();

    const screeningStatus = determineScreeningStatus(matches);
    const highestScore = matches.length > 0 ? matches[0].matchScore : 0;
    const riskLevel = calculateEntityRisk(matches, highestScore);
    const recommendation = determineRecommendation(screeningStatus);

    const result: CheckOutput = {
      entityName,
      entityType: entityType as any,
      screening_status: screeningStatus,
      match_confidence: highestScore,
      risk_level: riskLevel,
      matches,
      screened_lists: effectiveSources as any,
      evidence_bundle: {
        total_lists_checked: effectiveSources.length,
        total_matches: matches.length,
        highest_match_score: highestScore,
        recommendation,
      },
      confidence: computeConfidence(0, effectiveSources.length),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Screening check failed", String(err)), 500);
  }
}
