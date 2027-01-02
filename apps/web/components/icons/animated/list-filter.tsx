import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, snap, springy } from "./helpers"

const sift = (x: number, delay: number) =>
  pose(
    { x: [0, x, 0] },
    { duration: 0.55, delay, times: [0, 0.3, 1], ease: [snap, springy] }
  )

export default createAnimatedIcon({
  name: "list-filter",
  render: (part) => (
    <>
      <m.path {...part(sift(-4, 0))} d="M2 5h20" />
      <m.path {...part(sift(4, 0.07))} d="M6 12h12" />
      <m.path {...part(sift(-4, 0.14))} d="M9 19h6" />
    </>
  ),
})
