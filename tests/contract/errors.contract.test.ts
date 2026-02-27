import { describe, it, expect } from "vitest";
import { ErrorEnvelope, makeError, badRequest, notFound, paymentRequired, serverError } from "../../src/utils/errors.js";

describe("Error Envelope Contract Tests", () => {
  it("should accept valid error envelope", () => {
    expect(ErrorEnvelope.safeParse({ error: { code: 400, message: "Bad request" } }).success).toBe(true);
  });

  it("should accept error with details", () => {
    expect(ErrorEnvelope.safeParse({
      error: { code: 400, message: "Fail", details: [{ field: "name" }] },
    }).success).toBe(true);
  });

  it("should reject missing code", () => {
    expect(ErrorEnvelope.safeParse({ error: { message: "Fail" } }).success).toBe(false);
  });

  it("should reject missing message", () => {
    expect(ErrorEnvelope.safeParse({ error: { code: 400 } }).success).toBe(false);
  });

  it("should reject empty message", () => {
    expect(ErrorEnvelope.safeParse({ error: { code: 400, message: "" } }).success).toBe(false);
  });

  it("makeError should produce valid envelope", () => {
    const err = makeError(500, "Server error");
    expect(ErrorEnvelope.safeParse(err).success).toBe(true);
    expect(err.error.code).toBe(500);
  });

  it("makeError with details", () => {
    const err = makeError(400, "Bad", { field: "x" });
    expect(err.error.details).toEqual({ field: "x" });
  });

  it("makeError without details excludes field", () => {
    const err = makeError(400, "Bad");
    expect(err.error).not.toHaveProperty("details");
  });

  it("badRequest produces 400", () => {
    expect(badRequest("Invalid").error.code).toBe(400);
  });

  it("notFound produces 404", () => {
    expect(notFound("Missing").error.code).toBe(404);
  });

  it("paymentRequired produces 402", () => {
    expect(paymentRequired("Pay up").error.code).toBe(402);
  });

  it("serverError produces 500", () => {
    expect(serverError("Boom").error.code).toBe(500);
  });
});
