"use client"

import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight, Truck, Tag, Check } from "lucide-react"
import { useCart } from "@/app/context/Cart-Context"
import { formatINR } from "@/lib/constants"
import { countWatchItems, evaluatePromoCode } from "@/lib/pricing"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export function CartDrawer() {
  const router = useRouter()
  const {
    items,
    removeFromCart,
    updateQuantity,
    totalPrice,
    cartCount,
    isCartOpen,
    setCartOpen,
    closeCart,
    promoCode,
    setPromoCode,
  } = useCart()

  const { watchCount } = countWatchItems(items)
  const promoResult = evaluatePromoCode(promoCode, totalPrice, items)
  const discount = promoResult.valid ? promoResult.discount : 0
  const finalTotal = Math.max(0, totalPrice - discount)

  const applyDrawerPromo = (code: string) => {
    const res = evaluatePromoCode(code, totalPrice, items)
    if (!res.valid) {
      toast.error(res.error || "Cannot apply coupon right now")
      return
    }
    setPromoCode(res.code)
    toast.success(`${res.code} applied (-${formatINR(res.discount)})`)
  }

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="px-6 py-5 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-lg font-serif">
            <ShoppingBag className="w-5 h-5 text-primary" />
            Your Cart ({cartCount})
          </SheetTitle>
          <SheetDescription className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            <Truck className="w-3.5 h-3.5" />
            Free Pan-India Shipping included on all orders
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="font-semibold text-base mb-1">Your cart is empty</p>
            <p className="text-sm text-muted-foreground mb-6">
              Add watches, audio gear, or smart gadgets to get started.
            </p>
            <Button
              onClick={() => {
                closeCart()
                router.push("/products")
              }}
              className="rounded-xl px-6"
            >
              Browse Products
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 p-3 rounded-xl border border-border bg-card"
                >
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0">
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                        No Img
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/detail/${item.product_id}`}
                        onClick={closeCart}
                        className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary transition-colors"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-muted-foreground hover:text-destructive p-1 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-border rounded-lg bg-background">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1.5 hover:bg-muted rounded-l-lg transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1.5 hover:bg-muted rounded-r-lg transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-foreground">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border p-5 sm:p-6 bg-card/50 space-y-3.5">
              {/* 1-Tap Watch Coupon Selector */}
              {watchCount >= 1 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Tag className="w-3 h-3 text-primary" /> Watch Coupons
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => applyDrawerPromo("WATCH500")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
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
                      onClick={() => applyDrawerPromo("PAIR1500")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                        promoResult.code === "PAIR1500"
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : watchCount >= 2
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                            : "bg-background text-muted-foreground border-border"
                      }`}
                    >
                      {promoResult.code === "PAIR1500" && <Check className="w-3 h-3" />}
                      PAIR1500 (-₹1,500 on 2+)
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium text-foreground">{formatINR(totalPrice)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>Coupon ({promoResult.code})</span>
                    <span>-{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 border-t border-border/60">
                  <span className="font-bold text-foreground">Total</span>
                  <span className="text-lg font-bold text-[#0F2A56] dark:text-[#60A5FA]">
                    {formatINR(finalTotal)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Inclusive of all taxes. COD (₹99 advance) available at checkout.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-11 rounded-xl"
                  onClick={() => {
                    closeCart()
                    router.push("/cart")
                  }}
                >
                  View Cart
                </Button>
                <Button
                  className="h-11 rounded-xl font-bold"
                  onClick={() => {
                    closeCart()
                    router.push("/checkout")
                  }}
                >
                  Checkout <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
