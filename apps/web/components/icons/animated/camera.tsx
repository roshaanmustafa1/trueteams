import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, pivot, pose, snap, springy } from "./helpers"

const aim = pose(
  { rotate: [0, -6, 0], y: [0, -1.2, 0] },
  { duration: 0.7, times: [0, 0.25, 1], ease: [snap, springy] }
)
const shutter = pose(
  { scale: [1, 1, 0.58, 1] },
  {
    duration: 0.7,
    times: [0, 0.2, 0.32, 1],
    ease: ["easeInOut", "easeIn", springy],
  }
)

export default createAnimatedIcon({
  name: "camera",
  render: (part) => (
    <m.g {...part(aim)} style={pivot(12, 20)}>
      <path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" />
      <m.circle {...part(shutter)} cx="12" cy="13" r="3" style={centered} />
    </m.g>
  ),
})
