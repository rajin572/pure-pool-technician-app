/**
 * Public runtime config (see .env.example). EXPO_PUBLIC_* values are bundled into the app: never put secrets here.
 *   EXPO_PUBLIC_API_URL    backend API base including /api/v1, e.g. http://192.168.1.10:5000/api/v1
 *   EXPO_PUBLIC_ASSET_URL  backend origin for relative upload paths (/uploads/...); defaults to the API origin
 *   EXPO_PUBLIC_SOCKET_URL Socket.IO origin (same server as the API); defaults to the API origin
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const ASSET_URL = (process.env.EXPO_PUBLIC_ASSET_URL ?? API_URL.replace(/\/api\/v\d+$/, "")).replace(/\/+$/, "");

export const SOCKET_URL = (process.env.EXPO_PUBLIC_SOCKET_URL ?? API_URL.replace(/\/api\/v\d+$/, "")).replace(/\/+$/, "");
