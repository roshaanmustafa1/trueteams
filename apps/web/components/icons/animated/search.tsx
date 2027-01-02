import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, rubber, snap } from "./helpers"

const zoom = pose(
  { scale: [1, 1.18, 1], rotate: [0, -9, 0] },
  { duration: 0.7, times: [0, 0.25, 1], ease: [snap, rubber] }
)

export default createAnimatedIcon({
  name: "search",
  render: (part) => (
    <m.g {...part(zoom)} style={pivot(11, 11)}>
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </m.g>
  ),
})
