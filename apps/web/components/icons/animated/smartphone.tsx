import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pose, ring, snap, springy } from "./helpers"

const lift = pose(
  { y: [0, 0.6, -1.8, 0] },
  {
    duration: 0.72,
    times: [0, 0.12, 0.3, 1],
    ease: ["easeInOut", snap, springy],
  }
)
const buzz = pose(
  { rotate: [0, 0, -9.6, 0] },
  { duration: 0.72, times: [0, 0.18, 0.3, 1], ease: ["easeInOut", snap, ring] }
)
const ping = pose(
  { scale: [1, 1, 2.2, 1] },
  {
    duration: 0.65,
    delay: 0.05,
    times: [0, 0.3, 0.45, 1],
    ease: ["easeInOut", snap, springy],
  }
)

export default createAnimatedIcon({
  name: "smartphone",
  render: (part) => (
    <m.g {...part(lift)}>
      <m.g {...part(buzz)} style={centered}>
        <rect height="20" rx="2" ry="2" width="12" x="6" y="2" />
        <m.path {...part(ping)} d="M12 18h.01" style={centered} />
      </m.g>
    </m.g>
  ),
})
