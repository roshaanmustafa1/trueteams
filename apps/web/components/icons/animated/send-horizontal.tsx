import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, hop, pose, springy } from "./helpers"

const flight = pose(
  {
    x: [0, -2, 16, -12, 0],
    scale: [1, 1, 0.7, 0.7, 1],
    opacity: [1, 1, 0, 0, 1],
  },
  {
    duration: 0.65,
    times: [0, 0.15, 0.38, 0.39, 1],
    ease: ["easeInOut", "easeIn", "easeInOut", springy],
  }
)

export default createAnimatedIcon({
  name: "send-horizontal",
  render: (part) => (
    <m.g {...part(hop(0.65))} style={centered}>
      <m.g {...part(flight)} style={centered}>
        <path d="M3.1 5.43a1 1 0 0 1 1.28-1.35l17 7a1 1 0 0 1 0 1.84l-17 7a1 1 0 0 1-1.28-1.35l2.5-5.28a3 3 0 0 0 0-2.58z" />
        <path d="M22 12H6" />
      </m.g>
    </m.g>
  ),
})
