import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { edge, jelly, pose, snap, springy } from "./helpers"

const drop = pose(
  { y: [0, -1.8, 2.4, 0] },
  { duration: 0.65, times: [0, 0.18, 0.38, 1], ease: [snap, "easeIn", springy] }
)

export default createAnimatedIcon({
  name: "download",
  render: (part) => (
    <>
      <m.g {...part(drop)}>
        <path d="M12 15V3" />
        <path d="m7 10 5 5 5-5" />
      </m.g>
      <m.path
        {...part(jelly(0.32, 0.65))}
        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
        style={edge(0.5, 1)}
      />
    </>
  ),
})
