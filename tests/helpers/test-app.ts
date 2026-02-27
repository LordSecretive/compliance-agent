import { Hono } from "hono";
import { handleCheck } from "../../src/handlers/check.js";
import { handleExposure } from "../../src/handlers/exposure.js";
import { handleJurisdiction } from "../../src/handlers/jurisdiction.js";

export function createTestApp(): Hono {
  const app = new Hono();
  app.post("/v1/screening/check", handleCheck);
  app.get("/v1/screening/exposure-chain", handleExposure);
  app.get("/v1/screening/jurisdiction-risk", handleJurisdiction);
  app.get("/health", (c) => c.json({ status: "ok", timestamp: Date.now() }));
  return app;
}
