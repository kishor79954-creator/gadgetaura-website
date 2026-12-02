"use client"

import { useEffect, useRef } from "react"

type ViewportVideoProps = {
  src: string
  className?: string
  preload?: "none" | "metadata" | "auto"
  poster?: string
}

export function ViewportVideo({
  src,
  className = "w-full h-full object-cover",
  preload = "metadata",
  poster,
}: ViewportVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches

    const saveData =
      typeof navigator !== "undefined" &&
      Boolean((navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData)

    if (reducedMotion || saveData) {
      el.pause()
      return
    }

    if (typeof IntersectionObserver === "undefined") {
      el.play().catch(() => {})
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!videoRef.current) return
        if (entry.isIntersecting) {
          videoRef.current.play().catch(() => {})
        } else {
          videoRef.current.pause()
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <video
      ref={videoRef}
      src={src}
      loop
      muted
      playsInline
      autoPlay
      preload={preload}
      poster={poster}
      className={className}
    />
  )
}
