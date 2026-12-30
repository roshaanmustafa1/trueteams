import Link from "next/link"
import { Logo } from "@/components/logo"
import { T } from "@/components/i18n-provider"
import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { connected } from "@/features/api/client"

const points = ["Boards and timelines", "Time tracking", "Documents", "QA"]
const art = "/auth/blue-timeline-transparent"

function Brand({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="flex items-center">
      <Logo className="h-9" onDark={onDark} />
    </span>
  )
}

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-2">
      <aside className="sticky top-0 hidden h-svh p-3 lg:block">
        <div className="relative flex size-full flex-col overflow-hidden rounded-3xl p-10 text-white short:p-7">
          <div className="relative z-10">
            <Link href="/home" className="focus-visible:outline-ring">
              <Brand onDark />
            </Link>
          </div>
          {/* The website's navy and blue light (globals.css). */}
          <div aria-hidden className="auth-backdrop" />
          {/* The artwork takes the room left between logo and text, and goes
              away when that is too little to read it. */}
          <div className="[container-type:size] relative -mx-10 my-6 min-h-0 flex-1 short:-mx-7 short:my-4">
            {/* The drawing covers 15% to 52% of the file's height, the rest is
              empty: hence the pull upwards, and a width of 216cqh, at which
              the drawing is exactly as tall as the room it has. */}
            <picture>
              <source
                media="(prefers-reduced-motion: reduce)"
                srcSet={art + ".avif"}
              />
              {/* next/image would drop the animation. */}
              <img
                src={art + ".webp"}
                alt=""
                width={800}
                height={1000}
                className="pointer-events-none absolute top-0 left-1/2 h-auto w-[min(94cqw,42rem,216cqh)] max-w-none -translate-x-1/2 -translate-y-[15%] [@container_(max-height:7rem)]:hidden"
              />
            </picture>
          </div>
          <div className="relative max-w-md shrink-0 space-y-4 short:space-y-3">
            <p className="text-sm font-medium text-blue-300">
              <T k="Project and team collaboration" />
            </p>
            <p className="text-3xl leading-tight font-semibold tracking-tight xl:text-4xl short:text-2xl">
              <T k="Plan the work together, and see where it stands." />
            </p>
            <p className="text-sm leading-6 text-white/70">
              <T k="Projects, tasks, deadlines and your team in one shared workspace." />
            </p>
            <ul className="flex flex-wrap gap-2">
              {points.map((point) => (
                <li
                  key={point}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium"
                >
                  <T k={point} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-semibold">
            <span className="lg:hidden">
              <Brand />
            </span>
            {!connected && (
              <span className="hidden text-sm lg:inline">
                <T k="Open the demo" />
              </span>
            )}
          </Link>
          <span className="ms-auto flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </span>
        </header>
        <main className="m-auto w-full max-w-[27rem] py-10">{children}</main>
      </div>
    </div>
  )
}
