import { ASSET_URL } from "@/config/env";

/**
 * Server image / file URL for display. Cloudinary returns absolute URLs; the local upload driver returns
 * relative `/uploads/<uuid>.<ext>` paths that live on the server origin (not under /api/v1).
 */
export function assetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|file:|data:|content:|blob:)/.test(path)) return path;
  return `${ASSET_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
