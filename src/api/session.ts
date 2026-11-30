import type { AuthSession, AuthTokens } from "@/api/types";

/** Reads `{ data: { accessToken, refreshToken } }` (login, register, refresh). */
export function parseTokens(res: unknown): Partial<AuthTokens> {
  const d = (res as { data?: Partial<AuthTokens> } | undefined)?.data;
  return { accessToken: d?.accessToken, refreshToken: d?.refreshToken };
}

/** Reads `{ data: { user, accessToken, refreshToken } }` (login, register). */
export function parseSession(res: unknown): AuthSession | null {
  const d = (res as { data?: Partial<AuthSession> } | undefined)?.data;
  if (!d?.accessToken || !d.user) return null;
  return d as AuthSession;
}
