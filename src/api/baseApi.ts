import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { router } from "expo-router";
import { ENDPOINTS } from "@/api/endpoints";
import { parseTokens } from "@/api/session";
import { appConfig } from "@/config/app";
import { API_URL } from "@/config/env";
import { disconnectSocket, reconnectSocket } from "@/lib/socket";
import { errorMsg } from "@/lib/toast";
import { clearAuthStorage, getAuthToken, getRefreshToken, setSessionTokens } from "@/utils/authStorage";

/**
 * Per-endpoint options (set via `extraOptions` on an endpoint):
 *  - public: no "session expired" handling (login, register, codes, password reset, refresh).
 *  - keepSession: still refreshes an expired access token, but a 401 that remains is an answer for the screen
 *    (e.g. "Wrong current password"), not a reason to sign out.
 */
export interface ApiExtraOptions {
  public?: boolean;
  keepSession?: boolean;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${API_URL}/`,
  timeout: 30000,
  prepareHeaders: async (headers, { arg }) => {
    const token = await getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    headers.set("Accept", "application/json");

    // Never set Content-Type for FormData - React Native must generate the multipart boundary itself
    const body = typeof arg === "string" ? undefined : arg.body;
    if (body instanceof FormData) headers.delete("Content-Type");
    else if (body !== undefined) headers.set("Content-Type", "application/json");

    return headers;
  },
});

type Query = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError, ApiExtraOptions>;

/** Single in-flight refresh shared by all concurrent 401s (the refresh token is single-use). */
let refreshing: Promise<boolean> | null = null;

const refreshTokens = async (api: Parameters<Query>[1], extra: Parameters<Query>[2]): Promise<boolean> => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;
  const res = await rawBaseQuery({ url: ENDPOINTS.refresh, method: "POST", body: { refreshToken } }, api, {
    ...extra,
    public: true,
  });
  const { accessToken, refreshToken: next } = parseTokens(res.data);
  if (res.error || !accessToken) return false;
  await setSessionTokens(accessToken, next);
  reconnectSocket(); // the live connection must carry the fresh access token
  return true;
};

let handlingSessionExpiry = false;

/** Clears the session and returns to the start of the auth flow. */
export const endSession = async (dispatch: (a: unknown) => unknown, message?: string) => {
  disconnectSocket();
  await clearAuthStorage();
  dispatch(baseApi.util.resetApiState());
  if (message) errorMsg(message);
  if (router.canDismiss()) router.dismissAll();
  router.replace("/(auth)/sign-in");
};

const baseQueryWithAuth: Query = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);

  // Access token expired -> one shared refresh, then replay the original request
  if (result.error?.status === 401 && !extra?.public && appConfig.useRefreshToken && (await getRefreshToken())) {
    refreshing ??= refreshTokens(api, extra).finally(() => {
      refreshing = null;
    });
    if (await refreshing) result = await rawBaseQuery(args, api, extra);
  }

  // Still 401 on a signed-in call: refresh failed, token revoked (logout elsewhere, password change)
  // or the account became unavailable ("User unavailable") -> sign out.
  if (result.error?.status === 401 && !extra?.public && (await getAuthToken()) && !extra?.keepSession && !handlingSessionExpiry) {
    handlingSessionExpiry = true;
    try {
      await endSession(api.dispatch, "Your session has expired. Please sign in again.");
    } finally {
      setTimeout(() => (handlingSessionExpiry = false), 2000);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithAuth,
  // Add a tag here whenever you add a cacheable resource
  tagTypes: ["Auth", "Notification", "Home", "Catalog", "Pool", "Visit", "Schedule", "Incident", "Conversation"],
  endpoints: () => ({}),
});
