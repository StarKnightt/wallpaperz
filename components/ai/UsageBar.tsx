"use client"

import type { AiUsage } from "@/lib/ai-limits"

export default function UsageBar({ usage }: { usage: AiUsage | null }) {
  if (!usage) {
    return <div className="h-5 w-32 animate-pulse rounded bg-muted" aria-hidden />
  }
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-medium tabular-nums text-foreground">{usage.remaining}/{usage.limit}</span> left today
    </p>
  )
}
