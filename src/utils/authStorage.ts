import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Session tokens live in the OS keychain/keystore (SecureStore), never in AsyncStorage (ADR-0007).
 * On web SecureStore is unavailable, so the web build falls back to AsyncStorage (web is not a delivery target).
 *
 * "Remember me" off: tokens are kept in memory only, so the session ends when the app is killed
 * (the backend has no remember-me flag). Reads always go through the in-memory copy first.
 */
const TOKEN_KEY = "auth_token";
const REFRESH_TOKEN_KEY = "auth_refresh_token";

const secure = {
  get: (k: string) => (Platform.OS === "web" ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) =>
    Platform.OS === "web" ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v),
  del: (k: string) => (Platform.OS === "web" ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

const memory = new Map<string, string>();
let persist = true;

const read = async (k: string) => {
  if (memory.has(k)) return memory.get(k) ?? null;
  const v = await secure.get(k).catch(() => null);
  if (v) memory.set(k, v);
  return v;
};
const write = async (k: string, v: string) => {
  memory.set(k, v);
  if (persist) await secure.set(k, v);
};
const remove = async (k: string) => {
  memory.delete(k);
  await secure.del(k).catch(() => undefined);
};

/** Call before storing a new session. `false` = keep this session in memory only. */
export const setRememberSession = async (remember: boolean) => {
  persist = remember;
  if (!remember) await Promise.all([secure.del(TOKEN_KEY), secure.del(REFRESH_TOKEN_KEY)].map((p) => p.catch(() => undefined)));
};

export const getAuthToken = () => read(TOKEN_KEY);
export const setAuthToken = (token: string) => write(TOKEN_KEY, token);

export const getRefreshToken = () => read(REFRESH_TOKEN_KEY);
export const setRefreshToken = (token: string) => write(REFRESH_TOKEN_KEY, token);

export const setSessionTokens = async (accessToken: string, refreshToken?: string) => {
  await setAuthToken(accessToken);
  if (refreshToken) await setRefreshToken(refreshToken);
};

/** Wipe everything auth-related (logout, failed refresh, wrong role). */
export const clearAuthStorage = async () => {
  persist = true;
  await Promise.all([remove(TOKEN_KEY), remove(REFRESH_TOKEN_KEY)]);
};
