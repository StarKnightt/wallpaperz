"use client"

import { useEffect, useState } from "react"

// Hostname allowlist: the repo is public and gets cloned/redeployed by others.
// Gating ad/analytics scripts on our hostnames means a clone's deployment never
// fires ad requests or analytics hits attributed to our AdSense/GA/Clarity IDs.
// localhost is included so local dev behaves like production.
const ALLOWED_HOSTNAMES = [
  "wallpaperz.in",
  "www.wallpaperz.in",
  "localhost",
  "127.0.0.1",
]

/** Shared gate for ads and analytics: true once we know we're on one of our hostnames. */
export function useAdGate() {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => setAllowed(ALLOWED_HOSTNAMES.includes(window.location.hostname)), [])
  return allowed
}
