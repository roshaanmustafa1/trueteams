import type { Chat } from "./data"

/** One name for each conversation. */
export const chatKey = (chat: Chat) =>
  !chat ? "team" : "member" in chat ? chat.member : chat.project
