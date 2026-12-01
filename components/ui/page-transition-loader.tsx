"use client"

import { useEffect, useState, Suspense } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"

function InfinitySpinner() {
  return (
    <div className="flex items-center justify-center mb-6 relative">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="64"
        height="64"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-primary drop-shadow-[0_0_10px_rgba(var(--primary),0.8)]"
      >
        <path
          d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z"
          style={{
            strokeDasharray: "65",
            strokeDashoffset: "65",
            animation: "dash-anim 2s ease-in-out infinite",
          }}
        />
      </svg>
      <style suppressHydrationWarning>{`
        @keyframes dash-anim {
          0% { stroke-dashoffset: 65; }
          50% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -65; }
        }
      `}</style>
    </div>
  )
}

function NavigationTracker({
  setGlobalLoading,
}: {
  setGlobalLoading: (val: boolean) => void
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    const timeout = setTimeout(() => {
      setGlobalLoading(false)
    }, 100)

    return () => clearTimeout(timeout)
  }, [pathname, searchParams, setGlobalLoading])

  return null
}

export function PageTransitionLoader() {
  const [isGlobalLoading, setGlobalLoading] = useState(false)

  useEffect(() => {
    let safetyTimer: ReturnType<typeof setTimeout> | null = null

    const handleStart = () => {
      setTimeout(() => setGlobalLoading(true), 0)
      if (safetyTimer) clearTimeout(safetyTimer)
      // Failsafe so overlay can never stay stuck if navigation aborts or hits same URL
      safetyTimer = setTimeout(() => setGlobalLoading(false), 3000)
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

      <AnimatePresence>
        {isGlobalLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none"
          >
            <div className="flex flex-col items-center justify-center">
              <InfinitySpinner />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
