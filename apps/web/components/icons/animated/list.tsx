import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pose, snap, springy } from "./helpers"

const line = (delay: number) =>
  pose(
    { x: [0, 1.8, 0] },
    { duration: 0.55, delay, times: [0, 0.3, 1], ease: [snap, springy] }
  )
const dot = (delay: number) =>
  pose(
    { y: [0, -1.8, 0] },
    { duration: 0.55, delay, times: [0, 0.3, 1], ease: [snap, springy] }
  )

export default createAnimatedIcon({
  name: "list",
  render: (part) => (
    <>
      <m.path {...part(dot(0))} d="M3 5h.01" />
      <m.path {...part(dot(0.07))} d="M3 12h.01" />
      <m.path {...part(dot(0.14))} d="M3 19h.01" />
      <m.path {...part(line(0.03))} d="M8 5h13" />
      <m.path {...part(line(0.1))} d="M8 12h13" />
      <m.path {...part(line(0.17))} d="M8 19h13" />
    </>
  ),
})
