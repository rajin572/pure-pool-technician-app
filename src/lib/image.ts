import { File } from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

const MIME_BY_EXT: Record<string, string> = { png: "image/png", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", pdf: "application/pdf" };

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

/**
 * Build the file part for FormData.
 *
 * Expo's global `fetch` (SDK 53+, "winter" runtime) cannot send React Native's old `{ uri, name, type }` parts: it
 * fails with "Unsupported FormDataPart implementation" before any request leaves the phone, which the app showed as
 * "Network error". It accepts a string, a Blob or any object with `bytes()`, so a local file is read through
 * expo-file-system's `File` and handed over with an explicit name and MIME type (multer needs both).
 */
export function toFormFile(uri: string, name = "upload") {
  const ext = uri.split(".").pop()?.toLowerCase().split("?")[0] || "jpg";
  const type = MIME_BY_EXT[ext] ?? "image/jpeg";
  const file = new File(uri);
  return { name: `${name}.${ext}`, type, bytes: () => file.bytes() } as unknown as Blob;
}
