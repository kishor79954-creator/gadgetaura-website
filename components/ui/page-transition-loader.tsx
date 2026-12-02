"use client"

import { useEffect, useState, Suspense } from "react"
import { usePathname, useSearchParams } from "next/navigation"

function NavigationTracker({
  setGlobalLoading,
}: {
  setGlobalLoading: (val: boolean) => void
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    setGlobalLoading(false)
  }, [pathname, searchParams, setGlobalLoading])

  return null
}

export function PageTransitionLoader() {
  const [isGlobalLoading, setGlobalLoading] = useState(false)

  useEffect(() => {
    let safetyTimer: ReturnType<typeof setTimeout> | null = null

    const handleStart = () => {
      setGlobalLoading(true)
      if (safetyTimer) clearTimeout(safetyTimer)
      safetyTimer = setTimeout(() => setGlobalLoading(false), 2500)
    }

    const handleAnchorClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      const target = e.target as HTMLElement
      const anchor = target.closest("a")

      if (
        anchor &&
        anchor.href &&
        anchor.target !== "_blank" &&
        !anchor.hasAttribute("download") &&
        anchor.origin === window.location.origin &&
        anchor.pathname !== window.location.pathname
      ) {
        handleStart()
      }
    }

    document.addEventListener("click", handleAnchorClick, true)

    return () => {
      if (safetyTimer) clearTimeout(safetyTimer)
      document.removeEventListener("click", handleAnchorClick, true)
    }
  }, [])

  return (
    <>
      <Suspense fallback={null}>
        <NavigationTracker setGlobalLoading={setGlobalLoading} />
      </Suspense>

      {isGlobalLoading && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none overflow-hidden bg-primary/15"
        >
          <div className="h-full w-1/2 bg-gradient-to-r from-primary via-[#D4AF37] to-primary animate-pulse rounded-r-full" />
        </div>
      )}
    </>
  )
}
