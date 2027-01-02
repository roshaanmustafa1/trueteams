import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, snap, springy } from "./helpers"

const corner = (x: number, y: number) =>
  pose(
    { x: [0, x, 0], y: [0, y, 0] },
    { duration: 0.7, times: [0, 0.28, 1], ease: [snap, springy] }
  )

export default createAnimatedIcon({
  name: "minimize-2",
  render: (part) => (
    <>
      <m.g {...part(corner(-3, 3))}>
        <path d="m14 10 7-7" />
        <path d="M20 10h-6V4" />
      </m.g>
      <m.g {...part(corner(3, -3))}>
        <path d="m3 21 7-7" />
        <path d="M4 14h6v6" />
      </m.g>
    </>
  ),
})
