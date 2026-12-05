"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

const STORAGE_KEY = "gadgetaura_visitor_id"
const SESSION_KEY = "gadgetaura_visit_logged"

export function VisitorTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === "undefined") return
    if (pathname?.startsWith("/admin")) return

    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") return
      sessionStorage.setItem(SESSION_KEY, "1")
    } catch {}

    const sendVisit = () => {
      try {
        let visitorId = localStorage.getItem(STORAGE_KEY)
        if (!visitorId) {
          visitorId = crypto.randomUUID()
          localStorage.setItem(STORAGE_KEY, visitorId)
        }
        fetch("/api/visitors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, path: pathname || "/" }),
          keepalive: true,
        }).catch(() => {})
      } catch {}
    }

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }

    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(sendVisit, { timeout: 3000 })
    } else {
      const t = setTimeout(sendVisit, 1800)
      return () => clearTimeout(t)
    }
  }, [pathname])

  return null
}
