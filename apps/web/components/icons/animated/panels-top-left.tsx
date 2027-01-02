import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, hop, pivot, pose, snap, springy } from "./helpers"

const timing = { duration: 0.7, times: [0, 0.3, 1], ease: [snap, springy] }

export default createAnimatedIcon({
  name: "panels-top-left",
  render: (part) => (
    <m.g {...part(hop(0.7))} style={centered}>
      <rect height="18" rx="2" width="18" x="3" y="3" />
      <m.path {...part(pose({ y: [0, -2.4, 0] }, timing))} d="M3 9h18" />
      <m.path
        {...part(pose({ scaleY: [1, 1.2, 1] }, timing))}
        d="M9 21V9"
        style={pivot(9, 21)}
      />
    </m.g>
  ),
})
