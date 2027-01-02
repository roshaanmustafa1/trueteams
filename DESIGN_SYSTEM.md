# TrueTeams Design System Direction

The interactive component preview lives at `/design-system`. The dashboard at `/` uses these primitives and the semantic navigation, success, warning and info tokens.

## Personality

Premium, minimal, professional enterprise SaaS focused on productivity. Use clean typography, consistent Lucide iconography, efficient generous spacing, small soft shadows instead of outlines, and purposeful motion. Trello, Linear, and ClickUp are references for qualities, not interfaces to copy.

## Palette

The design is blue: one clear blue on neutral graphite greys and white in light mode, and deep navy with light blue accents in dark mode. The values live in `apps/web/app/globals.css`; this table describes the app's, and the stylesheet wins if the two ever differ. The app's light values are in the `[data-dashboard]` block.

| Role                   | Token                     | Light                | Dark                 |
| ---------------------- | ------------------------- | -------------------- | -------------------- |
| Page                   | `--canvas`                | `#f7f8fa`            | `#030818`            |
| Cards, navigation      | `--surface`               | `#ffffff`            | `#0a1430`            |
| Text                   | `--ink`                   | `#16181d`            | `#eef3ff`            |
| Secondary text         | `--muted-foreground`      | `#5a606b`            | `#9fadcc`            |
| Main buttons           | `--button`                | `#02457a` (royal)    | `#02457a`            |
| Main button, hovered   | `--button-hover`          | `#1b2f52`            | `#1b2f52`            |
| Links, selected, focus | `--primary`, `--ring`     | `#02457a` (royal)    | `#8cc4ff`            |
| Active item fill       | `--accent`                | `#e9ecf1` (grey)     | `#16295a`            |
| Borders                | `--border`                | `#dfe2e8`            | `#1d2b50`            |
| Board columns          | `--column`                | `#ffffff`            | `#0a1430`            |
| Board cards            | `--task`                  | `#f7f8fa`            | as `--surface`       |
| Bright blue            | `--blue`                  | `#3d7bff`            | `#3d7bff`            |
| Success, warning       | `--success`, `--warning`  | `#15734a`, `#9a5300` | `#5fd39b`, `#e8b36a` |
| Information, error     | `--info`, `--destructive` | `#1d4f91`, `#b42318` | `#6fd0f5`, `#f58a84` |

Gradients are part of the design, in three places:

- Primary buttons outside the app shade from royal to soft blue in light mode (`--primary-image`). In the app and in dark mode they are flat.
- The app's own background is React Bits' GradientWaves, rolling slowly (`features/dashboard/layout/moving-waves.tsx`): the owner's greys in light mode, navy in dark mode. The colours are `waves` in `layout/background.ts`. On the light waves small grey text is darker; blue, green and red text belongs on cards, not straight on the page. It holds still while a card is dragged, on phones and with reduced motion.
- The website and the sign-in pages use the bright blue, with cyan and green on the website, for beams, fills and artwork.

The website has its own scoped tokens in `app/(site)/site.css`. Its light mode uses a brighter accent, `#3457e8`; its dark surfaces are the app's.

The global stylesheet maps these values to semantic Tailwind utilities. Verify contrast for text and interactive states; do not treat palette alone as an accessible theme.

- People can choose the page background in Settings. The choice is the app's own or a picture of theirs; there are no solid colours (the owner's wish). Over a picture each person sets the blur, the overlay, its colour and the colour of the page text, for light and dark mode apart; it starts as black (navy in dark mode) at 60% with a 4px blur. Give text that lies straight on the page `pageText` or `pageMutedText`. The name of a page is a `PageHeading`: a card-coloured pill with the page's icon on royal blue. Text outside cards can still be hard to read on dark pictures in light mode and on bright ones in dark mode.

- Surfaces have no outline. What lies on the page has `shadow-soft`, what floats over it `shadow-raised`; both have a light and a dark value in `globals.css`. Cards on the board have `shadow-even` (`shadow-even-raised` under the pointer), the same above as below. Their first step is a tight, blurred edge that keeps white apart from white. A surface that shows a selection keeps `border border-transparent`, so nothing moves when the border gets its colour. Borders remain on text fields, dashed empty places, selections and between rows.

## Type, icons, and interaction

Use Geist Sans; Inter is an alternative. Use Lucide React with consistent stroke weights, never emoji application icons. Icons in buttons, links and menu items move on hover (`components/icons/hover-icons.tsx`), and icons for a state may turn into one another (`components/icons/state-icon.tsx`); both keep Lucide's shapes. Icons on the board, and icons that are not part of a control, stay still. Support keyboard interaction, visible focus, reduced motion, accessible contrast, and responsive desktop/tablet/mobile web layouts.

## Avoid

New colours or gradients beyond those above, purple styling, oversized components, heavy shadows, decorative promotional sections, and inconsistent icon styles.

## Component conventions

- Define theme values only in `apps/web/app/globals.css` under `:root` and `.dark`. Expose new semantic roles in Tailwind’s inline theme. Use Tailwind utilities throughout components. Avoid inline colors, arbitrary color utilities, custom selectors and component stylesheets.
- Pair `bg-background` with `text-foreground`, `bg-card` with `text-card-foreground` and action surfaces with their matching foreground. Use `border-input` for controls, `ring-ring` for focus and `text-destructive` for errors. Named palette utilities are for swatches.
- Use Geist Sans for headings and body text. Use Geist Mono for code and numeric specimens. Default to text-sm for controls and text-base for mobile inputs. Use the Tailwind spacing scale with gaps of 2–3 for controls and 5–6 for sections. Buttons and inputs are fully rounded, cards use rounded-2xl (18px) and dialogs rounded-3xl (20px). What lies inside a surface is 10% less round than it: a panel in a dialog is rounded-2xl, a card, tile, row or text area in a panel or list rounded-xl (16.2px). Small parts under about 28px keep rounded-md or rounded-lg; a larger one would make them circles.
- Import primitives from `@/components/ui`. Keep sample data and interactions in `@/components/design-system`. Compose Base UI triggers using render to avoid nested buttons. Use the native Select for forms and DropdownMenu for commands or settings.
- Give each input a label and connect errors with aria-describedby. Provide names for icon buttons, hide decorative icons from assistive technology and keep animations motion-safe. Toasts supplement persistent form errors.
- ThemeSwitcher supports light, dark and system settings through next-themes. The existing D shortcut remains available outside editing fields.

- Shared primitives also include Avatar, Card, Checkbox, Empty, FormError, SegmentedControl and Switch. Use them before writing the same markup again. The project tabs and the Messages pill use `components/react-bits/rubber-segment.tsx` instead. A form that sends something to someone submits with `components/react-bits/fold-send.tsx`.
- Solid colours that repeat have a token (`--blue`; `--cyan`, `--green` and `--blue-fill` on the website). Keep a see-through colour as a literal, `rgb(61 123 255 / 0.3)`: the build rounds its opacity, and building it from a variable shifts it slightly. The website keeps its own scoped tokens in `app/(site)/site.css`; its dark surfaces point at the app's.

## Surfaces

In light mode the workspace sits on a near-white canvas, with white cards and lists, told apart by their shadows, and blue for the open page. In dark mode the canvas is the deepest navy and cards and navigation are one step lighter. Board columns are solid in both modes, with cards one shade apart from them. What is selected, counts and stage names are filled the same in both modes: `bg-button` (royal blue) or a `bg-solid-*` colour, with white words. `--primary` is for links, focus and charts, which need the light blue in dark mode.
