import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, redraw, snap, springy } from "./helpers"

const lift = pose(
  { y: [0, 0.6, -2.4, 0], rotate: [0, 0, -3, 0] },
  {
    duration: 0.75,
    times: [0, 0.12, 0.35, 1],
    ease: ["easeInOut", snap, springy],
  }
)
const launch = pose(
  { y: [0, -4.8, 0], opacity: [1, 0, 1] },
  { duration: 0.7, times: [0, 0.28, 1], ease: [snap, springy] }
)

export default createAnimatedIcon({
  name: "file-up",
  render: (part) => (
    <m.g {...part(lift)} style={pivot(12, 22)}>
      <m.path {...part(redraw(0.22, 0.35))} d="M14 2v5a1 1 0 0 0 1 1h5" />
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <m.g {...part(launch)}>
        <m.path {...part(redraw(0.2, 0.35))} d="M12 12v6" />
        <m.path {...part(redraw(0.25, 0.35))} d="m15 15-3-3-3 3" />
      </m.g>
    </m.g>
  ),
})
