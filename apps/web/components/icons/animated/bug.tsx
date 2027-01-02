import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, ring, rubber, snap } from "./helpers"

const scuttle = pose(
  { x: [0, 1.8, 0], rotate: [0, 6, 0] },
  { duration: 0.7, times: [0, 0.25, 1], ease: [snap, rubber] }
)
const legs = (direction: number) =>
  pose(
    { rotate: [0, 18 * direction, 0] },
    { duration: 0.7, times: [0, 0.12, 1], ease: ["easeInOut", ring] }
  )
const twitch = pose(
  { y: [0, -0.9, 0] },
  { duration: 0.6, delay: 0.1, times: [0, 0.2, 1], ease: [snap, ring] }
)

export default createAnimatedIcon({
  name: "bug",
  render: (part) => (
    <m.g {...part(scuttle)} style={pivot(12, 20)}>
      <m.g {...part(twitch)}>
        <path d="m8 2 1.88 1.88" />
        <path d="M14.12 3.88 16 2" />
      </m.g>
      <path d="M9 7.13V6a3 3 0 1 1 6 0v1.13" />
      <path d="M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z" />
      <path d="M12 20v-9" />
      <m.g {...part(legs(1))} style={pivot(6, 13)}>
        <path d="M3 5a4 4 0 0 0 3.55 3.97" />
        <path d="M6 13H2" />
        <path d="M3 21a4 4 0 0 1 3.81-4" />
      </m.g>
      <m.g {...part(legs(-1))} style={pivot(18, 13)}>
        <path d="M21 5a4 4 0 0 1-3.55 3.97" />
        <path d="M22 13h-4" />
        <path d="M21 21a4 4 0 0 0-3.81-4" />
      </m.g>
    </m.g>
  ),
})
