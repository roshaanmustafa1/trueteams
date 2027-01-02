import * as m from "motion/react-m"
import { createAnimatedIcon } from "./create-animated-icon"
import { edge, jelly, pose, springy } from "./helpers"

const slideTo = (x: number, delay: number) =>
  pose(
    { x: [0, x, 0] },
    { duration: 0.68, delay, times: [0, 0.32, 1], ease: ["easeInOut", springy] }
  )

export default createAnimatedIcon({
  name: "columns-2",
  render: (part) => (
    <>
      <m.rect
        {...part(jelly(0.32, 0.75))}
        height="18"
        rx="2"
        style={edge(0, 0.5)}
        width="18"
        x="3"
        y="3"
      />
      <m.path {...part(slideTo(-3.2, 0))} d="M12 3v18" />
    </>
  ),
})
