import { useEffect, useRef, useState } from "react";
import { chatApi } from "@/api/chatApi";
import type { ConversationMessage } from "@/api/chatTypes";
import { markConversationActive } from "@/features/realtime/rooms";
import { joinConversation, leaveConversation, onSocket } from "@/lib/socket";
import { useAppDispatch } from "@/store/hooks";

interface Options {
  /** conversation id ("" = none) */
  id: string;
  /** join only while true (screen focused) */
  enabled: boolean;
  /** `conversation:read`: someone read the chat (the screen patches its locally kept older pages) */
  onRead: (userId: string) => void;
}

/**
 * Live updates for one open conversation: joins `conversation:<id>`, merges `message:new` into the cached messages
 * (deduped by `_id`, so a message the sender already patched in from the POST response is not added twice) and applies
 * `conversation:read` to the read ticks. Marking incoming messages read stays with the screen (it reacts to the cache).
 * Returns `joined` (true while live updates flow; the screen polls only while it is false) and `resyncs`.
 */
export function useConversationRoom({ id, enabled, onRead }: Options): { joined: boolean; resyncs: number } {
  const dispatch = useAppDispatch();
  const [joined, setJoined] = useState(false);
  /** counts re-joins after a reconnect: the screen reloads the messages when it changes (catch up on missed ones) */
  const [resyncs, setResyncs] = useState(0);
  const readRef = useRef(onRead);
  useEffect(() => {
    readRef.current = onRead;
  });

  useEffect(() => {
    if (!id || !enabled) return;
    let cancelled = false;
    let first = true;
    let joining = false;

    const join = async () => {
      if (joining) return;
      joining = true;
      const ok = await joinConversation(id).finally(() => {
        joining = false;
      });
      if (cancelled) return;
      setJoined(ok);
      if (ok && !first) setResyncs((n) => n + 1);
      first = false;
    };
    markConversationActive(id, true);
    void join();

    const offs = [
      // after a reconnect the server forgot our rooms
      onSocket("connect", () => void join()),
      onSocket("disconnect", () => setJoined(false)),
      onSocket("message:new", (p?: { conversationId?: string; message?: ConversationMessage }) => {
        if (!p?.message || p.conversationId !== id) return;
        const message = p.message;
        dispatch(
          chatApi.util.updateQueryData("getMessages", { id }, (draft) => {
            if (!draft.data.some((m) => m._id === message._id)) draft.data.unshift(message);
          }),
        );
      }),
      onSocket("conversation:read", (p?: { conversationId?: string; userId?: string }) => {
        if (!p?.userId || p.conversationId !== id) return;
        const userId = p.userId;
        dispatch(
          chatApi.util.updateQueryData("getMessages", { id }, (draft) => {
            for (const m of draft.data) if (!(m.readBy ?? []).includes(userId)) m.readBy = [...(m.readBy ?? []), userId];
          }),
        );
        readRef.current(userId);
      }),
    ];

    return () => {
      cancelled = true;
      offs.forEach((off) => off());
      markConversationActive(id, false);
      leaveConversation(id);
      setJoined(false);
    };
  }, [id, enabled, dispatch]);

  return { joined, resyncs };
}
