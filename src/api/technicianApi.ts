import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, TechnicianHome } from "@/api/types";

/** Technician app endpoints (Postman folder "Users": `GET /technician/home`). `POST /technician/location` is not built (needs expo-location, Q-39). */
export const technicianApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getTechnicianHome: b.query<ApiResponse<TechnicianHome>, void>({
      query: () => ENDPOINTS.technicianHome,
      providesTags: ["Home"],
    }),
  }),
});

export const { useGetTechnicianHomeQuery } = technicianApi;
