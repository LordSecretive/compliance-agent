import type { Context } from "hono";
import { JurisdictionInput, type JurisdictionOutput } from "../schemas/jurisdiction.js";
import { Cache } from "../services/cache.js";
import {
  assessJurisdiction,
  aggregateJurisdictionRisk,
  findHighestRiskJurisdiction,
  generateJurisdictionSummary,
} from "../services/jurisdiction-assessor.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS } from "../config.js";

const cache = new Cache<JurisdictionOutput>(CACHE_TTL_MS);

export async function handleJurisdiction(c: Context): Promise<Response> {
  const jurisdictionsParam = c.req.query("jurisdictions");
  if (!jurisdictionsParam) {
    return c.json(badRequest("Missing required parameter: jurisdictions"), 400);
  }

  const raw = {
    jurisdictions: jurisdictionsParam.split(",").map((j) => j.trim()),
  };

  const parsed = JurisdictionInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { jurisdictions } = parsed.data;
  const cacheKey = Cache.makeKey("jurisdiction", ...jurisdictions.sort());

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: JurisdictionOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const profiles = jurisdictions.map((j) => assessJurisdiction(j));
    const fetchedAt = Date.now();

    const aggregateRisk = aggregateJurisdictionRisk(profiles);
    const highestRisk = findHighestRiskJurisdiction(profiles);
    const summary = generateJurisdictionSummary(profiles, aggregateRisk);

    const result: JurisdictionOutput = {
      jurisdictions: profiles,
      aggregate_risk: aggregateRisk,
      highest_risk_jurisdiction: highestRisk,
      risk_summary: summary,
      confidence: computeConfidence(0, profiles.length),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Jurisdiction assessment failed", String(err)), 500);
  }
}
