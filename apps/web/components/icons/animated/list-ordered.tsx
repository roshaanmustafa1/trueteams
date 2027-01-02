import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, redraw, snap, springy } from "./helpers"

const line = (delay: number) =>
  pose(
    { x: [0, 3.3, 0] },
    { duration: 0.55, delay, times: [0, 0.3, 1], ease: [snap, springy] }
  )

export default createAnimatedIcon({
  name: "list-ordered",
  render: (part) => (
    <>
      <m.path {...part(redraw(0, 0.35))} d="M4 4h1v5" />
      <m.path {...part(redraw(0.08, 0.3))} d="M4 9h2" />
      <m.path
        {...part(redraw(0.16, 0.45))}
        d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"
      />
      <m.path {...part(line(0.03))} d="M11 5h10" />
      <m.path {...part(line(0.1))} d="M11 12h10" />
      <m.path {...part(line(0.17))} d="M11 19h10" />
    </>
  ),
})
