"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { useAuth } from "@/app/context/AuthContext"
import { isAdminEmail } from "@/lib/constants"
import {
  isTrackableStorefrontPath,
  setAdminTrackingSuppressed,
  trackStorefrontEvent,
} from "@/lib/analytics"

export function VisitorTracker() {
  const pathname = usePathname()
  const { user } = useAuth()
  const lastTrackedRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 })

  useEffect(() => {
    if (user === undefined) return
    const admin = isAdminEmail(user?.email)
    setAdminTrackingSuppressed(admin)
    if (admin) return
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

    const fire = () => {
      trackStorefrontEvent({
        type: "visit",
        path: fullPath,
        isWatch:
          fullPath.includes("category=watches") ||
          fullPath.startsWith("/products/watches"),
      })
    }

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }

    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(fire, { timeout: 2500 })
    } else {
      const t = setTimeout(fire, 600)
      return () => clearTimeout(t)
    }
  }, [user, pathname])

  // Real-time 2-minute active visitor heartbeat while page stays visible
  useEffect(() => {
    if (user === undefined || isAdminEmail(user?.email)) return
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
  }, [user, pathname])

  return null
}
