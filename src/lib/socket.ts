import { useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import { SOCKET_URL } from "@/config/env";
import { getAuthToken } from "@/utils/authStorage";

/**
 * One shared Socket.IO connection to the API server (same origin as the REST API).
 *
 * Auth: `socket.handshake.auth.token` = the access JWT. The server re-checks the token's `exp` on EVERY client ->
 * server packet and disconnects when it has passed, so a long-lived socket must be re-authenticated:
 *  - the `auth` option is a callback, so every (re)connect reads the CURRENT stored token;
 *  - baseApi calls `reconnectSocket()` after each successful token refresh;
 *  - before joining a room we make sure the connection is alive and its token is not about to expire;
 *  - an `Unauthorized` connect error / server-side disconnect refreshes the token (throttled) and reconnects.
 *
 * Realtime is best effort: nothing here throws or toasts; failures are logged in development only and the screens
 * fall back to polling while `useSocketConnected()` is false.
 *
 * This module must not import baseApi/store (baseApi imports it); the token refresh is injected with `setTokenRefresher`.
 */

/** reconnect when the token has less than this left (the server rejects packets after `exp`) */
const EXPIRY_SKEW_MS = 20_000;
const JOIN_ACK_TIMEOUT_MS = 5_000;
const CONNECT_WAIT_MS = 6_000;
const RECOVER_THROTTLE_MS = 30_000;

const log = (...a: unknown[]) => {
  if (__DEV__) console.log("[socket]", ...a);
};

let socket: Socket | null = null;
/** true between connectSocket() and disconnectSocket() (a signed-in session wants a live socket) */
let wanted = false;
/** expiry (ms) of the token used by the current handshake */
let handshakeExp = Infinity;
let refresher: (() => Promise<void>) | null = null;

/** The bridge registers a function that makes the API layer refresh an expired access token (via a normal request). */
export const setTokenRefresher = (fn: (() => Promise<void>) | null) => {
  refresher = fn;
};

const expOf = (token: string): number => {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part + "=".repeat((4 - (part.length % 4)) % 4))) as { exp?: number };
    return typeof claims.exp === "number" ? claims.exp * 1000 : Infinity;
  } catch {
    return Infinity; // unknown: do not force refreshes
  }
};

const getSocket = (): Socket => {
  if (socket) return socket;
  const s = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15_000,
    // a callback: every reconnect reads the token that is current at that moment
    auth: (cb) => {
      getAuthToken()
        .then((token) => {
          handshakeExp = token ? expOf(token) : Infinity;
          cb({ token: token ?? "" });
        })
        .catch(() => cb({ token: "" }));
    },
  });
  s.on("connect", () => log("connected"));
  s.on("disconnect", (reason) => {
    log("disconnected:", reason);
    // the server drops the socket when a packet carries an expired token; the client does not retry that by itself
    if (reason === "io server disconnect") void recoverAuth();
  });
  s.on("connect_error", (err) => {
    log("connect_error:", err.message);
    // a middleware rejection (bad/expired token) is not retried automatically
    if (err.message === "Unauthorized") void recoverAuth();
  });
  socket = s;
  return s;
};

/** Refresh the stored access token when it is (nearly) expired. A failed refresh ends the session (baseApi). */
const freshenToken = async () => {
  const token = await getAuthToken();
  if (token && expOf(token) - Date.now() < EXPIRY_SKEW_MS) await refresher?.().catch(() => undefined);
};

let recovering = false;
let lastRecover = 0;
const recoverAuth = async () => {
  if (!wanted || recovering || Date.now() - lastRecover < RECOVER_THROTTLE_MS) return;
  recovering = true;
  lastRecover = Date.now();
  try {
    if (!(await getAuthToken())) return;
    await freshenToken(); // a successful refresh already reconnects (baseApi -> reconnectSocket)
    const s = getSocket();
    if (wanted && !s.connected && !s.active) s.connect();
  } finally {
    recovering = false;
  }
};

/** Open the connection (idempotent). Call after sign-in / when the app starts with a session. */
export const connectSocket = () => {
  wanted = true;
  const s = getSocket();
  if (!s.connected && !s.active) s.connect();
};

/** Close the connection (logout / end of session). */
export const disconnectSocket = () => {
  wanted = false;
  socket?.disconnect();
};

/** Drop and reopen the connection so the handshake carries the current token (after a token refresh, on foreground). */
export const reconnectSocket = () => {
  if (!wanted || !socket) return;
  socket.disconnect();
  socket.connect();
};

export const isSocketWanted = () => wanted;
export const isSocketConnected = () => !!socket?.connected;
export const socketTokenNearExpiry = () => handshakeExp - Date.now() < EXPIRY_SKEW_MS;

/** Subscribe to a server event; returns the unsubscribe function. Works before the connection is open. */
export const onSocket = (event: string, handler: (...args: any[]) => void) => {
  const s = getSocket();
  s.on(event, handler);
  return () => {
    s.off(event, handler);
  };
};

/** Live "connected" flag for components (polling fallback switches on this). */
export const useSocketConnected = (): boolean =>
  useSyncExternalStore(
    (notify) => {
      const s = getSocket();
      s.on("connect", notify);
      s.on("disconnect", notify);
      return () => {
        s.off("connect", notify);
        s.off("disconnect", notify);
      };
    },
    () => !!socket?.connected,
    () => false,
  );

const waitConnected = (ms: number) =>
  new Promise<boolean>((resolve) => {
    const s = getSocket();
    if (s.connected) return resolve(true);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      s.off("connect", onConnect);
      resolve(ok);
    };
    const onConnect = () => done(true);
    const timer = setTimeout(() => done(false), ms);
    s.on("connect", onConnect);
  });

/** Make sure the socket is connected with a token that will not expire under us. Resolves false if it cannot. */
export const ensureAlive = async (): Promise<boolean> => {
  if (!wanted) return false;
  await freshenToken();
  if (!wanted) return false; // the refresh failed and the session ended
  const s = getSocket();
  if (s.connected && handshakeExp - Date.now() < EXPIRY_SKEW_MS) reconnectSocket();
  else if (!s.connected && !s.active) s.connect();
  return waitConnected(CONNECT_WAIT_MS);
};

type JoinResult = "joined" | "denied" | "timeout";

const emitJoin = (id: string) =>
  new Promise<JoinResult>((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), JOIN_ACK_TIMEOUT_MS);
    getSocket().emit("conversation:join", id, (res?: { success?: boolean }) => {
      clearTimeout(timer);
      resolve(res?.success ? "joined" : "denied");
    });
  });

/**
 * Join `conversation:<id>` so `message:new` / `conversation:read` arrive. No ack (the server drops a packet that
 * carries an expired token) -> reconnect with a fresh token and retry once. Resolves true when joined.
 */
export const joinConversation = async (id: string): Promise<boolean> => {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!(await ensureAlive())) return false;
    const result = await emitJoin(id);
    if (result === "joined") return true;
    if (result === "denied") return false;
    log("join timed out, reconnecting");
    reconnectSocket();
  }
  return false;
};

export const leaveConversation = (id: string) => {
  if (socket?.connected) socket.emit("conversation:leave", id);
};
