/** Chat contract types (`/conversations*`, backend support.service.js). Raw documents use `_id`. */

export interface ChatUser {
  _id: string;
  name: string;
  role?: string;
  avatarUrl?: string | null;
}

export type ConversationKind = "DIRECT" | "GROUP" | "CUSTOMER_SUPPORT" | "AI_SUPPORT";

/** `GET /conversations` → `data[]` (raw conversation + computed `title`, `lastMessage`, `unreadCount`). */
export interface Conversation {
  _id: string;
  kind: ConversationKind;
  name?: string | null;
  status?: "OPEN" | "CLOSED";
  participants: ChatUser[];
  lastMessageAt?: string | null;
  title: string;
  lastMessage: { text: string; at: string; senderId?: string | null } | null;
  unreadCount: number;
}

/** Socket `conversation:updated` (sent to `user:<id>`); `unreadCount` is the recipient's own. */
export interface ConversationUpdatedEvent {
  conversationId: string;
  kind: ConversationKind;
  status?: "OPEN" | "CLOSED";
  handledBy?: string | null;
  lastMessageAt?: string | null;
  lastMessage: { text: string; at: string; senderId?: string | null; source?: MessageSource } | null;
  unreadCount: number;
}

export type MessageSource = "HUMAN" | "AI" | "SYSTEM";

/** One message. `senderId` is populated in lists, a bare id in the `POST` response, and absent on SYSTEM messages. */
export interface ConversationMessage {
  _id: string;
  conversationId: string;
  senderId?: ChatUser | string | null;
  source: MessageSource;
  text: string;
  attachments?: string[];
  readBy?: string[];
  createdAt: string;
}

/** `GET /conversations/:id/messages` (newest first). `meta.conversation` has populated participants. */
export interface MessagesResponse {
  success: boolean;
  data: ConversationMessage[];
  meta: { conversation: Conversation; hasMore: boolean };
}

export interface MessagesArg {
  id: string;
  /** ISO `createdAt` of the oldest message already loaded */
  before?: string;
}

export interface SendMessageArg {
  id: string;
  /** 1-8000 characters (required by the backend, even with attachments) */
  text: string;
  /** up to 4 uploaded URLs */
  attachments?: string[];
}
