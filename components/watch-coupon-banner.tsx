"use client"

import Link from "next/link"
import { Sparkles, Check, Copy, Tag, ArrowRight } from "lucide-react"
import { useCart } from "@/app/context/Cart-Context"
import { toast } from "sonner"

type WatchCouponBannerProps = {
  variant?: "hero" | "compact"
  showShopCta?: boolean
}

const OFFERS = [
  {
    code: "WATCH500",
    headline: "₹500 OFF",
    sub: "On any 1 watch (Quartz & Automatic)",
  },
  {
    code: "PAIR1500",
    headline: "₹1,500 OFF",
    sub: "On any 2+ watches (Quartz & Automatic)",
  },
] as const

export function WatchCouponBanner({
  variant = "compact",
  showShopCta = true,
}: WatchCouponBannerProps) {
  const { promoCode, setPromoCode } = useCart()

  const handleSelectCoupon = (code: string) => {
    setPromoCode(code)
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {})
    }
    toast.success(`${code} activated for your cart & checkout!`)
  }

  if (variant === "hero") {
    return (
      <section className="px-4 md:px-6 py-4 relative z-10">
        <div className="max-w-7xl mx-auto rounded-3xl overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#053D2E] to-[#042B20] border border-[#D4AF37]/40 text-white shadow-xl p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5DC8B]">
                <Sparkles className="w-3.5 h-3.5" />
                Special Watch Offers • Quartz &amp; Automatic
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-white">
                Save Up to <span className="text-[#F5DC8B]">₹1,500 OFF</span> at Checkout
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/85 max-w-xl">
                Tap a coupon below to activate it immediately—your discount confirms automatically in Cart and Checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:min-w-[440px]">
              {OFFERS.map((offer) => {
                const active = promoCode?.toUpperCase() === offer.code
                return (
                  <button
                    key={offer.code}
                    type="button"
                    onClick={() => handleSelectCoupon(offer.code)}
                    className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                      active
                        ? "bg-white text-neutral-950 border-[#F5DC8B] shadow-md"
                        : "bg-black/25 hover:bg-black/35 text-white border-[#D4AF37]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`text-sm font-extrabold tracking-tight ${
                          active ? "text-[#064E3B]" : "text-[#F5DC8B]"
                        }`}
                      >
                        {offer.headline}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          active
                            ? "bg-emerald-600 text-white"
                            : "bg-white/15 text-white"
                        }`}
                      >
                        {active ? (
                          <>
                            <Check className="w-3 h-3" /> Active
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5" /> {offer.code}
                          </>
                        )}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        active ? "text-neutral-700" : "text-emerald-100/80"
                      }`}
                    >
                      {offer.sub}
                    </p>
                  </button>
                )
              })}
            </div>

            {showShopCta && (
              <Link
                href="/products?category=watches"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F5DC8B] hover:bg-[#e8ca6b] text-[#053326] text-xs font-extrabold uppercase tracking-wider shrink-0 transition-colors"
              >
                Shop Watches <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="mb-4 sm:mb-6 rounded-2xl bg-emerald-950 text-white border border-[#D4AF37]/35 px-3.5 py-2.5 sm:px-5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
      <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
        <Tag className="w-4 h-4 text-[#F5DC8B] shrink-0" />
        <span>
          <strong className="text-[#F5DC8B]">Watch Offers:</strong> ₹500 OFF on 1 watch • ₹1,500 OFF on any 2+ watches
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {OFFERS.map((offer) => {
          const active = promoCode?.toUpperCase() === offer.code
          return (
            <button
              key={offer.code}
              type="button"
              onClick={() => handleSelectCoupon(offer.code)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                active
                  ? "bg-[#F5DC8B] text-[#053326] border-[#F5DC8B]"
                  : "bg-white/10 hover:bg-white/20 text-white border-white/20"
              }`}
            >
              {active ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 text-[#F5DC8B]" />}
              <span>
                {offer.code} ({offer.headline})
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
