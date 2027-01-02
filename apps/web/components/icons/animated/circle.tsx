import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, springy } from "./helpers"

const roll = pose(
  { x: [0, -1.2, 2.4, 0], rotate: [0, -8, 16, 0] },
  {
    duration: 0.72,
    times: [0, 0.18, 0.42, 1],
    ease: ["easeInOut", "easeInOut", springy],
  }
)

export default createAnimatedIcon({
  name: "circle",
  render: (part) => (
    <m.circle {...part(roll)} cx="12" cy="12" r="10" style={pivot(12, 12)} />
  ),
})
