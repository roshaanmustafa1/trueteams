import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, springy } from "./helpers"

const knob = (direction: number, delay: number) =>
  pose(
    { x: [0, 3.5 * direction, 0] },
    { duration: 0.68, delay, times: [0, 0.32, 1], ease: ["easeInOut", springy] }
  )

export default createAnimatedIcon({
  name: "settings-2",
  render: (part) => (
    <>
      <path d="M14 17H5" />
      <path d="M19 7h-9" />
      <m.circle {...part(knob(-1, 0.06))} cx="17" cy="17" r="3" />
      <m.circle {...part(knob(1, 0))} cx="7" cy="7" r="3" />
    </>
  ),
})
