import { useEffect, useState } from "react";
import { AppState } from "react-native";
import type { ChatUser, Conversation, ConversationMessage } from "@/api/chatTypes";

/** Text sent when only photos are picked: the backend requires `text` (1-8000). Hidden again in the bubble. */
export const DEFAULT_PHOTO_TEXT = "Photo";
export const MAX_MESSAGE_LENGTH = 8000;
export const MAX_ATTACHMENTS = 4;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n: number) => String(n).padStart(2, "0");
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const hhmm = (iso?: string | null) => {
  const d = new Date(iso ?? "");
  return isNaN(d.getTime()) ? "" : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "Today" or "19 August" (with the year when it is not this year) */
export const dayLabel = (iso?: string | null) => {
  const d = new Date(iso ?? "");
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  if (sameDay(d, now)) return "Today";
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
};

/** chat list time: HH:mm today, otherwise "19 Aug" */
export const rowTime = (iso?: string | null) => {
  const d = new Date(iso ?? "");
  if (isNaN(d.getTime())) return "";
  return sameDay(d, new Date()) ? hhmm(iso) : `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};

export const senderIdOf = (m: Pick<ConversationMessage, "senderId">): string | undefined =>
  !m.senderId ? undefined : typeof m.senderId === "string" ? m.senderId : m.senderId._id;

export const othersOf = (c: Pick<Conversation, "participants">, meId?: string): ChatUser[] =>
  c.participants.filter((p) => p._id !== meId);

export const initialOf = (name?: string) => (name?.trim()[0] ?? "?").toUpperCase();

/** true while the app is in the foreground */
export function useAppActive() {
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => sub.remove();
  }, []);
  return active;
}
