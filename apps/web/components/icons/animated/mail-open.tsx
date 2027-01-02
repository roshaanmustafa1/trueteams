import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { edge, pose, snap, springy } from "./helpers"

const lift = pose(
  { y: [0, -2.4, 0] },
  { duration: 0.65, times: [0, 0.3, 1], ease: [snap, springy] }
)
const fold = pose(
  { scaleY: [1, 0.04, 1] },
  { duration: 0.65, times: [0, 0.3, 1], ease: [snap, springy] }
)

export default createAnimatedIcon({
  name: "mail-open",
  render: (part) => (
    <m.g {...part(lift)}>
      <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0z" />
      <m.path
        {...part(fold)}
        d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"
        style={edge(0.5, 0)}
      />
    </m.g>
  ),
})
