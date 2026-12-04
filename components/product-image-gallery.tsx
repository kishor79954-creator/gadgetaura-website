"use client"

import { useState, useRef } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface GalleryProps {
  images: string[]
}

export default function ProductImageGallery({ images }: GalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  if (!images || images.length === 0) {
    return (
      <div className="w-full aspect-square bg-muted rounded-xl flex items-center justify-center text-muted-foreground border border-border">
        No Image
      </div>
    )
  }

  const scrollTo = (index: number) => {
    setCurrentIndex(index)
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        left: index * scrollContainerRef.current.clientWidth,
        behavior: "smooth",
      })
    }
  }

  const next = () => {
    const nextIdx = currentIndex === images.length - 1 ? 0 : currentIndex + 1
    scrollTo(nextIdx)
  }

  const prev = () => {
    const prevIdx = currentIndex === 0 ? images.length - 1 : currentIndex - 1
    scrollTo(prevIdx)
  }

  return (
    <div className="space-y-4 w-full">
      {/* MAIN LARGE IMAGE CAROUSEL */}
      <div className="relative w-full aspect-square overflow-hidden rounded-2xl border border-border bg-neutral-100 dark:bg-neutral-900 group">
        <div
          ref={scrollContainerRef}
          className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          onScroll={(e) => {
            const scrollLeft = e.currentTarget.scrollLeft
            const width = e.currentTarget.clientWidth
            if (width > 0) {
              const newIndex = Math.round(scrollLeft / width)
              if (newIndex !== currentIndex) setCurrentIndex(newIndex)
            }
          }}
        >
          {images.map((img, idx) => (
            <div key={idx} className="relative w-full h-full flex-shrink-0 snap-center">
              <Image
                src={img}
                alt={`Product View ${idx + 1}`}
                fill
                priority={idx === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        <style
          dangerouslySetInnerHTML={{
            __html: `.scrollbar-hide::-webkit-scrollbar { display: none; }`,
          }}
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/85 text-white p-2 rounded-full transition-colors sm:opacity-0 group-hover:opacity-100 border border-white/10"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/85 text-white p-2 rounded-full transition-colors sm:opacity-0 group-hover:opacity-100 border border-white/10"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </>
        )}
      </div>

      {/* THUMBNAILS */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.map((img, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => scrollTo(idx)}
              className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border transition-all ${
                idx === currentIndex
                  ? "border-primary ring-2 ring-primary/20 opacity-100"
                  : "border-border hover:border-primary/50 opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={img}
                alt={`Thumbnail ${idx + 1}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
