# TrueTeams Design System Direction

The interactive component preview lives at `/design-system`. The dashboard at `/` uses these primitives and the semantic navigation, success, warning and info tokens.

## Personality

Premium, minimal, professional enterprise SaaS focused on productivity. Use clean typography, consistent Lucide iconography, efficient generous spacing, subtle borders, minimal shadows, and purposeful motion. Trello, Linear, and ClickUp are references for qualities, not interfaces to copy.

## Palette

The approved design is blue: navy and royal blue on pale blue in light mode, and deep navy with light blue accents in dark mode. The values live in `apps/web/app/globals.css`; this table describes them, and the stylesheet wins if the two ever differ.

| Role                  | Token                     | Light                | Dark                 |
| --------------------- | ------------------------- | -------------------- | -------------------- |
| Page                  | `--canvas`                | `#eef1f9`            | `#030818`            |
| Cards, navigation     | `--surface`               | `#ffffff`            | `#0a1430`            |
| Text                  | `--ink`                   | `#141c2b`            | `#eef3ff`            |
| Secondary text        | `--muted-foreground`      | `#4b556d`            | `#9fadcc`            |
| Primary action, focus | `--primary`, `--ring`     | `#29497b` (royal)    | `#8cc4ff`            |
| Active item fill      | `--accent`                | `#dfe6f1` (ice)      | `#16295a`            |
| Borders               | `--border`                | `#c9d1e3`            | `#1d2b50`            |
| Board columns         | `--column`                | `#dde4f4`            | light blue at 4.5%   |
| Bright blue           | `--blue`                  | `#3d7bff`            | `#3d7bff`            |
| Success, warning      | `--success`, `--warning`  | `#237352`, `#985414` | `#5fd39b`, `#e8b36a` |
| Information, error    | `--info`, `--destructive` | `#435fa0`, `#ad302b` | `#6fd0f5`, `#f58a84` |

Gradients are part of the design, in three places:

- Primary buttons shade from royal to soft blue in light mode (`--primary-image`). In dark mode they are flat.
- The app's page carries a soft blue glow at the top corners and bottom (`--app-glow`).
- The website and the sign-in pages use the bright blue, with cyan and green on the website, for beams, fills and artwork.

The website has its own scoped tokens in `app/(site)/site.css`. Its light mode uses a brighter accent, `#3457e8`; its dark surfaces are the app's.

The global stylesheet maps these values to semantic Tailwind utilities. Verify contrast for text and interactive states; do not treat palette alone as an accessible theme.

## Type, icons, and interaction

Use Geist Sans; Inter is an alternative. Use Lucide React with consistent stroke weights, never emoji application icons. Support keyboard interaction, visible focus, reduced motion, accessible contrast, and responsive desktop/tablet/mobile web layouts.

## Avoid

New colours or gradients beyond those above, purple styling, oversized components, heavy shadows, decorative promotional sections, and inconsistent icon styles.

## Component conventions

- Define theme values only in `apps/web/app/globals.css` under `:root` and `.dark`. Expose new semantic roles in Tailwind’s inline theme. Use Tailwind utilities throughout components. Avoid inline colors, arbitrary color utilities, custom selectors and component stylesheets.
- Pair `bg-background` with `text-foreground`, `bg-card` with `text-card-foreground` and action surfaces with their matching foreground. Use `border-input` for controls, `ring-ring` for focus and `text-destructive` for errors. Named palette utilities are for swatches.
- Use Geist Sans for headings and body text. Use Geist Mono for code and numeric specimens. Default to text-sm for controls and text-base for mobile inputs. Use the Tailwind spacing scale with gaps of 2–3 for controls and 5–6 for sections. Buttons and inputs are fully rounded, cards use rounded-2xl and dialogs rounded-3xl.
- Import primitives from `@/components/ui`. Keep sample data and interactions in `@/components/design-system`. Compose Base UI triggers using render to avoid nested buttons. Use the native Select for forms and DropdownMenu for commands or settings.
- Give each input a label and connect errors with aria-describedby. Provide names for icon buttons, hide decorative icons from assistive technology and keep animations motion-safe. Toasts supplement persistent form errors.
- ThemeSwitcher supports light, dark and system settings through next-themes. The existing D shortcut remains available outside editing fields.

- Shared primitives also include Avatar, Card, Checkbox, Empty, FormError, SegmentedControl and Switch. Use them before writing the same markup again.
- Solid colours that repeat have a token (`--blue`; `--cyan`, `--green` and `--blue-fill` on the website). Keep a see-through colour as a literal, `rgb(61 123 255 / 0.3)`: the build rounds its opacity, and building it from a variable shifts it slightly. The website keeps its own scoped tokens in `app/(site)/site.css`; its dark surfaces point at the app's.

## Surfaces

In light mode the workspace sits on the pale blue canvas, with white cards and navigation and an ice blue fill for the active navigation item. In dark mode the canvas is the deepest navy and cards and navigation are one step lighter. Board columns are a tint between the canvas and the card.
