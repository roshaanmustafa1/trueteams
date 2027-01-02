import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pose, springy } from "./helpers"

const turn = pose(
  { rotate: [0, 30, 0] },
  { duration: 0.72, times: [0, 0.32, 1], ease: ["easeInOut", springy] }
)
const hub = pose(
  { scale: [1, 0.88, 1] },
  {
    duration: 0.72,
    delay: 0.05,
    times: [0, 0.32, 1],
    ease: ["easeInOut", springy],
  }
)

export default createAnimatedIcon({
  name: "settings",
  render: (part) => (
    <>
      <m.path
        {...part(turn)}
        d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"
        style={centered}
      />
      <m.circle {...part(hub)} cx="12" cy="12" r="3" style={centered} />
    </>
  ),
})
