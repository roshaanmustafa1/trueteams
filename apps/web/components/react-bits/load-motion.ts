/** For LazyMotion: the animation code comes after the page. */
export const loadMotion = () =>
  import("./motion-features").then((loaded) => loaded.default)
