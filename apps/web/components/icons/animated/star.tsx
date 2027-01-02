import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { centered, edge, hop, pose, snap, springy } from "./helpers"

const twirl = pose(
  { scale: [1, 0.82, 1.18, 1], rotate: [0, 0, -13.31, 0] },
  {
    duration: 0.7,
    times: [0, 0.12, 0.35, 1],
    ease: ["easeInOut", snap, springy],
    reset: true,
  }
)

export default createAnimatedIcon({
  name: "star",
  render: (part) => (
    <m.g {...part(hop(0.7))} style={centered}>
      <m.path
        {...part(twirl)}
        d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"
        style={edge(0.5, 0.55)}
      />
    </m.g>
  ),
})
