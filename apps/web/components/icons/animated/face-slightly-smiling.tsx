import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, hop, pivot, pose, redraw, snap, springy } from "./helpers"

const glance = pose(
  { x: [0, -2.4, 0], y: [0, -1.2, 0], rotate: [0, -16.8, 0] },
  { duration: 0.72, times: [0, 0.25, 1], ease: [snap, springy] }
)
const blink = (delay: number) =>
  pose(
    { y: [0, -1.2, 0] },
    { duration: 0.55, delay, times: [0, 0.3, 1], ease: [snap, springy] }
  )

export default createAnimatedIcon({
  name: "face-slightly-smiling",
  render: (part) => (
    <m.g {...part(hop(0.72))} style={centered}>
      <circle cx="12" cy="12" r="10" />
      <m.g {...part(glance)} style={pivot(12, 12)}>
        <m.path {...part(redraw(0.05, 0.5))} d="M16.472 15a6 6 0 0 1-8.943 0" />
        <m.path {...part(blink(0.1))} d="M9 10V9" />
        <m.path {...part(blink(0.16))} d="M15 10V9" />
      </m.g>
    </m.g>
  ),
})
