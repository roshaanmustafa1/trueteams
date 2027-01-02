import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, springy } from "./helpers"

const knob = (distance: number, delay: number) =>
  pose(
    { x: [0, distance, 0] },
    { duration: 0.68, delay, times: [0, 0.32, 1], ease: ["easeInOut", springy] }
  )

export default createAnimatedIcon({
  name: "sliders-horizontal",
  render: (part) => (
    <>
      <m.path {...part(knob(-1.5, 0))} d="M21 5h-7" />
      <m.path {...part(knob(-1.5, 0))} d="M10 5H3" />
      <m.path {...part(knob(1.5, 0.07))} d="M21 12h-9" />
      <m.path {...part(knob(1.5, 0.07))} d="M8 12H3" />
      <m.path {...part(knob(-1.5, 0.14))} d="M21 19h-5" />
      <m.path {...part(knob(-1.5, 0.14))} d="M12 19H3" />
      <m.path {...part(knob(-3.5, 0))} d="M14 3v4" />
      <m.path {...part(knob(3.5, 0.07))} d="M8 10v4" />
      <m.path {...part(knob(-3.5, 0.14))} d="M16 17v4" />
    </>
  ),
})
