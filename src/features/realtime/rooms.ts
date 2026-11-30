/** Conversation ids the app is currently joined to (an open, focused chat). Used to skip redundant toasts. */
const active = new Set<string>();

export const activeConversationIds = () => active;
export const markConversationActive = (id: string, on: boolean) => {
  if (on) active.add(id);
  else active.delete(id);
};
