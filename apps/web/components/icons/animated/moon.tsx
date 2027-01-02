import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { pivot, pose, snap, springy } from "./helpers"

const orbit = pose(
  { rotate: [0, 3.03, 0] },
  {
    duration: 0.75,
    times: [0, 0.16, 1],
    ease: ["easeInOut", springy],
    reset: true,
  }
)
const trace = pose(
  { pathLength: [1, 1, 0.25, 1] },
  {
    duration: 0.75,
    times: [0, 0.16, 0.32, 1],
    ease: ["easeInOut", "easeIn", snap],
  }
)

export default createAnimatedIcon({
  name: "moon",
  render: (part) => (
    <m.g {...part(orbit)} style={pivot(12, 12)}>
      <m.path
        {...part(trace)}
        d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
      />
    </m.g>
  ),
})
