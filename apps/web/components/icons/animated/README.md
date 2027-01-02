# Animated icons

Copied from [lucide-animated-icons](https://github.com/Gaurussel/lucide-animated-icons) 0.2.7 (ISC, see `LICENSE`), so that they stay when the package does not. Use them through `../hover-icons.tsx`, which shows the plain Lucide icon and loads the moving one when it is first needed.

Changed here: the icons use Motion's small `m` components instead of `motion`, and take their state from a prop instead of a context. Paths follow the installed `lucide-react`, which has redrawn some icons since; a test checks that. To add one, copy its file, make the same changes and add a line to `hover-icons.tsx`.
