import { useEffect } from "react";
import { AppState } from "react-native";
import { authApi } from "@/api/authApi";
import { baseApi } from "@/api/baseApi";
import { chatApi } from "@/api/chatApi";
import type { ConversationUpdatedEvent } from "@/api/chatTypes";
import type { NotificationItem } from "@/api/types";
import { connectSocket, disconnectSocket, isSocketConnected, isSocketWanted, onSocket, reconnectSocket, setTokenRefresher, socketTokenNearExpiry } from "@/lib/socket";
import { successMsg } from "@/lib/toast";
import { useAppDispatch } from "@/store/hooks";
import { activeConversationIds } from "./rooms";

type Tag = Parameters<typeof baseApi.util.invalidateTags>[0][number];

/** Which cached resources a notification makes stale. The notification list/unread count always refresh. */
const tagsFor = (n: Partial<NotificationItem>): Tag[] => {
  const tags: Tag[] = ["Notification"];
  const kind = n.kind ?? "";
  const resource = n.resourceType ?? "";
  if (resource === "Visit" || /^(JOB_|VISIT_|REPORT_|TECHNICIAN_)/.test(kind)) tags.push("Home", "Visit", "Schedule");
  else if (resource === "Incident") tags.push("Incident", "Home", "Visit", "Schedule");
  else if (resource === "Pool") tags.push("Pool");
  else if (resource === "Conversation") tags.push("Conversation"); // new chat / new message / hand-off -> chat list + unread badges
  return tags;
};

/**
 * Mounted once in the signed-in layout. Owns the shared socket's lifecycle (connect on mount, disconnect on unmount /
 * logout) and turns server events into RTK Query cache invalidations. Renders nothing.
 *
 *  - `notification:new`  invalidate the affected tags + a quiet toast with the title
 *  - `conversation:updated` patch the cached chat list row (last message, unread count) or refetch the list for a new chat
 *  - `connect` (after a drop) invalidate Conversation + Notification (+ visits) to fetch what was missed
 *  - app back to foreground: reconnect if the connection died in the background, refresh missed items
 * Chat rooms (`message:new`, `conversation:read`) are handled by `features/chat/useConversationRoom`.
 */
export default function RealtimeBridge() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    // an expired access token is refreshed by the normal request pipeline (401 -> refresh -> reconnectSocket)
    setTokenRefresher(async () => {
      const req = dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
      try {
        await req;
      } finally {
        req.unsubscribe();
      }
    });

    const resync = () => dispatch(baseApi.util.invalidateTags(["Notification", "Conversation", "Home", "Visit", "Schedule"]));

    let hasConnected = false;
    const offs = [
      onSocket("notification:new", (n: Partial<NotificationItem> | undefined) => {
        if (!n) return;
        dispatch(baseApi.util.invalidateTags(tagsFor(n)));
        // the message is already on screen when that chat is open
        const inOpenChat = n.resourceType === "Conversation" && !!n.resourceId && activeConversationIds().has(String(n.resourceId));
        if (n.title && !inOpenChat) successMsg(n.title, n.body || undefined);
      }),
      onSocket("conversation:updated", (p: ConversationUpdatedEvent | undefined) => {
        if (!p?.conversationId) return;
        // patch the cached row (last message, unread count) at once; a chat not in the list yet (new) refetches the list
        let found = false;
        dispatch(
          chatApi.util.updateQueryData("getConversations", undefined, (draft) => {
            const c = draft.data.find((x) => x._id === p.conversationId);
            if (!c) return;
            found = true;
            c.unreadCount = p.unreadCount;
            c.lastMessageAt = p.lastMessageAt ?? c.lastMessageAt;
            c.lastMessage = p.lastMessage ?? c.lastMessage;
            if (p.status) c.status = p.status;
          }),
        );
        if (!found) dispatch(baseApi.util.invalidateTags([{ type: "Conversation", id: "LIST" }]));
      }),
      onSocket("connect", () => {
        if (hasConnected) resync(); // reconnect: fetch what arrived while offline
        hasConnected = true;
      }),
    ];

    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !isSocketWanted()) return;
      // a live socket may have gone stale in the background (its token may also be near expiry): reopen it with the
      // current token; its "connect" event then resyncs. Already connected and fresh -> just refresh missed items.
      if (!isSocketConnected() || socketTokenNearExpiry()) reconnectSocket();
      else resync();
    });

    connectSocket();
    return () => {
      appState.remove();
      offs.forEach((off) => off());
      setTokenRefresher(null);
      disconnectSocket();
    };
  }, [dispatch]);

  return null;
}
