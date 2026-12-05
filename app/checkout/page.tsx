"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Script from "next/script"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  Truck,
  MapPin,
  Tag,
  ShoppingBag,
  X,
  Check,
  CheckCircle2,
} from "lucide-react"

import { useCart } from "@/app/context/Cart-Context"
import { useAuth } from "@/app/context/AuthContext"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { COD_ADVANCE, formatINR } from "@/lib/constants"
import { calculatePaymentAmounts, countWatchItems, evaluatePromoCode } from "@/lib/pricing"
import { trackStorefrontEvent } from "@/lib/analytics"
import { toast } from "sonner"

type SavedAddress = {
  first_name: string
  last_name: string
  email: string
  phone: string
  hno: string
  area: string
  landmark?: string | null
  city: string
  state: string
  pincode: string
  formatted?: string
}

export default function CheckoutPage() {
  const { items, totalPrice, clearCart, promoCode, setPromoCode } = useCart()
  const { user } = useAuth()
  const router = useRouter()

  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "COD">("UPI")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orderCompleted, setOrderCompleted] = useState(false)
  const [promoInput, setPromoInput] = useState(promoCode)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])

  // Contact State
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")

  // Address State
  const [hno, setHno] = useState("")
  const [area, setArea] = useState("")
  const [landmark, setLandmark] = useState("")
  const [city, setCity] = useState("")
  const [stateName, setStateName] = useState("")
  const [pincode, setPincode] = useState("")

  // Track real checkout initiation once per mount when cart has items
  useEffect(() => {
    if (items.length === 0) return
    trackStorefrontEvent({
      type: "checkout",
      path: "/checkout",
      amount: totalPrice,
      isWatch: countWatchItems(items).watchCount > 0,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pre-fill signed-in user info & saved addresses from prior orders
  useEffect(() => {
    if (!user) return

    if (user.email && !email) setEmail(user.email)
    const metaName: string = user.user_metadata?.full_name || user.user_metadata?.name || ""
    if (metaName && !firstName) {
      const parts = metaName.trim().split(/\s+/)
      setFirstName(parts[0] || "")
      if (parts.length > 1 && !lastName) {
        setLastName(parts.slice(1).join(" "))
      }
    }

    const loadSavedAddresses = async () => {
      const { data } = await supabase
        .from("orders")
        .select("Address, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(6)

      if (!data) return
      const seen = new Set<string>()
      const unique: SavedAddress[] = []
      for (const row of data) {
        const addr = row.Address as SavedAddress | null
        if (!addr || !addr.hno || !addr.pincode) continue
        const key = `${addr.hno}|${addr.pincode}|${addr.phone}`.toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          unique.push(addr)
        }
      }
      setSavedAddresses(unique)
    }

    loadSavedAddresses()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  useEffect(() => {
    setPromoInput(promoCode)
  }, [promoCode])

  const applySavedAddress = (addr: SavedAddress) => {
    setFirstName(addr.first_name || "")
    setLastName(addr.last_name || "")
    setEmail(addr.email || user?.email || "")
    setPhone(addr.phone || "")
    setHno(addr.hno || "")
    setArea(addr.area || "")
    setLandmark(addr.landmark || "")
    setCity(addr.city || "")
    setStateName(addr.state || "")
    setPincode(addr.pincode || "")
    toast.success("Saved address applied")
  }

  const { watchCount } = countWatchItems(items)
  const promoResult = evaluatePromoCode(promoCode, totalPrice, items)
  const discount = promoResult.valid ? promoResult.discount : 0
  const finalTotal = Math.max(0, totalPrice - discount)
  const { payNow, payOnDelivery } = calculatePaymentAmounts(finalTotal, paymentMethod)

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

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault()

    if (items.length === 0) {
      toast.error("Your cart is empty")
      return
    }

    const phoneDigits = phone.replace(/\D/g, "")
    if (!/^\d{10}$/.test(phoneDigits)) {
      toast.error("Please enter a valid 10-digit mobile number")
      return
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      toast.error("Pincode must be exactly 6 digits")
      return
    }

    if (typeof window === "undefined" || !(window as any).Razorpay) {
      toast.error("Payment gateway is still loading. Please try again in a second.")
      return
    }

    setIsSubmitting(true)

    try {
      // 1. Create order + compute authoritative prices & stock on server
      const createRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.product_id || item.id,
            variantName: item.selectedVariant || null,
            quantity: item.quantity,
          })),
          address: {
            firstName,
            lastName,
            email,
            phone: phoneDigits,
            hno,
            area,
            landmark: landmark || null,
            city,
            state: stateName,
            pincode: pincode.trim(),
          },
          paymentMethod,
          promoCode: promoResult.valid ? promoResult.code : "",
        }),
      })

      const createData = await createRes.json()
      if (!createRes.ok) {
        throw new Error(createData.error || "Failed to initialize checkout")
      }

      // 2. Open Razorpay Checkout Modal (keep isSubmitting true until handler/fail/dismiss)
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: createData.amount,
        currency: "INR",
        name: "GadgetAura",
        description:
          paymentMethod === "COD"
            ? `Advance Payment (₹${createData.payNow}) for COD`
            : "Order Payment",
        order_id: createData.razorpayOrderId,
        modal: {
          ondismiss: function () {
            setIsSubmitting(false)
            toast.info("Payment cancelled. You can retry whenever ready.")
          },
        },
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                supabase_order_id: createData.orderId,
                payment_method: paymentMethod,
                order_token: createData.orderToken,
              }),
            })

            const verifyData = await verifyRes.json()

            if (verifyRes.ok && verifyData.success) {
              setOrderCompleted(true)
              try {
                window.sessionStorage.setItem(
                  `gadgetaura-last-order-${createData.orderId}`,
                  JSON.stringify({
                    orderId: createData.orderId,
                    status: verifyData.status,
                    paymentMethod,
                    payNow: createData.payNow,
                    payOnDelivery: createData.payOnDelivery,
                    totalAmount: createData.totalAmount,
                    subtotal: createData.subtotal,
                    discount: createData.discount,
                    customerEmail: email,
                    items: createData.items,
                  })
                )
              } catch {
                // Ignore sessionStorage restrictions
              }

              clearCart()
              toast.success("Order placed and confirmed!")
              router.push(`/checkout/success?orderId=${encodeURIComponent(createData.orderId)}`)
            } else {
              toast.error(
                verifyData.error ||
                  "Payment verification failed. If money was deducted, contact support."
              )
              setIsSubmitting(false)
            }
          } catch (err) {
            console.error(err)
            toast.error("An error occurred while verifying your payment.")
            setIsSubmitting(false)
          }
        },
        prefill: {
          name: `${firstName} ${lastName}`.trim(),
          email,
          contact: phoneDigits,
        },
        theme: {
          color: "#000000",
        },
      }

      const rzp1 = new (window as any).Razorpay(options)
      rzp1.on("payment.failed", function (response: any) {
        console.error("Payment Failed", response.error)
        toast.error(`Payment failed: ${response.error?.description || "Please try again"}`)
        setIsSubmitting(false)
      })
      rzp1.open()
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Failed to place order")
      setIsSubmitting(false)
    }
  }

  if (items.length === 0 && !orderCompleted) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-background text-foreground">
        <div className="p-6 rounded-full bg-muted mb-6">
          <ShoppingBag className="w-12 h-12 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8 max-w-sm">
          Add products to your cart before proceeding to checkout.
        </p>
        <Button asChild className="rounded-xl px-8 h-12 font-bold">
          <Link href="/products">Browse Catalog</Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="pt-6 pb-24 px-4 md:px-6 min-h-screen text-foreground transition-colors duration-300">
        <div className="max-w-7xl mx-auto">
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-6 transition-colors text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to cart
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground font-serif">
                Secure Checkout
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Complete your delivery details and choose your payment method.
              </p>
            </div>

            {!user && (
              <Link
                href="/auth?redirect=/checkout"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Already have an account? Sign in →
              </Link>
            )}
          </div>

          <form
            onSubmit={handlePlaceOrder}
            className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16"
          >
            {/* LEFT COLUMN: FORMS */}
            <div className="space-y-8">
              {/* Saved Addresses */}
              {savedAddresses.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" /> Saved Delivery Addresses
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => applySavedAddress(addr)}
                        className="text-left p-4 rounded-xl border border-border bg-card hover:border-primary transition-all cursor-pointer"
                      >
                        <p className="font-bold text-sm">
                          {addr.first_name} {addr.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {addr.formatted || `${addr.hno}, ${addr.area}, ${addr.city} - ${addr.pincode}`}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h2 className="font-bold mb-4 text-primary text-xl">
                  Contact Details
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    placeholder="First name"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="bg-card border-input h-12"
                  />
                  <Input
                    placeholder="Last name"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="bg-card border-input h-12"
                  />
                  <Input
                    type="email"
                    placeholder="Email address (for order confirmation)"
                    required
                    className="col-span-2 bg-card border-input h-12"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="tel"
                    placeholder="10-digit mobile number"
                    required
                    maxLength={10}
                    className="col-span-2 bg-card border-input h-12"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  />
                </div>
              </section>

              <section>
                <h2 className="font-bold mb-4 text-primary text-xl">
                  Delivery Address
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    placeholder="House / Flat / Building No."
                    required
                    className="col-span-2 bg-card border-input h-12"
                    value={hno}
                    onChange={(e) => setHno(e.target.value)}
                  />
                  <Input
                    placeholder="Area / Street / Locality"
                    required
                    className="col-span-2 bg-card border-input h-12"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                  <Input
                    placeholder="Landmark (Optional)"
                    className="col-span-2 bg-card border-input h-12"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                  />
                  <Input
                    placeholder="City"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="bg-card border-input h-12"
                  />
                  <Input
                    placeholder="State"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="bg-card border-input h-12"
                  />
                  <Input
                    placeholder="6-digit Pincode"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="col-span-2 sm:col-span-1 bg-card border-input h-12"
                  />
                </div>
              </section>

              <section>
                <h2 className="font-bold mb-4 text-primary text-xl">
                  Payment Method
                </h2>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`w-full p-5 rounded-xl border flex items-center gap-4 mb-4 transition-all cursor-pointer ${
                    paymentMethod === "UPI"
                      ? "border-primary bg-primary/10"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <CreditCard
                    className={`h-6 w-6 ${
                      paymentMethod === "UPI" ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div className="text-left">
                    <p className="font-bold text-foreground">
                      UPI / Cards / Netbanking (Online)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Pay full amount securely via Razorpay
                    </p>
                  </div>
                  {paymentMethod === "UPI" && (
                    <ShieldCheck className="ml-auto text-emerald-600" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`w-full p-5 rounded-xl border flex items-center gap-4 transition-all cursor-pointer ${
                    paymentMethod === "COD"
                      ? "border-primary bg-primary/10"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <Truck
                    className={`h-6 w-6 ${
                      paymentMethod === "COD" ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div className="text-left">
                    <p className="font-bold text-foreground">Cash on Delivery</p>
                    <p className="text-xs text-muted-foreground">
                      Pay ₹{COD_ADVANCE} advance now to confirm, rest on delivery
                    </p>
                  </div>
                  {paymentMethod === "COD" && (
                    <ShieldCheck className="ml-auto text-emerald-600" />
                  )}
                </button>
              </section>
            </div>

            {/* RIGHT COLUMN: SUMMARY */}
            <div className="bg-card p-6 md:p-8 rounded-2xl border border-border h-fit sticky top-28 shadow-lg">
              <h2 className="font-bold mb-6 text-xl text-card-foreground">
                Order Summary
              </h2>

              <div className="space-y-4 mb-6 max-h-60 overflow-y-auto pr-2">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm gap-4">
                    <span className="text-muted-foreground">
                      {item.name}{" "}
                      <span className="text-xs text-muted-foreground/70">
                        ×{item.quantity}
                      </span>
                    </span>
                    <span className="font-medium text-foreground shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Promo Code & Explicit Coupon Confirmation */}
              <div className="border-t border-border pt-4 mb-4 space-y-2.5">
                <div className="flex gap-2">
                  <Input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code (WATCH500 / PAIR1500)"
                    className="h-10 bg-background text-xs uppercase"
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
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-10 px-4 text-xs"
                      onClick={handleApplyPromo}
                    >
                      <Tag className="w-3.5 h-3.5 mr-1" /> Apply
                    </Button>
                  )}
                </div>

                {watchCount >= 1 && (
                  <div className="flex flex-wrap gap-2">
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

                {promoResult.valid && discount > 0 ? (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-600/35 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Confirmed: <strong>{promoResult.code}</strong> applied —{" "}
                      <strong>{formatINR(discount)} OFF</strong> your total!
                    </span>
                  </div>
                ) : watchCount >= 1 ? (
                  <button
                    type="button"
                    onClick={() => applyCodeDirectly(watchCount >= 2 ? "PAIR1500" : "WATCH500")}
                    className="w-full text-left rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                  >
                    {watchCount >= 2
                      ? `2+ Watches in Order: Tap to Apply PAIR1500 (-₹1,500 OFF)!`
                      : `Watch Coupon Ready: Tap to Apply WATCH500 (-₹500 OFF)!`}
                  </button>
                ) : null}

                {watchCount >= 2 && promoResult.code === "WATCH500" && (
                  <button
                    type="button"
                    onClick={() => applyCodeDirectly("PAIR1500")}
                    className="w-full text-left rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer"
                  >
                    You have {watchCount} watches — Tap here to upgrade to ₹1,500 OFF (PAIR1500)!
                  </button>
                )}
              </div>

              <div className="border-t border-border pt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium text-foreground">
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
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase">
                    Free
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order Total</span>
                  <span className="font-bold text-foreground">
                    {formatINR(finalTotal)}
                  </span>
                </div>

                <div className="flex justify-between font-bold text-primary text-lg pt-3 border-t border-border">
                  <span>Pay Now</span>
                  <span>{formatINR(payNow)}</span>
                </div>

                {paymentMethod === "COD" && (
                  <div className="flex justify-between text-muted-foreground text-xs">
                    <span>Pay on Delivery</span>
                    <span>{formatINR(payOnDelivery)}</span>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-8 py-7 text-lg font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg hover:-translate-y-0.5"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    {paymentMethod === "UPI"
                      ? `Pay ${formatINR(payNow)} Now`
                      : `Pay ${formatINR(payNow)} COD Advance`}
                  </>
                )}
              </Button>

              <div className="mt-4 flex justify-center items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="w-3.5 h-3.5" /> SSL Encrypted • Razorpay Verified
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
