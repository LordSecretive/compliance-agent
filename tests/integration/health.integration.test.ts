import { describe, it, expect, beforeEach } from "vitest";
import { createTestApp } from "../helpers/test-app.js";
import type { Hono } from "hono";

describe("Health Endpoint Integration Tests", () => {
  let app: Hono;
  beforeEach(() => { app = createTestApp(); });

  it("should return 200", async () => {
    expect((await app.request("/health")).status).toBe(200);
  });
  it("should return status ok", async () => {
    const body = await (await app.request("/health")).json();
    expect(body.status).toBe("ok");
  });
  it("should include timestamp", async () => {
    const body = await (await app.request("/health")).json();
    expect(body.timestamp).toBeGreaterThan(0);
  });
});
