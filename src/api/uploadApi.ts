import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, UploadedFile } from "@/api/types";
import { compressImage, toFormFile } from "@/lib/image";

/** Backend limits for POST /uploads: field `files`, max 4 files per call, 8 MB each, jpeg/png/webp/pdf. */
export const MAX_FILES_PER_UPLOAD = 4;

export const uploadApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    uploadFiles: b.mutation<ApiResponse<UploadedFile[]>, FormData>({
      query: (body) => ({ url: ENDPOINTS.uploads, method: "POST", body }),
    }),
  }),
});

export const { useUploadFilesMutation } = uploadApi;

/** Build the multipart body for local image URIs (compressed first). Remote URLs are skipped by the caller. */
export async function buildUploadForm(uris: string[], name = "photo"): Promise<FormData> {
  const form = new FormData();
  for (const [i, uri] of uris.entries()) {
    const local = await compressImage(uri);
    form.append("files", toFormFile(local, `${name}-${i + 1}`));
  }
  return form;
}

/**
 * Upload local images in batches of 4 and return the server URLs in the same order.
 * Already-uploaded (http/https or /uploads/...) entries are returned unchanged.
 */
export async function uploadImages(
  upload: (form: FormData) => { unwrap: () => Promise<ApiResponse<UploadedFile[]>> },
  uris: string[],
  name?: string,
): Promise<string[]> {
  const out: string[] = [...uris];
  const pending = uris.map((u, i) => ({ u, i })).filter(({ u }) => !/^(https?:\/\/|\/uploads\/)/.test(u));
  for (let start = 0; start < pending.length; start += MAX_FILES_PER_UPLOAD) {
    const batch = pending.slice(start, start + MAX_FILES_PER_UPLOAD);
    const res = await upload(await buildUploadForm(batch.map((p) => p.u), name)).unwrap();
    batch.forEach((p, k) => (out[p.i] = res.data[k].url));
  }
  return out;
}
