"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { isTrackableStorefrontPath, trackStorefrontEvent } from "@/lib/analytics"

export function VisitorTracker() {
  const pathname = usePathname()
  const lastTrackedRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 })

  useEffect(() => {
    if (!isTrackableStorefrontPath(pathname)) return

    const search = typeof window !== "undefined" ? window.location.search : ""
    const fullPath = `${pathname || "/"}${search}`

    const now = Date.now()
    if (
      lastTrackedRef.current.path === fullPath &&
      now - lastTrackedRef.current.ts < 8000
    ) {
      return
    }
    lastTrackedRef.current = { path: fullPath, ts: now }

    const t = setTimeout(() => {
      trackStorefrontEvent({
        type: "visit",
        path: fullPath,
        isWatch:
          fullPath.includes("category=watches") ||
          fullPath.startsWith("/products/watches"),
      })
    }, 250)

    return () => clearTimeout(t)
  }, [pathname])

  // Real-time 2-minute active visitor heartbeat while page stays visible
  useEffect(() => {
    if (!isTrackableStorefrontPath(pathname)) return

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        const search = typeof window !== "undefined" ? window.location.search : ""
        trackStorefrontEvent({
          type: "visit",
          path: `${pathname || "/"}${search}`,
        })
      }
    }, 120000)

    return () => clearInterval(interval)
  }, [pathname])

  return null
}
