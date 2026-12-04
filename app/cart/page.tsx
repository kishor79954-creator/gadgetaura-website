"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  Trash2,
  ShoppingBag,
  ArrowRight,
  Minus,
  Plus,
  Tag,
  ShieldCheck,
  Truck,
  X,
  Check,
} from "lucide-react"
import { useCart } from "@/app/context/Cart-Context"
import { useAuth } from "@/app/context/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatINR } from "@/lib/constants"
import { countWatchItems, evaluatePromoCode } from "@/lib/pricing"
import { toast } from "sonner"

export default function CartPage() {
  const {
    items,
    removeFromCart,
    updateQuantity,
    totalPrice,
    promoCode,
    setPromoCode,
  } = useCart()
  const { user } = useAuth()
  const router = useRouter()
  const [promoInput, setPromoInput] = useState(promoCode)

  const { watchCount } = countWatchItems(items)
  const promoResult = evaluatePromoCode(promoCode, totalPrice, items)
  const discount = promoResult.valid ? promoResult.discount : 0
  const finalTotal = Math.max(0, totalPrice - discount)

  const applyCodeDirectly = (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase()
    if (!clean) {
      setPromoCode("")
      setPromoInput("")
      return
    }
    const check = evaluatePromoCode(clean, totalPrice, items)
    if (!check.valid) {
      toast.error(check.error || "Invalid promo code")
      return
    }
    setPromoCode(check.code)
    setPromoInput(check.code)
    toast.success(`Coupon ${check.code} applied (-${formatINR(check.discount)})`)
  }

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault()
    applyCodeDirectly(promoInput)
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] text-foreground flex flex-col items-center justify-center p-6 text-center transition-colors duration-300">
        <div className="bg-muted p-6 rounded-full mb-6">
          <ShoppingBag className="w-12 h-12 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8 max-w-sm">
          Looks like you haven&apos;t added anything to your cart yet.
        </p>
        <Button
          asChild
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-12 px-8 rounded-xl"
        >
          <Link href="/products">Start Shopping</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-foreground pt-6 pb-20 px-4 md:px-6 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6 font-serif">
          Shopping Cart ({items.reduce((sum, i) => sum + i.quantity, 0)})
        </h1>

        {/* FREE SHIPPING BANNER */}
        <div className="bg-card border border-border p-5 rounded-2xl mb-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">
                Free Pan-India Shipping Unlocked!
              </p>
              <p className="text-xs text-muted-foreground">
                Dispatches within 1–2 business days • 7-Day Easy Returns
              </p>
            </div>
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full w-fit">
            Free Delivery
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* LEFT: CART ITEMS */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 md:gap-6 bg-card border border-border p-4 rounded-2xl group transition-all hover:border-primary/20 shadow-sm"
              >
                <Link
                  href={`/products/detail/${item.product_id}`}
                  className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-muted rounded-xl overflow-hidden"
                >
                  {item.image_url ? (
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                      No Img
                    </div>
                  )}
                </Link>

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/detail/${item.product_id}`}
                        className="font-bold text-base sm:text-lg leading-tight mb-1 text-card-foreground hover:text-primary transition-colors block truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="text-muted-foreground text-sm font-medium">
                        {formatINR(item.price)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-2 cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 mt-3">
                    {/* Quantity Stepper */}
                    <div className="inline-flex items-center bg-secondary/40 border border-border rounded-xl">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-2 hover:bg-muted rounded-l-xl transition-colors cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-4 text-sm font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-2 hover:bg-muted rounded-r-xl transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-base sm:text-lg font-bold text-foreground">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: ORDER SUMMARY */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border p-6 md:p-8 rounded-3xl sticky top-28 shadow-lg space-y-6">
              <h2 className="text-xl font-bold text-card-foreground">
                Order Summary
              </h2>

              {/* Promo Code Box */}
              <form onSubmit={handleApplyPromo} className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-primary" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <Input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Try WATCH500 or PAIR1500"
                    className="h-10 bg-background uppercase"
                  />
                  {promoCode ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 shrink-0"
                      onClick={() => {
                        setPromoCode("")
                        setPromoInput("")
                      }}
                      title="Remove promo code"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button type="submit" variant="secondary" className="h-10 px-4">
                      Apply
                    </Button>
                  )}
                </div>

                {watchCount >= 1 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => applyCodeDirectly("WATCH500")}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                        promoResult.code === "WATCH500"
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-background text-foreground border-border hover:border-primary"
                      }`}
                    >
                      {promoResult.code === "WATCH500" && <Check className="w-3 h-3" />}
                      WATCH500 (-₹500)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyCodeDirectly("PAIR1500")}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                        promoResult.code === "PAIR1500"
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : watchCount >= 2
                            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40"
                            : "bg-background text-muted-foreground border-border"
                      }`}
                    >
                      {promoResult.code === "PAIR1500" && <Check className="w-3 h-3" />}
                      PAIR1500 (-₹1,500 on 2+)
                    </button>
                  </div>
                )}

                {promoResult.valid && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-600/30 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{promoResult.code} applied: {promoResult.description}</span>
                  </div>
                )}
                {watchCount >= 2 && promoResult.code === "WATCH500" && (
                  <button
                    type="button"
                    onClick={() => applyCodeDirectly("PAIR1500")}
                    className="w-full text-left rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer hover:bg-amber-500/15"
                  >
                    You have {watchCount} watches — Tap here to upgrade from ₹500 OFF to ₹1,500 OFF (PAIR1500)!
                  </button>
                )}
              </form>

              <div className="space-y-3 text-sm text-muted-foreground border-t border-border pt-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-foreground font-medium">
                    {formatINR(totalPrice)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Promo ({promoResult.code})</span>
                    <span>-{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider text-xs">
                    Free
                  </span>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <div className="flex justify-between items-end">
                  <span className="text-lg font-bold text-foreground">Total</span>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">
                      {formatINR(finalTotal)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Inclusive of all taxes
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={() => router.push("/checkout")}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-14 text-base rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.01]"
                >
                  Proceed to Checkout <ArrowRight className="ml-2 w-5 h-5" />
                </Button>

                {!user && (
                  <p className="text-xs text-center text-muted-foreground">
                    Guest checkout enabled •{" "}
                    <Link
                      href="/auth?redirect=/checkout"
                      className="text-primary font-semibold hover:underline"
                    >
                      Sign in
                    </Link>{" "}
                    to track orders &amp; use saved addresses
                  </p>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/80">
                <ShieldCheck className="w-4 h-4" /> 100% Secure Razorpay Checkout
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
