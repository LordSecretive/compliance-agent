import { z } from "zod";

export const ErrorEnvelope = z.object({
  error: z.object({
    code: z.number().int(),
    message: z.string().min(1),
    details: z.any().optional(),
  }),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelope>;

export function makeError(code: number, message: string, details?: unknown): ErrorEnvelope {
  return {
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}

export function badRequest(message: string, details?: unknown): ErrorEnvelope {
  return makeError(400, message, details);
}

export function notFound(message: string): ErrorEnvelope {
  return makeError(404, message);
}

export function paymentRequired(message: string): ErrorEnvelope {
  return makeError(402, message);
}

export function serverError(message: string, details?: unknown): ErrorEnvelope {
  return makeError(500, message, details);
}
