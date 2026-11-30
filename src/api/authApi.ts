import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse, AuthSession, AuthUser, Locale, NotificationPreferences } from "@/api/types";

/**
 * Auth + profile (Postman folders "Authentication" and "User"). Every body validator on the backend is strict:
 * send exactly these keys, nothing else (an extra key = 422 VALIDATION_ERROR).
 */
export const authApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    login: b.mutation<ApiResponse<AuthSession>, { email: string; password: string }>({
      query: (body) => ({ url: ENDPOINTS.login, method: "POST", body }),
      extraOptions: { public: true },
    }),
    // forgot password: request code -> verify code (returns resetToken) -> new password. "Resend" = forgotPassword again.
    forgotPassword: b.mutation<ApiResponse<unknown>, { email: string }>({
      query: (body) => ({ url: ENDPOINTS.forgotPassword, method: "POST", body }),
      extraOptions: { public: true },
    }),
    verifyResetCode: b.mutation<ApiResponse<{ resetToken: string; expiresInMinutes: number }>, { email: string; code: string }>({
      query: (body) => ({ url: ENDPOINTS.verifyResetCode, method: "POST", body }),
      extraOptions: { public: true },
    }),
    /** Revokes every session of the user: sign in again afterwards. */
    resetPassword: b.mutation<ApiResponse<unknown>, { resetToken: string; newPassword: string }>({
      query: (body) => ({ url: ENDPOINTS.resetPassword, method: "POST", body }),
      extraOptions: { public: true },
    }),

    /** Needs the Bearer token; the backend revokes the refresh token and bumps tokenVersion. */
    logout: b.mutation<ApiResponse<unknown>, void>({
      query: () => ({ url: ENDPOINTS.logout, method: "POST" }),
      extraOptions: { public: true },
    }),

    getMe: b.query<ApiResponse<AuthUser>, void>({
      query: () => ENDPOINTS.me,
      providesTags: ["Auth"],
    }),
    /** avatarUrl must be a URL returned by POST /uploads. */
    updateMe: b.mutation<
      ApiResponse<AuthUser>,
      {
        name?: string;
        // no `phone`: a technician's phone is office-managed (the backend answers 403)
        preferredLocale?: Locale;
        avatarUrl?: string;
        notificationPreferences?: NotificationPreferences;
      }
    >({
      query: (body) => ({ url: ENDPOINTS.me, method: "PATCH", body }),
      invalidatesTags: ["Auth"],
    }),
    changePassword: b.mutation<ApiResponse<unknown>, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: ENDPOINTS.changePassword, method: "POST", body }),
      // a wrong current password answers 401: show it on the screen, do not sign out
      extraOptions: { keepSession: true },
    }),
    /** Records a request for the office; the account and session stay active. */
    requestAccountDeletion: b.mutation<ApiResponse<{ deletionRequestedAt: string; message: string }>, void>({
      query: () => ({ url: ENDPOINTS.deletionRequest, method: "POST" }),
      invalidatesTags: ["Auth"],
    }),
  }),
});

export const {
  useLoginMutation,
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useRequestAccountDeletionMutation,
} = authApi;
