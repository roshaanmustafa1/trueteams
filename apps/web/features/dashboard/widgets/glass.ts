/**
 * Turns a panel of the overview into a pane of glass: the page shows through,
 * blurred, with a light edge and a sheen from two corners.
 */
const pane =
  "border-white/80 bg-card/25 bg-linear-to-br from-white/60 via-white/5 to-white/25 inset-ring inset-ring-white/50 backdrop-blur-md backdrop-saturate-200 dark:border-white/20 dark:bg-card/20 dark:from-white/18 dark:via-white/3 dark:to-white/8 dark:inset-ring-white/8"
/** A picture can be anything, so words on it need more behind them. */
const overPicture =
  "in-data-[backdrop=picture]:bg-card/55 dark:in-data-[backdrop=picture]:bg-card/50"
/** What is grey on a white card is a tint of the glass here, and words and charts are darker. */
const inside =
  "not-dark:[--primary:var(--navy)] [--border:color-mix(in_srgb,var(--ink)_14%,transparent)] [--muted:color-mix(in_srgb,var(--ink)_9%,transparent)] [--muted-foreground:color-mix(in_srgb,var(--ink)_90%,white)] dark:[--muted-foreground:color-mix(in_srgb,var(--ink)_75%,var(--canvas))]"
/** Solid for those who ask their system for less transparency. */
const solid =
  "[@media(prefers-reduced-transparency:reduce)]:bg-card! [@media(prefers-reduced-transparency:reduce)]:bg-none"

export const glass = [pane, overPicture, inside, solid].join(" ")
