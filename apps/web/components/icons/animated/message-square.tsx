import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, snap, springy } from "./helpers"

const speak = pose(
  { scale: [1, 0.89, 1.09, 1], rotate: [0, 3.6, -6, 0] },
  {
    duration: 0.7,
    times: [0, 0.14, 0.3, 1],
    ease: ["easeInOut", snap, springy],
  }
)

export default createAnimatedIcon({
  name: "message-square",
  render: (part) => (
    <m.g {...part(speak)} style={pivot(3, 21)}>
      <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
    </m.g>
  ),
})
