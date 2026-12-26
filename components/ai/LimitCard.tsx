"use client"

import { X } from "lucide-react"
import type { LimitCode } from "@/lib/ai-limits"

/** Shown when a daily generation limit is reached. */
export default function LimitCard({ code, message, resetTime, onDismiss }: {
  code: LimitCode
  message: string
  resetTime: string | null
  onDismiss: () => void
}) {
  // The limit is a rolling 24 hours, so the next slot is often tomorrow.
  const reset = code === "FREE_LIMIT" && resetTime ? new Date(resetTime) : null
  const refill = reset &&
    `${reset.toDateString() === new Date().toDateString() ? "" : "tomorrow "}at ${reset.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`

  return (
    <div role="alert" className="relative rounded-xl border border-border bg-card p-5">
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
      >
        <X className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <h3 className="pr-8 text-[15px] font-semibold text-foreground">Daily limit reached</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {message}
        {refill && <> You can make another {refill}.</>}
      </p>
    </div>
  )
}
