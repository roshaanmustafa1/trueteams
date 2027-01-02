import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pivot, pose, rubber, springy } from "./helpers"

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

const nod = pose(
  { rotate: [0, -12, 0], scale: [1, 0.91, 1] },
  { duration: 0.7, times: [0, 0.2, 1], ease: ["easeInOut", rubber] }
)

export default createAnimatedIcon({
  name: "user-plus",
  render: (part) => (
    <>
      <m.g {...part(person)} style={pivot(9, 21)}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <m.circle {...part(head)} cx="9" cy="7" r="4" style={pivot(9, 13)} />
      </m.g>
      <m.g {...part(nod)} style={centered}>
        <line x1="19" x2="19" y1="8" y2="14" />
        <line x1="22" x2="16" y1="11" y2="11" />
      </m.g>
    </>
  ),
})
