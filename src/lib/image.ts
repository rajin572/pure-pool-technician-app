import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

/**
 * Resize + compress a local image before upload. Avoids HTTP 413/422 from
 * server upload limits and makes uploads fast on mobile data.
 * Remote (http/https) URIs are returned untouched.
 */
export async function compressImage(uri: string, opts: { maxWidth?: number; quality?: number } = {}): Promise<string> {
  if (!uri || /^https?:\/\//.test(uri)) return uri;
  const { maxWidth = 1280, quality = 0.75 } = opts;
  try {
    const result = await manipulateAsync(uri, [{ resize: { width: maxWidth } }], {
      compress: quality,
      format: SaveFormat.JPEG,
    });
    return result.uri;
  } catch {
    return uri; // fall back to the original rather than blocking the user
  }
}

/** Build the `{uri,name,type}` object React Native needs to append a file to FormData. */
export function toFormFile(uri: string, name = "upload") {
  const ext = uri.split(".").pop()?.toLowerCase().split("?")[0] || "jpg";
  const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { uri, name: `${name}.${ext}`, type } as unknown as Blob;
}
