import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type {
  ApiResponse,
  FieldVisitDetails,
  HomeVisit,
  RouteStop,
  ScheduleCalendar,
  VisitListQuery,
  VisitReportBody,
  VisitReportDoc,
  VisitStatusBody,
} from "@/api/types";

/**
 * Visit endpoints of the technician app (Postman folder "Field Operations").
 * Status: the technician only sets EN_ROUTE / IN_PROGRESS; SUBMITTED comes from the report call (409 otherwise).
 * A draft needs the visit to be IN_PROGRESS (409 "Visit must be in progress"), as do equipment writes.
 */
export const visitsApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getVisit: b.query<ApiResponse<FieldVisitDetails>, string>({
      query: (id) => ENDPOINTS.visit(id),
      providesTags: ["Visit"],
    }),
    /** Month grid: per-day counts. `from` / `to` are the first and last cell of the grid (YYYY-MM-DD, company-local days). */
    getScheduleCalendar: b.query<ApiResponse<ScheduleCalendar>, { from: string; to: string }>({
      query: (params) => ({ url: ENDPOINTS.scheduleCalendar, params }),
      providesTags: ["Schedule"],
    }),
    /** Day list of one technician (`technicianId` is the signed-in user's id, the backend uses the token). */
    getRoute: b.query<ApiResponse<RouteStop[]>, { technicianId: string; date: string }>({
      query: ({ technicianId, date }) => ({ url: ENDPOINTS.route(technicianId), params: { date } }),
      providesTags: ["Schedule", "Visit"],
    }),
    /** My Works. Called through the lazy hook (one request per page, the screen accumulates the pages). */
    getVisits: b.query<ApiResponse<HomeVisit[]>, VisitListQuery>({
      query: ({ status, page = 1, limit = 20, sort }) => ({
        url: ENDPOINTS.visits,
        params: { ...(status ? { status } : {}), page, limit, ...(sort ? { sort } : {}) },
      }),
    }),
    updateVisitStatus: b.mutation<ApiResponse<{ _id: string; status: string }>, { id: string; body: VisitStatusBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.visitStatus(id), method: "PATCH", body }),
      invalidatesTags: ["Visit", "Schedule", "Home"],
    }),
    saveReportDraft: b.mutation<ApiResponse<VisitReportDoc>, { id: string; body: VisitReportBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.visitReportDraft(id), method: "PUT", body }),
    }),
    /** Visit becomes SUBMITTED; `data.flags[]` lists what the office will look at. */
    submitReport: b.mutation<ApiResponse<VisitReportDoc>, { id: string; body: VisitReportBody }>({
      query: ({ id, body }) => ({ url: ENDPOINTS.visitReport(id), method: "POST", body }),
      invalidatesTags: ["Visit", "Schedule", "Home"],
    }),
    completeInstallation: b.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({ url: ENDPOINTS.visitCompleteInstallation(id), method: "POST" }),
      invalidatesTags: ["Visit", "Schedule", "Home"],
    }),
  }),
});

export const {
  useGetVisitQuery,
  useGetScheduleCalendarQuery,
  useGetRouteQuery,
  useLazyGetVisitsQuery,
  useUpdateVisitStatusMutation,
  useSaveReportDraftMutation,
  useSubmitReportMutation,
  useCompleteInstallationMutation,
} = visitsApi;
