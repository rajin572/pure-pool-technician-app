/**
 * Turn any API / network / validation error into one human readable string.
 * Accepts the usual Node.js error shapes:
 *   { message: "..." }                                   Express / custom
 *   { message: ["a must be...", "b must be..."] }        NestJS class-validator
 *   { errors: [{ message }] | [{ msg }] | ["..."] }      zod / Joi / express-validator
 *   { errors: { field: "msg" | ["msg"] } }               field map
 *   { error: "..." | { message } }                       Fastify / misc
 * plus RTK Query network errors, plain Errors and strings.
 */
const firstString = (v: unknown): string | undefined => {
  if (!v) return undefined;
  if (typeof v === "string") return v;
  if (Array.isArray(v)) {
    for (const item of v) {
      const s = firstString(item);
      if (s) return s;
    }
    return undefined;
  }
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    return firstString(o.message) ?? firstString(o.msg) ?? firstString(o.error);
  }
  return undefined;
};

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;

  const e = error as any;

  if (e.status === "FETCH_ERROR") return "Network error. Please check your internet connection.";
  if (e.status === "TIMEOUT_ERROR") return "The request timed out. Please try again.";

  const data = e.data ?? e;

  // 1. detailed validation errors win over a generic "Validation failed" message
  if (data?.errors) {
    if (Array.isArray(data.errors)) {
      const s = firstString(data.errors);
      if (s) return s;
    } else if (typeof data.errors === "object") {
      for (const value of Object.values(data.errors)) {
        const s = firstString(value);
        if (s) return s;
      }
    }
  }

  // 2. message / error fields
  const s = firstString(data?.message) ?? firstString(data?.error) ?? firstString(e.message);
  if (s) return s;

  if (typeof data === "string" && data.length < 200) return data;
  return fallback;
}

/** Backend error code (`{ success:false, error:{ code, message } }`), e.g. "ACCOUNT_PENDING_REVIEW", "VALIDATION_ERROR". */
export function getErrorCode(error: unknown): string | undefined {
  const data = (error as { data?: { error?: { code?: unknown } } } | undefined)?.data;
  const code = data?.error?.code;
  return typeof code === "string" ? code : undefined;
}

/** HTTP status of an RTK Query error (number), or undefined for network/parse errors. */
export const getErrorStatus = (error: unknown): number | undefined => {
  const s = (error as { status?: unknown } | undefined)?.status;
  return typeof s === "number" ? s : undefined;
};

/** A pending customer called a section that opens only after the office approves the sign-up (403). */
export const isPendingReview = (error: unknown) => getErrorCode(error) === "ACCOUNT_PENDING_REVIEW";
