import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, TechnicianHome } from "@/api/types";

/** Technician app endpoints (Postman folder "Users": `GET /technician/home`). `POST /technician/location` is the foreground heartbeat of `features/realtime/useLocationHeartbeat` (Q-39). */
export const technicianApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getTechnicianHome: b.query<ApiResponse<TechnicianHome>, void>({
      query: () => ENDPOINTS.technicianHome,
      providesTags: ["Home"],
    }),
    /** Foreground position for the office's "Today's team" map (TECHNICIAN only, body `{ lat, lng }` strict). No tags: nothing on screen changes. */
    sendLocation: b.mutation<ApiResponse<{ lastLocation: { lat: number; lng: number; at: string } }>, { lat: number; lng: number }>({
      query: (body) => ({ url: ENDPOINTS.technicianLocation, method: "POST", body }),
    }),
  }),
});

export const { useGetTechnicianHomeQuery, useSendLocationMutation } = technicianApi;
