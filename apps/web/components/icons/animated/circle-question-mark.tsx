import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pivot, pose, ring, snap, springy } from "./helpers"

const press = pose(
  { scale: [1, 0.93, 1] },
  { duration: 0.7, times: [0, 0.2, 1], ease: [snap, springy] }
)
const puzzle = pose(
  { rotate: [0, -15, 0] },
  { duration: 0.75, times: [0, 0.15, 1], ease: ["easeInOut", ring] }
)
const dot = pose(
  { y: [0, -1.8, 0] },
  { duration: 0.55, delay: 0.1, times: [0, 0.3, 1], ease: [snap, springy] }
)

export default createAnimatedIcon({
  name: "circle-question-mark",
  render: (part) => (
    <>
      <m.circle {...part(press)} cx="12" cy="12" r="10" style={centered} />
      <m.path
        {...part(puzzle)}
        d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"
        style={pivot(12, 13)}
      />
      <m.path {...part(dot)} d="M12 17h.01" />
    </>
  ),
})
