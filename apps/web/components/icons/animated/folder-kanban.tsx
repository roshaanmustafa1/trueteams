import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { edge, jelly, pose, snap, springy } from "./helpers"

const card = (delay: number) =>
  pose(
    { y: [0, 0.6, -3, 0] },
    {
      duration: 0.5,
      delay,
      times: [0, 0.15, 0.4, 1],
      ease: ["easeInOut", snap, springy],
    }
  )

export default createAnimatedIcon({
  name: "folder-kanban",
  render: (part) => (
    <>
      <m.path
        {...part(jelly(0.5, 0.75))}
        d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2"
        style={edge(0.5, 1)}
      />
      <m.path {...part(card(0))} d="M8 10v4" />
      <m.path {...part(card(0.08))} d="M12 10v2" />
      <m.path {...part(card(0.16))} d="M16 10v6" />
    </>
  ),
})
