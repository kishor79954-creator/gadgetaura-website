"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Check, Copy } from "lucide-react"
import { useCart } from "@/app/context/Cart-Context"
import { toast } from "sonner"

type WatchCouponBannerProps = {
  variant?: "hero" | "editorial" | "compact"
  showShopCta?: boolean
}

const OFFERS = [
  {
    code: "WATCH500",
    badge: "−₹500",
    shortLabel: "₹500 off 1",
    toastMsg: "WATCH500 applied — ₹500 off your watch order at checkout.",
  },
  {
    code: "PAIR1500",
    badge: "−₹1,500",
    shortLabel: "₹1,500 off 2+",
    toastMsg: "PAIR1500 applied — ₹1,500 off any 2 or more watches at checkout.",
  },
] as const

export function WatchCouponBanner({
  variant = "compact",
  showShopCta = true,
}: WatchCouponBannerProps) {
  const { promoCode, setPromoCode } = useCart()
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const handleApply = (code: string, toastMsg: string) => {
    setPromoCode(code)
    setCopiedCode(code)
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {})
    }
    toast.success(toastMsg)
    setTimeout(() => setCopiedCode(null), 2200)
  }

  if (variant === "hero" || variant === "editorial") {
    return (
      <section
        aria-label="Collector Privilege Offers"
        className="w-full bg-[#F7F4EC] dark:bg-[#0D0E10] border-b border-[#E3DCC9] dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="flex items-center justify-between lg:justify-start gap-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
              <span className="font-semibold uppercase tracking-[0.22em] text-[10px] text-[#8B6D22] dark:text-[#D4AF37]">
                Timepiece Privilege
              </span>
              <span className="hidden sm:inline text-[#C9BFA5] dark:text-white/20">·</span>
              <span className="text-neutral-700 dark:text-white/85">
                Tap to apply at checkout
              </span>
            </div>

            {showShopCta && (
              <Link
                href="/products?category=watches"
                className="lg:hidden inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0F2A56] dark:text-[#D4AF37] whitespace-nowrap"
              >
                Shop Watches
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {OFFERS.map((offer) => {
              const isActive =
                promoCode?.toUpperCase() === offer.code || copiedCode === offer.code
              return (
                <button
                  key={offer.code}
                  type="button"
                  onClick={() => handleApply(offer.code, offer.toastMsg)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B] font-semibold"
                      : "bg-white dark:bg-white/[0.04] text-neutral-900 dark:text-white border-[#DDD5C1] dark:border-white/15 hover:border-[#8B6D22] dark:hover:border-[#D4AF37]"
                  }`}
                >
                  <span className="font-mono font-bold tracking-wider">{offer.code}</span>
                  <span
                    className={
                      isActive
                        ? "text-emerald-100/90"
                        : "text-[#0F2A56] dark:text-[#F5DC8B] font-medium"
                    }
                  >
                    {offer.badge}
                  </span>
                  {isActive ? (
                    <Check className="w-3 h-3 shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-neutral-400 dark:text-white/45 shrink-0" />
                  )}
                </button>
              )
            })}

            {showShopCta && (
              <Link
                href="/products?category=watches"
                className="hidden lg:inline-flex items-center gap-1 ml-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0F2A56] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
              >
                Explore Watches
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#8B6D22] dark:text-[#D4AF37]">
          Offers
        </span>
        <span className="text-border">·</span>
        {OFFERS.map((offer) => {
          const isActive =
            promoCode?.toUpperCase() === offer.code || copiedCode === offer.code
          return (
            <button
              key={offer.code}
              type="button"
              onClick={() => handleApply(offer.code, offer.toastMsg)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] transition-all cursor-pointer ${
                isActive
                  ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B] font-semibold"
                  : "bg-transparent hover:border-[#8B6D22] dark:hover:border-[#D4AF37] border-border text-foreground"
              }`}
            >
              {isActive && <Check className="w-3 h-3 shrink-0" />}
              <span className="font-mono font-bold tracking-wide">{offer.code}</span>
              <span
                className={
                  isActive ? "text-emerald-100/90" : "text-muted-foreground"
                }
              >
                ({offer.shortLabel})
              </span>
            </button>
          )
        })}
      </div>

      {showShopCta && (
        <Link
          href="/products?category=watches"
          className="text-[11px] font-semibold text-[#0F2A56] dark:text-[#D4AF37] hover:underline"
        >
          View All →
        </Link>
      )}
    </div>
  )
}
