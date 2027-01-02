import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, springy } from "./helpers"

const person = pose(
  { y: [0, -1.5, 0], rotate: [0, -4, 0] },
  { duration: 0.7, times: [0, 0.3, 1], ease: ["easeInOut", springy] }
)
const head = pose(
  { rotate: [0, 10, 0] },
  {
    duration: 0.7,
    delay: 0.05,
    times: [0, 0.32, 1],
    ease: ["easeInOut", springy],
  }
)
const friend = pose(
  { x: [0, 1, 0], y: [0, -1.5, 0] },
  {
    duration: 0.7,
    delay: 0.08,
    times: [0, 0.32, 1],
    ease: ["easeInOut", springy],
  }
)

export default createAnimatedIcon({
  name: "users",
  render: (part) => (
    <>
      <m.g {...part(person)} style={pivot(9, 21)}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <m.circle {...part(head)} cx="9" cy="7" r="4" style={pivot(9, 13)} />
      </m.g>
      <m.g {...part(friend)}>
        <path d="M16 3.128a4 4 0 0 1 0 7.744" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </m.g>
    </>
  ),
})
