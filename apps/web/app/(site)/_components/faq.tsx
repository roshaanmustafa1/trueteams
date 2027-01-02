import {
  CreditCardIcon,
  GlobeIcon,
  MessageSquareIcon,
  PlusIcon,
  Share2Icon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "@/components/icons/hover-icons"
import Link from "next/link"

const questions = [
  [
    CreditCardIcon,
    "Is TrueTeams free to start?",
    "Yes. Creating an account costs nothing. The paid plans shown here are samples and cannot be bought yet.",
  ],
  [
    SmartphoneIcon,
    "Is there a mobile app?",
    "Not yet. TrueTeams works in the phone's browser today and a mobile app is planned.",
  ],
  [
    GlobeIcon,
    "Which languages are supported?",
    "The app is available in English, Arabic, German, Spanish and French.",
  ],
  [
    ShieldCheckIcon,
    "Can I control what people see and change?",
    "Each member is an owner, admin or member of the workspace.",
  ],
  [
    MessageSquareIcon,
    "Can my team chat inside TrueTeams?",
    "Yes. There are direct messages, project channels and a chat for the whole team, with file attachments.",
  ],
  [
    Share2Icon,
    "Can I send a task on WhatsApp?",
    "Yes. Share opens WhatsApp with the task's name and link. Only members of the workspace can open it.",
  ],
] as const

export function Faq() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
      <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
        <h2 className="display text-4xl sm:text-6xl">Common questions</h2>
        <p className="muted-d max-w-sm text-lg">
          The quickest way to find out is to try it. Creating an account costs
          nothing.
        </p>
        <Link href="/sign-up" className="btn btn-light">
          Start free
        </Link>
      </div>
      <div className="space-y-3">
        {questions.map(([Icon, question, answer], index) => (
          // One name for all, so opening a question closes the last one.
          <details
            key={question}
            name="faq"
            open={index === 0}
            className="faq rise"
          >
            <summary>
              <span className="faq-icon">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="me-auto">{question}</span>
              <span className="faq-toggle">
                <PlusIcon className="size-4" />
              </span>
            </summary>
            <p className="muted-d px-5 pb-5 text-sm leading-6 sm:ps-20">
              {answer}
            </p>
          </details>
        ))}
      </div>
    </div>
  )
}
