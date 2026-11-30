import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, NotificationItem, NotificationQuery } from "@/api/types";

/** `GET /notifications` → data[] + meta { page, limit, total, unread } */
export const notificationApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getNotifications: b.query<ApiResponse<NotificationItem[]>, NotificationQuery | void>({
      query: (arg) => {
        const { page = 1, limit = 20, unread } = arg ?? {};
        return { url: ENDPOINTS.notifications, params: { page, limit, ...(unread ? { unread: true } : {}) } };
      },
      providesTags: ["Notification"],
    }),
    getUnreadCount: b.query<ApiResponse<{ unread: number }>, void>({
      query: () => ENDPOINTS.notificationsUnreadCount,
      providesTags: ["Notification"],
    }),
    markNotificationRead: b.mutation<ApiResponse<unknown>, { id: string }>({
      query: ({ id }) => ({ url: ENDPOINTS.notificationRead(id), method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: b.mutation<ApiResponse<unknown>, void>({
      query: () => ({ url: ENDPOINTS.notificationsReadAll, method: "POST" }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationApi;
