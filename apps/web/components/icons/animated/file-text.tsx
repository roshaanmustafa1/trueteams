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

export default createAnimatedIcon({
  name: "file-text",
  render: (part) => (
    <m.g {...part(lift)} style={pivot(12, 22)}>
      <m.path {...part(redraw(0.22, 0.35))} d="M14 2v5a1 1 0 0 0 1 1h5" />
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <m.path {...part(redraw(0.08, 0.3))} d="M10 9H8" />
      <m.path {...part(redraw(0.14, 0.4))} d="M16 13H8" />
      <m.path {...part(redraw(0.2, 0.4))} d="M16 17H8" />
    </m.g>
  ),
})
