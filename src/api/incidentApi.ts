import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";

/** `POST /incidents` body (strict). `poolId` and `description` are required; the backend picks the technician's active visit on the pool when `visitId` is omitted. */
export interface IncidentReportBody {
  poolId: string;
  visitId?: string;
  /** CAUTION is stored as HIGH */
  severity?: "CAUTION" | "CRITICAL";
  /** free text, max 120 */
  type?: string;
  description: string;
  /** uploaded file urls, max 10 */
  attachments?: string[];
}

/** `POST /incidents` response data (the created incident, status OPEN) */
export interface IncidentCreated {
  _id: string;
  /** reference, e.g. EM-0001 */
  number?: string;
  status?: string;
}

export const incidentApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    reportIncident: b.mutation<ApiResponse<IncidentCreated>, IncidentReportBody>({
      query: (body) => ({ url: ENDPOINTS.incidents, method: "POST", body }),
      invalidatesTags: ["Incident"],
    }),
  }),
});

export const { useReportIncidentMutation } = incidentApi;
