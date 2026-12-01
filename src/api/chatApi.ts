import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type { ApiResponse } from "@/api/types";
import type { Conversation, ConversationMessage, MessagesArg, MessagesResponse, SendMessageArg } from "@/api/chatTypes";

const LIST_TAG = { type: "Conversation", id: "LIST" } as const;

/**
 * Chat endpoints. Live updates come over Socket.IO (`lib/socket.ts`, `features/chat/useConversationRoom.ts`, `features/realtime`);
 * screens refetch on focus and poll only while the socket is down.
 * The conversation list is not paged by the backend (fixed limit 100).
 */
export const chatApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getConversations: b.query<ApiResponse<Conversation[]>, void>({
      query: () => ENDPOINTS.conversations,
      providesTags: [LIST_TAG],
    }),
    /** Newest first. Older pages are loaded with `before` and kept by the screen, so only the latest page is tagged. */
    getMessages: b.query<MessagesResponse, MessagesArg>({
      query: ({ id, before }) => ({ url: ENDPOINTS.conversationMessages(id), params: before ? { before } : undefined }),
    }),
    sendMessage: b.mutation<ApiResponse<ConversationMessage>, SendMessageArg>({
      query: ({ id, ...body }) => ({ url: ENDPOINTS.conversationMessages(id), method: "POST", body }),
      invalidatesTags: [LIST_TAG],
      // put the saved message into the open conversation at once (the socket/polling dedupe by _id)
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            chatApi.util.updateQueryData("getMessages", { id }, (draft) => {
              if (!draft.data.some((m) => m._id === data.data._id)) draft.data.unshift(data.data);
            }),
          );
        } catch {
          /* the screen shows the failure */
        }
      },
    }),
    /** Technician starts (or reopens) the chat with the office: body `{}` -> the existing OPEN DIRECT chat (200) or a new one (201); 503 when no office staff exist. */
    startOfficeConversation: b.mutation<ApiResponse<Pick<Conversation, "_id">>, void>({
      query: () => ({ url: ENDPOINTS.conversations, method: "POST", body: {} }),
      invalidatesTags: [LIST_TAG],
    }),
    markConversationRead: b.mutation<ApiResponse<{ marked: number }>, { id: string }>({
      query: ({ id }) => ({ url: ENDPOINTS.conversationRead(id), method: "POST" }),
      invalidatesTags: [LIST_TAG],
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetMessagesQuery,
  useLazyGetMessagesQuery,
  useSendMessageMutation,
  useStartOfficeConversationMutation,
  useMarkConversationReadMutation,
} = chatApi;
