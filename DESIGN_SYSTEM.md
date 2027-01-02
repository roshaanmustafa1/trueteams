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

- People can choose the page background in Settings. The choice is the app's own or a picture of theirs; there are no solid colours (the owner's wish). Over a picture each person sets the blur, the overlay, its colour and the colour of the page text, for light and dark mode apart; it starts as black (navy in dark mode) at 60% with a 4px blur. The page text is Auto unless chosen: black or white, whichever stands out more on the upper half of the picture with its overlay (`textOver` in `layout/background.ts`). Give text that lies straight on the page `pageText` or `pageMutedText`. The name of a page is a `PageHeading`: a card-coloured pill with the page's icon on royal blue. With a colour chosen by hand, text outside cards can be hard to read on some pictures.

- Surfaces have no outline. What lies on the page has `shadow-soft`, what floats over it `shadow-raised`; both have a light and a dark value in `globals.css`. Lists on the board have `shadow-around`, the same on all four sides. Cards on the board have `shadow-even` (`shadow-even-raised` under the pointer), the same above as below. Their first step is a tight, blurred edge that keeps white apart from white. A surface that shows a selection keeps `border border-transparent`, so nothing moves when the border gets its colour. Borders remain on text fields, dashed empty places, selections and between rows.

## Type, icons, and interaction

Use Geist Sans; Inter is an alternative. Use Lucide React with consistent stroke weights, never emoji application icons. Icons in buttons, links and menu items move on hover (`components/icons/hover-icons.tsx`), and icons for a state may turn into one another (`components/icons/state-icon.tsx`); both keep Lucide's shapes. Icons on the board, and icons that are not part of a control, stay still. Support keyboard interaction, visible focus, reduced motion, accessible contrast, and responsive desktop/tablet/mobile web layouts.

## Avoid

New colours or gradients beyond those above, purple styling, oversized components, heavy shadows, decorative promotional sections, and inconsistent icon styles.

## Component conventions

- Define theme values only in `apps/web/app/globals.css` under `:root` and `.dark`. Expose new semantic roles in Tailwind’s inline theme. Use Tailwind utilities throughout components. Avoid inline colors, arbitrary color utilities, custom selectors and component stylesheets.
- Pair `bg-background` with `text-foreground`, `bg-card` with `text-card-foreground` and action surfaces with their matching foreground. Use `border-input` for controls, `ring-ring` for focus and `text-destructive` for errors. Named palette utilities are for swatches.
- Use Geist Sans for headings and body text. Use Geist Mono for code and numeric specimens. Default to text-sm for controls and text-base for mobile inputs. Use the Tailwind spacing scale with gaps of 2–3 for controls and 5–6 for sections. Buttons and inputs are fully rounded, cards use rounded-2xl (18px) and dialogs rounded-3xl (20px). Corners inside a surface follow Border radius below.
- Import primitives from `@/components/ui`. Keep sample data and interactions in `@/components/design-system`. Compose Base UI triggers using render to avoid nested buttons. Use the native Select for forms and DropdownMenu for commands or settings.
- Project marks are circles at every size, like avatars.
- Give each input a label and connect errors with aria-describedby. Provide names for icon buttons, hide decorative icons from assistive technology and keep animations motion-safe. Toasts supplement persistent form errors and appear under the header, on the side of its bell.
- ThemeSwitcher supports light, dark and system settings through next-themes. The existing D shortcut remains available outside editing fields.

- Shared primitives also include Avatar, Card, Checkbox, Empty, FormError, SegmentedControl and Switch. Use them before writing the same markup again. The project tabs and the Messages pill use `components/react-bits/rubber-segment.tsx` instead. A form that sends something to someone submits with `components/react-bits/fold-send.tsx`.
- Solid colours that repeat have a token (`--blue`; `--cyan`, `--green` and `--blue-fill` on the website). Keep a see-through colour as a literal, `rgb(61 123 255 / 0.3)`: the build rounds its opacity, and building it from a variable shifts it slightly. The website keeps its own scoped tokens in `app/(site)/site.css`; its dark surfaces point at the app's.

## Border radius

Two nested corners look right when they share one centre:

**inner radius = max(0, outer radius − inset)**

The inset is the distance between the two edges: padding, plus the outer border even when it is transparent. Apply it again at each level. With unequal insets, use the smaller one. Example: a board list is 18px round with a 1px border and 6px of padding, so its cards are 11px.

Use the formula while the inset is at most 20px and the result at least 4px. Beyond that the corners no longer read as a pair, and the part takes the radius of its own kind from the table. A part is never rounder than the surface around it, unless it is a pill or circle.

Tokens, in `apps/web/app/globals.css`; all follow `--radius` (10px):

| Class            | Size   | For                                                                                 |
| ---------------- | ------ | ----------------------------------------------------------------------------------- |
| `rounded-xs`     | 4px    | Key hints, language codes, timeline bars, pictures in a nested file row             |
| `rounded-sm`     | 6px    | 12px inside a panel: rows of a card's side panel, a comment's file                  |
| `rounded-md`     | 8px    | Small controls under about 28px, tooltips                                           |
| `rounded-lg`     | 10px   | 8px inside a panel: conversations, recipients, search results                       |
| `rounded-card`   | 11px   | Cards in a board list, their dragged copy, placeholder, skeleton and new card form  |
| `rounded-option` | 12px   | 6px inside a panel or 8px inside a popover: options of menus and selects            |
| `rounded-xl`     | 16.2px | Parts on their own: text areas, the message box, background tiles, file rows, dates |
| `rounded-2xl`    | 18px   | Panels, board lists, menus, chat windows, toasts                                    |
| `rounded-3xl`    | 20px   | Dialogs and popovers                                                                |
| `rounded-full`   | pill   | Buttons, inputs, badges, avatars, project marks, switches, tabs                     |

- Exceptions: pills and circles ignore the formula. The closed Messaging bar is a pill and becomes a panel when it opens. The chat's message box stays `rounded-xl`, the owner's choice; the formula would give 6px. Message bubbles have one small corner (`rounded-ee-md` or `rounded-es-md`) on the sender's side. The scrollbars have shapes of their own.
- The website has its own sizes in `app/(site)/site.css`; write a nested one there as the calculation, like `.menu-icon`.
- New component: take the outer radius from the table, measure the inset, subtract, and use the class with that value. If a new pair needs another value and is used more than once, add a token written as a calculation. No bare `rounded` and no pixel values. `cn` does not know `rounded-card` and `rounded-option`, so do not use them to override another radius.

## Surfaces

In light mode the workspace sits on a near-white canvas, with white cards and lists, told apart by their shadows, and blue for the open page. The cards of the Overview are the exception: clear glass with a light edge and a soft white sheen (`features/dashboard/widgets/glass.ts`), the owner's wish. Over a chosen picture the glass is denser, so words stay readable. On glass, put red or amber words in a filled badge, not straight on the card. In dark mode the canvas is the deepest navy and cards and navigation are one step lighter. Board columns are solid in both modes, with cards one shade apart from them. What is selected, counts and stage names are filled the same in both modes: `bg-button` (royal blue) or a `bg-solid-*` colour, with white words. `--primary` is for links, focus and charts, which need the light blue in dark mode.
