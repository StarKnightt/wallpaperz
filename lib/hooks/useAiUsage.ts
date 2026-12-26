"use client"

import { useEffect, useState } from "react"
import type { AiUsage } from "@/lib/ai-limits"

/** The signed-in user's daily generation count. */
export function useAiUsage() {
  const [usage, setUsage] = useState<AiUsage | null>(null)

  useEffect(() => {
    let active = true
    fetch("/api/me/ai-usage", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<AiUsage>) : null))
      // A generation may have finished first; its count is newer.
      .then((next) => { if (active && next) setUsage((current) => current ?? next) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  return { usage, setUsage }
}
