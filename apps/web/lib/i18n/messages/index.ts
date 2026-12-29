import { auth } from "./auth"
import { chat } from "./chat"
import { common } from "./common"
import { settings } from "./settings"
import { tasks } from "./tasks"
import { views } from "./views"
import type { Messages } from "./types"

/** Every translation. A key belongs in one file only. */
export const messages: Messages = {
  ...common,
  ...auth,
  ...tasks,
  ...chat,
  ...views,
  ...settings,
}
