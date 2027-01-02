import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { edge, jelly, pivot, pose, snap, springy } from "./helpers"

const lid = pose(
  { y: [0, -3.6, 0], rotate: [0, -21, 0] },
  { duration: 0.65, times: [0, 0.3, 1], ease: [snap, springy] }
)

export default createAnimatedIcon({
  name: "trash",
  render: (part) => (
    <>
      <m.g {...part(jelly(0.38, 0.65))} style={edge(0.5, 1)}>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
      </m.g>
      <m.g {...part(lid)} style={pivot(3, 6)}>
        <path d="M3 6h18" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </m.g>
    </>
  ),
})
