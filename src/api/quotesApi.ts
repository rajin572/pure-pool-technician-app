import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, QuoteCreated, QuoteRequestBody } from "@/api/types";

/** Sales endpoints for the technician: only `POST /quotes` (Request a quote). There is no quote list for technicians. */
export const quotesApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    requestQuote: b.mutation<ApiResponse<QuoteCreated>, QuoteRequestBody>({
      query: (body) => ({ url: ENDPOINTS.quotes, method: "POST", body }),
    }),
  }),
});

export const { useRequestQuoteMutation } = quotesApi;
