import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pose, rubber } from "./helpers"

const nod = pose(
  { rotate: [0, -12, 0], scale: [1, 0.91, 1] },
  { duration: 0.7, times: [0, 0.2, 1], ease: ["easeInOut", rubber] }
)

export default createAnimatedIcon({
  name: "plus",
  render: (part) => (
    <m.g {...part(nod)} style={centered}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </m.g>
  ),
})
