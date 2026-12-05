"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Check, Copy, Sparkles } from "lucide-react"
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
    shortLabel: "−₹500 on 1",
    toastMsg: "WATCH500 applied — ₹500 off your watch order at checkout.",
  },
  {
    code: "PAIR1500",
    badge: "−₹1,500",
    shortLabel: "−₹1,500 on 2+",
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
      <section aria-label="Collector Privilege Offers" className="w-full px-4 sm:px-6 pt-1 pb-3">
        <div className="max-w-7xl mx-auto">
          <div className="relative overflow-hidden rounded-2xl bg-[#0B0C0E] text-white border border-[#D4AF37]/25 px-4 sm:px-7 py-3.5 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.35)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_50%,rgba(212,175,55,0.10),transparent_48%)]"
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-4">
              {/* Top Row: Eyebrow + Compact Link on Mobile, Inline Copy on Desktop */}
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                    <Sparkles className="w-3 h-3" />
                    Collector Privilege
                  </span>
                  {showShopCta && (
                    <Link
                      href="/products?category=watches"
                      className="lg:hidden inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37] hover:text-[#F5DC8B] transition-colors whitespace-nowrap"
                    >
                      Explore
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
                <p className="text-xs sm:text-[13px] text-white/85 tracking-tight">
                  ₹500 off any watch or ₹1,500 off a pair — tap to apply.
                </p>
              </div>

              {/* Symmetry Side-by-Side Token Grid */}
              <div className="grid grid-cols-2 lg:flex lg:items-center gap-2 shrink-0">
                {OFFERS.map((offer) => {
                  const isActive =
                    promoCode?.toUpperCase() === offer.code || copiedCode === offer.code
                  return (
                    <button
                      key={offer.code}
                      type="button"
                      onClick={() => handleApply(offer.code, offer.toastMsg)}
                      className={`inline-flex items-center justify-between sm:justify-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] sm:text-xs transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#D4AF37] text-[#0B0C0E] border-[#D4AF37] font-semibold shadow-sm"
                          : "bg-white/[0.04] text-white/90 border-white/15 hover:border-[#D4AF37]/60 hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="font-mono font-bold tracking-wider truncate">
                        {offer.code}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span
                          className={`text-[10px] sm:text-[11px] ${
                            isActive ? "text-[#0B0C0E]/80" : "text-[#F5DC8B]"
                          }`}
                        >
                          {offer.badge}
                        </span>
                        {isActive ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-white/50" />
                        )}
                      </span>
                    </button>
                  )
                })}

                {showShopCta && (
                  <Link
                    href="/products?category=watches"
                    className="hidden lg:inline-flex items-center gap-1 ml-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37] hover:text-[#F5DC8B] transition-colors whitespace-nowrap"
                  >
                    Explore Watches
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="mb-5 border-y border-border/60 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="flex items-center justify-between sm:justify-start gap-2 text-[11px] sm:text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0" />
          <span className="font-medium text-foreground">Launch Privilege</span>
          <span className="hidden xs:inline">· Tap code to apply</span>
        </span>
        {showShopCta && (
          <Link
            href="/products?category=watches"
            className="sm:hidden text-[11px] font-semibold text-[#0F2A56] dark:text-[#D4AF37] hover:underline"
          >
            View All →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
        {OFFERS.map((offer) => {
          const isActive =
            promoCode?.toUpperCase() === offer.code || copiedCode === offer.code
          return (
            <button
              key={offer.code}
              type="button"
              onClick={() => handleApply(offer.code, offer.toastMsg)}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B] font-semibold"
                  : "bg-stone-50 dark:bg-zinc-900/60 hover:border-[#D4AF37]/70 border-border/80 text-foreground"
              }`}
            >
              {isActive ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <Copy className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
              )}
              <span className="font-mono font-bold tracking-wide">{offer.code}</span>
              <span
                className={
                  isActive ? "text-emerald-100/90" : "text-muted-foreground"
                }
              >
                {offer.shortLabel}
              </span>
            </button>
          )
        })}

        {showShopCta && (
          <Link
            href="/products?category=watches"
            className="hidden sm:inline-block text-[11px] font-semibold text-[#0F2A56] dark:text-[#D4AF37] hover:underline ml-1"
          >
            View All →
          </Link>
        )}
      </div>
    </div>
  )
}
