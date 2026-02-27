import type { Context } from "hono";
import { ExposureInput, type ExposureOutput } from "../schemas/exposure.js";
import { Cache } from "../services/cache.js";
import {
  traceOwnershipChain,
  aggregateChainRisk,
  countSanctionedConnections,
  countPepConnections,
  generateRiskSummary,
} from "../services/exposure-analyzer.js";
import { computeConfidence, makeFreshness } from "../services/confidence.js";
import { badRequest, serverError } from "../utils/errors.js";
import { CACHE_TTL_MS } from "../config.js";

const cache = new Cache<ExposureOutput>(CACHE_TTL_MS);

export async function handleExposure(c: Context): Promise<Response> {
  const raw = {
    entityName: c.req.query("entityName"),
    ownershipDepth: c.req.query("ownershipDepth") || undefined,
  };

  const parsed = ExposureInput.safeParse(raw);
  if (!parsed.success) {
    return c.json(badRequest("Invalid parameters", parsed.error.issues), 400);
  }

  const { entityName, ownershipDepth } = parsed.data;
  const cacheKey = Cache.makeKey("exposure", entityName, ownershipDepth);

  const cached = cache.get(cacheKey);
  if (cached) {
    const result: ExposureOutput = {
      ...cached.value,
      freshness: { ...cached.value.freshness, ageMs: cached.ageMs },
    };
    return c.json(result);
  }

  try {
    const chain = traceOwnershipChain(entityName, ownershipDepth);
    const fetchedAt = Date.now();

    const aggregateRisk = aggregateChainRisk(chain);
    const maxDepth = chain.length > 0 ? Math.max(...chain.map((n) => n.depth)) : 0;
    const sanctionedConns = countSanctionedConnections(chain);
    const pepConns = countPepConnections(chain);
    const summary = generateRiskSummary(entityName, chain, aggregateRisk);

    const result: ExposureOutput = {
      entityName,
      exposure_chain: chain,
      aggregate_risk: aggregateRisk,
      max_depth_reached: maxDepth,
      sanctioned_connections: sanctionedConns,
      pep_connections: pepConns,
      risk_summary: summary,
      confidence: computeConfidence(0, chain.length + 1),
      freshness: makeFreshness(fetchedAt),
    };

    cache.set(cacheKey, result);
    return c.json(result);
  } catch (err) {
    return c.json(serverError("Exposure analysis failed", String(err)), 500);
  }
}
