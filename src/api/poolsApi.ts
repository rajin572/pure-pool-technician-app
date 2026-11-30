import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type {
  AddEquipmentBody,
  ApiResponse,
  Equipment,
  PoolCorrectionBody,
  PoolCorrectionResult,
  PoolListItem,
  PoolSearchQuery,
  ReplaceEquipmentBody,
  UpdateEquipmentBody,
} from "@/api/types";

/**
 * Pools and equipment (Postman folder "Pools"). `GET /pools` returns only pools with a visit assigned to this technician.
 * Equipment writes work only while the technician's visit on that pool is IN_PROGRESS (403 "Active visit required" otherwise),
 * and they change what `GET /visits/:id` returns, so they invalidate the "Visit" tag.
 */
export const poolsApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    searchPools: b.query<ApiResponse<PoolListItem[]>, PoolSearchQuery>({
      query: ({ search, page = 1, limit = 20 }) => ({
        url: ENDPOINTS.pools,
        params: { ...(search ? { search } : {}), page, limit },
      }),
      providesTags: ["Pool"],
    }),
    addEquipment: b.mutation<ApiResponse<Equipment>, AddEquipmentBody>({
      query: (body) => ({ url: ENDPOINTS.equipment, method: "POST", body }),
      invalidatesTags: ["Visit"],
    }),
    updateEquipment: b.mutation<ApiResponse<Equipment>, { id: string; body: UpdateEquipmentBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.equipmentItem(id), method: "PATCH", body }),
      invalidatesTags: ["Visit"],
    }),
    replaceEquipment: b.mutation<ApiResponse<{ replaced: Equipment; replacement: Equipment }>, { id: string; body: ReplaceEquipmentBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.equipmentReplace(id), method: "POST", body }),
      invalidatesTags: ["Visit"],
    }),
    correctPool: b.mutation<ApiResponse<PoolCorrectionResult>, { poolId: string; body: PoolCorrectionBody }>({
      query: ({ poolId, body }) => ({ url: ENDPOINTS.poolCorrections(poolId), method: "POST", body }),
      invalidatesTags: ["Visit", "Pool"],
    }),
  }),
});

export const {
  useSearchPoolsQuery,
  useAddEquipmentMutation,
  useUpdateEquipmentMutation,
  useReplaceEquipmentMutation,
  useCorrectPoolMutation,
} = poolsApi;
