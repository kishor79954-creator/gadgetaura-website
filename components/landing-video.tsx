"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { InfiniteSlider } from "@/components/ui/infinite-slider"
import { ViewportVideo } from "@/components/ui/viewport-video"

export function LandingVideo() {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      <div className="absolute inset-0 w-full h-full">
        <ViewportVideo
          src="/landing/vid1.mp4"
          preload="metadata"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Dark Overlay for readability */}
      <div className="absolute inset-0 bg-black/40 pointer-events-none" />

      {/* Bottom edge fade without expensive full-screen alpha video masking */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background via-black/40 to-transparent z-[5]" />

      {/* HERO CONTENT OVERLAY */}
      <div className="absolute inset-0 flex flex-col items-center justify-end text-center z-10 px-4 pb-24">
        <h1 className="text-5xl md:text-8xl font-bold text-white mb-8 drop-shadow-xl tracking-tighter">
          Aura of <span className="text-[#D4AF37]">Excellence</span>
        </h1>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/products?category=watches">
            <button
              className="
                relative px-8 py-4 rounded-full
                bg-white/15 md:backdrop-blur-md
                border border-white/25
                text-sm font-bold uppercase tracking-widest
                text-white
                hover:bg-white/25 hover:border-white/40 hover:scale-105
                transition-all duration-200
                shadow-lg shadow-black/30 cursor-pointer
              "
            >
              Shop Watches
            </button>
          </Link>
          <Link href="/products">
            <Button
              variant="default"
              className="px-8 py-7 rounded-full text-sm font-bold uppercase tracking-widest hover:scale-105 transition-transform cursor-pointer"
            >
              View Collection
            </Button>
          </Link>
        </div>
      </div>

      {/* BRAND STRIP */}
      <div className="absolute bottom-0 left-0 w-full z-20 bg-gradient-to-t from-black/90 to-transparent pb-8 pt-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* TRUSTED TEXT */}
            <div className="hidden md:block md:w-48 border-r border-white/20 pr-6 text-right">
              <p className="text-[10px] uppercase tracking-widest font-bold text-[#D4AF37]">
                The GadgetAura Promise
              </p>
            </div>

            {/* SCROLLING GUARANTEES */}
            <div className="w-full overflow-hidden">
              <InfiniteSlider duration={40} gap={80}>
                {[
                  "1-Year Warranty",
                  "Free Pan-India Shipping",
                  "Cash on Delivery",
                  "7-Day Easy Returns",
                  "Razorpay Secured",
                  "Curated Timepieces",
                  "Studio Audio",
                  "Smart Gadgets",
                  "Express Dispatch",
                ].map((item) => (
                  <div
                    key={item}
                    className="text-lg md:text-xl font-serif font-bold text-white/55 uppercase tracking-[0.25em] whitespace-nowrap"
                  >
                    {item}
                  </div>
                ))}
              </InfiniteSlider>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
