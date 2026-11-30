import type { Href } from "expo-router";
import { authApi } from "@/api/authApi";
import { baseApi } from "@/api/baseApi";
import type { AuthSession } from "@/api/types";
import { isAllowedRole } from "@/config/roles";
import { getErrorStatus } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import { store } from "@/store/store";
import { clearAuthStorage, getAuthToken, setRememberSession, setSessionTokens } from "@/utils/authStorage";
import { AUTH_ROUTES } from "./routes";

const WRONG_ROLE = "This app is for Pure Pool technicians. Please sign in with your technician account.";

/** Store a new session (login). Returns false and clears it when the account is not a technician. */
export async function startSession(session: AuthSession, remember = true): Promise<boolean> {
  if (!isAllowedRole(session.user.role)) {
    await clearAuthStorage();
    errorMsg(WRONG_ROLE);
    return false;
  }
  await setRememberSession(remember);
  await setSessionTokens(session.accessToken, session.refreshToken);
  store.dispatch(baseApi.util.resetApiState());
  return true;
}

/**
 * Splash: restore the stored session. No token → Sign in (as in the Flutter design). A 401 that the refresh
 * cannot fix signs out. Offline / server down → keep the session and open the tabs, whose screens show their
 * own error state with "Try again".
 */
export async function resolveStartRoute(): Promise<Href> {
  if (!(await getAuthToken())) return AUTH_ROUTES.signIn as Href;
  const me = await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
  if (me.error) {
    const status = getErrorStatus(me.error);
    if (status === 401 || status === 403) {
      await clearAuthStorage();
      return AUTH_ROUTES.signIn as Href;
    }
    return AUTH_ROUTES.navigationBar as Href;
  }
  if (!isAllowedRole(me.data!.data.role)) {
    await clearAuthStorage();
    errorMsg(WRONG_ROLE);
    return AUTH_ROUTES.signIn as Href;
  }
  return AUTH_ROUTES.navigationBar as Href;
}
