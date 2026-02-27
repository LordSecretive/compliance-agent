import { createAgentApp } from "@lucid-agents/hono";
import { createAgent } from "@lucid-agents/core";
import { http } from "@lucid-agents/http";
import { payments, paymentsFromEnv } from "@lucid-agents/payments";
import { handleCheck } from "../handlers/check.js";
import { handleExposure } from "../handlers/exposure.js";
import { handleJurisdiction } from "../handlers/jurisdiction.js";

const agent = await createAgent({
  name: process.env.AGENT_NAME ?? "compliance-agent",
  version: process.env.AGENT_VERSION ?? "1.0.0",
  description:
    "Sanctions and PEP exposure intelligence API selling screening results with ownership-chain risk context for agent-to-agent consumption.",
})
  .use(http())
  .use(payments({ config: paymentsFromEnv() }))
  .build();

const { app } = await createAgentApp(agent);

// Compliance screening endpoints
app.post("/v1/screening/check", handleCheck);
app.get("/v1/screening/exposure-chain", handleExposure);
app.get("/v1/screening/jurisdiction-risk", handleJurisdiction);

// Health check
app.get("/health", (c) => c.json({ status: "ok", timestamp: Date.now() }));

export { app };
