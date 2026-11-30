import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, FieldCatalog } from "@/api/types";

/** `GET /catalog/field`: everything the visit flow needs in one call. It changes rarely, so it is cached for the session. */
export const catalogApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getFieldCatalog: b.query<ApiResponse<FieldCatalog>, void>({
      query: () => ENDPOINTS.fieldCatalog,
      providesTags: ["Catalog"],
      keepUnusedDataFor: 3600,
    }),
  }),
});

export const { useGetFieldCatalogQuery } = catalogApi;

/** Field catalog for the visit flow. `refetch()` on pull-to-refresh / "Try again". */
export function useFieldCatalog() {
  const { data, isLoading, isFetching, error, refetch } = useGetFieldCatalogQuery();
  return { catalog: data?.data ?? null, isLoading, isFetching, error, refetch };
}
