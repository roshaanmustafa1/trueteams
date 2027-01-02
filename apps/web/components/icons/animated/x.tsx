import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pose, redraw, snap, springy } from "./helpers"

const press = pose(
  { scale: [1, 0.89, 1] },
  { duration: 0.7, times: [0, 0.14, 1], ease: [snap, springy] }
)

export default createAnimatedIcon({
  name: "x",
  render: (part) => (
    <m.g {...part(press)} style={centered}>
      <m.path {...part(redraw(0.05, 0.35))} d="M18 6 6 18" />
      <m.path {...part(redraw(0.22, 0.35))} d="m6 6 12 12" />
    </m.g>
  ),
})
