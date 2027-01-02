import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pivot, pose, redraw, snap, springy } from "./helpers"

const receive = pose(
  { scale: [1, 0.94, 0.94, 1.07, 1] },
  {
    duration: 0.75,
    times: [0, 0.15, 0.35, 0.45, 1],
    ease: [snap, "easeInOut", snap, springy],
  }
)
const flick = pose(
  { rotate: [0, 0, -9.6, 0], y: [0, 0, -0.9, 0] },
  {
    duration: 0.75,
    times: [0, 0.35, 0.45, 1],
    ease: ["easeInOut", snap, springy],
  }
)

export default createAnimatedIcon({
  name: "circle-check",
  render: (part) => (
    <>
      <m.circle {...part(receive)} cx="12" cy="12" r="10" style={centered} />
      <m.g {...part(flick)} style={pivot(11, 14)}>
        <m.path {...part(redraw(0, 0.35))} d="m16 9-5.5 5.5L8 12" />
      </m.g>
    </>
  ),
})
