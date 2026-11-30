import { useCallback } from "react";
import { useGetMeQuery, useLogoutMutation } from "@/api/authApi";
import { endSession } from "@/api/baseApi";
import type { AuthUser } from "@/api/types";
import { useAppDispatch } from "@/store/hooks";

/**
 * "Who is signed in".
 *   const { user, isLoading, error, refetch, signOut } = useAuth();
 */
export function useAuth() {
  const dispatch = useAppDispatch();
  const { data, isLoading, isFetching, error, refetch } = useGetMeQuery();
  const [logoutRequest] = useLogoutMutation();

  const user: AuthUser | null = data?.data ?? null;

  /** Server logout first (it needs the token), then local cleanup - always. */
  const signOut = useCallback(async () => {
    try {
      await logoutRequest().unwrap();
    } catch {
      /* token may already be invalid - ignore */
    }
    await endSession(dispatch);
  }, [dispatch, logoutRequest]);

  return { user, isLoading, isFetching, error, refetch, signOut };
}
