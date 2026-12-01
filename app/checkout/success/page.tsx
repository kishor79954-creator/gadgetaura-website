"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useState, Suspense } from "react"
import { CheckCircle2, PackageSearch, ArrowRight, Mail, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/app/context/AuthContext"
import { formatINR, getOrderStatusMeta } from "@/lib/constants"

type ReceiptSummary = {
  orderId: string
  status?: string
  paymentMethod?: string
  payNow?: number
  payOnDelivery?: number
  totalAmount?: number
  subtotal?: number
  discount?: number
  customerEmail?: string
  items?: {
    product_name: string
    quantity: number
    price: number
  }[]
}

function SuccessContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get("orderId")
  const awb = searchParams.get("awb")
  const { user } = useAuth()

  const [show, setShow] = useState(false)
  const [receipt, setReceipt] = useState<ReceiptSummary | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setShow(true), 50)
    if (orderId && typeof window !== "undefined") {
      try {
        const stored = window.sessionStorage.getItem(`gadgetaura-last-order-${orderId}`)
        if (stored) {
          setReceipt(JSON.parse(stored))
        }
      } catch {
        // Ignore
      }
    }
    return () => clearTimeout(t)
  }, [orderId])

  const statusMeta = receipt?.status ? getOrderStatusMeta(receipt.status) : null

  return (
    <div className="min-h-[80vh] bg-background text-foreground flex items-center justify-center px-4 py-12">
      <div
        className={[
          "max-w-xl w-full rounded-3xl border border-border bg-card p-6 sm:p-10 text-center shadow-xl",
          "transition-all duration-500 ease-out",
          show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3",
        ].join(" ")}
      >
        <div className="mx-auto mb-6 h-20 w-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 grid place-items-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
        </div>

        <h1 className="text-3xl font-bold mb-2 font-serif">Order Confirmed!</h1>
        <p className="text-muted-foreground mb-6 text-sm sm:text-base">
          Thank you for shopping with GadgetAura. Your order is confirmed and being prepared for dispatch.
        </p>

        {receipt?.customerEmail && (
          <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full">
            <Mail className="w-3.5 h-3.5" />
            Confirmation sent to {receipt.customerEmail}
          </div>
        )}

        <div className="text-left rounded-2xl border border-border bg-muted/30 p-5 mb-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                Order ID
              </p>
              <p className="font-mono text-sm sm:text-base text-foreground break-all font-bold">
                {orderId || "Confirmed"}
              </p>
            </div>
            {statusMeta && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            )}
          </div>

          {receipt?.items && receipt.items.length > 0 && (
            <div className="pt-4 border-t border-border space-y-2 text-sm">
              {receipt.items.map((it, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    {it.product_name} × {it.quantity}
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatINR(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {typeof receipt?.totalAmount === "number" && (
            <div className="pt-3 border-t border-border space-y-1 text-sm">
              <div className="flex justify-between font-bold text-foreground">
                <span>Order Total</span>
                <span>{formatINR(receipt.totalAmount)}</span>
              </div>
              {typeof receipt.payNow === "number" && (
                <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>Paid Now</span>
                  <span>{formatINR(receipt.payNow)}</span>
                </div>
              )}
              {receipt.paymentMethod === "COD" && typeof receipt.payOnDelivery === "number" && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Pay on Delivery</span>
                  <span>{formatINR(receipt.payOnDelivery)}</span>
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-border">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold mb-1">
              Tracking Info
            </p>
            <p className="text-xs text-muted-foreground">
              {awb
                ? `AWB: ${awb}`
                : "Dispatches within 1–2 business days. Tracking link will appear in your order details."}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {user && orderId ? (
            <Button asChild className="w-full h-12 text-base font-bold rounded-xl">
              <Link href={`/orders/${orderId}`}>
                <PackageSearch className="mr-2 h-5 w-5" /> View Order &amp; Track Status
              </Link>
            </Button>
          ) : (
            <Button asChild className="w-full h-12 text-base font-bold rounded-xl">
              <Link href="/products">
                <ShoppingBag className="mr-2 h-5 w-5" /> Continue Shopping
              </Link>
            </Button>
          )}

          {user && (
            <Button
              asChild
              variant="outline"
              className="w-full h-12 text-base rounded-xl"
            >
              <Link href="/products">
                Continue Shopping <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] bg-background text-muted-foreground flex items-center justify-center">
          Loading confirmation...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  )
}
