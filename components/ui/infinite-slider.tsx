"use client"

import type React from "react"
import { cn } from "@/lib/utils"

type InfiniteSliderProps = {
  children: React.ReactNode
  gap?: number
  duration?: number
  direction?: "horizontal" | "vertical"
  reverse?: boolean
  className?: string
}

export function InfiniteSlider({
  children,
  gap = 16,
  duration = 25,
  reverse = false,
  className,
}: InfiniteSliderProps) {
  return (
    <div className={cn("overflow-hidden w-full", className)}>
      <div
        className="flex w-max items-center ga-marquee-track"
        style={
          {
            gap: `${gap}px`,
            "--ga-marquee-duration": `${duration}s`,
            "--ga-marquee-direction": reverse ? "reverse" : "normal",
          } as React.CSSProperties
        }
      >
        {children}
        {children}
      </div>
    </div>
  )
}
