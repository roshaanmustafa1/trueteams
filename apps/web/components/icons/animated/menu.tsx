import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, springy } from "./helpers"

const slat = (x: number, delay: number) =>
  pose(
    { x: [0, x, 0] },
    { duration: 0.65, delay, times: [0, 0.32, 1], ease: ["easeInOut", springy] }
  )

export default createAnimatedIcon({
  name: "menu",
  render: (part) => (
    <>
      <m.path {...part(slat(-2.5, 0))} d="M4 5h16" />
      <m.path {...part(slat(2.5, 0.06))} d="M4 12h16" />
      <m.path {...part(slat(-2.5, 0.12))} d="M4 19h16" />
    </>
  ),
})
