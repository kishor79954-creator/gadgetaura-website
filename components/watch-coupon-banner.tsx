"use client"

import Link from "next/link"
import { useState } from "react"
import { Check, Sparkles } from "lucide-react"
import { useCart } from "@/app/context/Cart-Context"
import { toast } from "sonner"

type WatchCouponBannerProps = {
  variant?: "ticker" | "hero" | "editorial" | "compact"
  showShopCta?: boolean
}

export function WatchCouponBanner({
  variant = "ticker",
}: WatchCouponBannerProps) {
  const { promoCode, setPromoCode } = useCart()
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const handleApply = (code: string, message: string) => {
    setPromoCode(code)
    setCopiedCode(code)
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {})
    }
    toast.success(message)
    setTimeout(() => setCopiedCode(null), 2200)
  }

  const watch500Active =
    promoCode?.toUpperCase() === "WATCH500" || copiedCode === "WATCH500"
  const pair1500Active =
    promoCode?.toUpperCase() === "PAIR1500" || copiedCode === "PAIR1500"

  if (variant === "ticker" || variant === "hero" || variant === "editorial" || variant === "compact") {
    const renderSegment = (suffix: string) => (
      <div
        key={suffix}
        className="flex shrink-0 items-center gap-4 sm:gap-6 px-3 sm:px-5 whitespace-nowrap"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-white/95">
          <Sparkles className="w-3 h-3 text-[#D4AF37] shrink-0" />
          <span>
            FLAT <strong className="text-[#F5DC8B] font-bold">₹500 OFF</strong> ON 1 WATCH
          </span>
          <button
            type="button"
            onClick={() =>
              handleApply(
                "WATCH500",
                "WATCH500 applied — ₹500 OFF your watch order at checkout!"
              )
            }
            className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold tracking-wider transition-colors cursor-pointer ${
              watch500Active
                ? "bg-[#064E3B] text-[#F5DC8B] border border-emerald-400/50"
                : "bg-[#D4AF37] text-[#0B0C0E] hover:bg-[#F5DC8B]"
            }`}
          >
            {watch500Active && <Check className="w-2.5 h-2.5" />}
            WATCH500
          </button>
        </span>

        <span className="text-[#D4AF37]/70 text-xs select-none" aria-hidden="true">
          ✦
        </span>

        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-white/95">
          <span>
            GET <strong className="text-[#F5DC8B] font-bold">₹1,500 OFF</strong> ON A PAIR (2+ WATCHES)
          </span>
          <button
            type="button"
            onClick={() =>
              handleApply(
                "PAIR1500",
                "PAIR1500 applied — ₹1,500 OFF when you buy 2+ watches!"
              )
            }
            className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold tracking-wider transition-colors cursor-pointer ${
              pair1500Active
                ? "bg-[#064E3B] text-[#F5DC8B] border border-emerald-400/50"
                : "bg-[#D4AF37] text-[#0B0C0E] hover:bg-[#F5DC8B]"
            }`}
          >
            {pair1500Active && <Check className="w-2.5 h-2.5" />}
            PAIR1500
          </button>
        </span>

        <span className="text-[#D4AF37]/70 text-xs select-none" aria-hidden="true">
          ✦
        </span>

        <Link
          href="/products?category=watches"
          className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37] hover:text-[#F5DC8B] transition-colors"
        >
          Shop Watches →
        </Link>

        <span className="text-[#D4AF37]/70 text-xs select-none" aria-hidden="true">
          ✦
        </span>
      </div>
    )

    return (
      <div
        role="region"
        aria-label="Watch Coupon Offers"
        className="fixed top-[86px] left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-7xl pointer-events-auto"
      >
        <div className="relative h-9 rounded-none border-[1.5px] border-[#D4AF37] ring-1 ring-[#F5DC8B]/30 bg-[#0B0C0E]/95 md:backdrop-blur-md shadow-[0_0_18px_-3px_rgba(212,175,55,0.55),0_8px_24px_-8px_rgba(0,0,0,0.5)] overflow-hidden flex items-center ga-marquee-pause">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.14),transparent_70%)]"
          />
          <div
            className="relative flex w-max items-center ga-marquee-track"
            style={{ ["--ga-marquee-duration" as string]: "26s" }}
          >
            {renderSegment("a")}
            {renderSegment("b")}
          </div>
        </div>
      </div>
    )
  }

  return null
}
