import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, springy } from "./helpers"

const nudge = pose(
  { y: [0, 3, 0] },
  { duration: 0.65, times: [0, 0.28, 1], ease: ["easeInOut", springy] }
)

export default createAnimatedIcon({
  name: "chevron-down",
  render: (part) => <m.path {...part(nudge)} d="m6 9 6 6 6-6" />,
})
