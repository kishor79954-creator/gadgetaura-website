import { NextResponse } from "next/server"
import Razorpay from "razorpay"
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabaseServer"
import { calculatePaymentAmounts } from "@/lib/pricing"

export const dynamic = "force-dynamic"

/**
 * Creates a Razorpay order strictly from the stored Supabase order total,
 * never trusting client-supplied payment amounts.
 */
export async function POST(req: Request) {
  try {
    const { receipt } = await req.json()
    if (!receipt || typeof receipt !== "string") {
      return NextResponse.json({ error: "Order ID receipt is required" }, { status: 400 })
    }

    const ssrClient = await createSupabaseServerClient()
    const {
      data: { user },
    } = await ssrClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const dbClient = createSupabaseAdminClient() || ssrClient
    const { data: order, error } = await dbClient
      .from("orders")
      .select("id, user_id, total_amount, payment_method, status")
      .eq("id", receipt)
      .single()

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (order.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const method = String(order.payment_method || "UPI").toUpperCase() === "COD" ? "COD" : "UPI"
    const { payNow } = calculatePaymentAmounts(Number(order.total_amount), method)

    const razorpay = new Razorpay({
      key_id: (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID as string) || "",
      key_secret: (process.env.RAZORPAY_KEY_SECRET as string) || "",
    })

    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(payNow * 100),
      currency: "INR",
      receipt: order.id,
    })

    return NextResponse.json({ orderId: rzpOrder.id }, { status: 200 })
  } catch (error: any) {
    console.error("Error creating Razorpay order:", error)
    return NextResponse.json(
      { error: "Failed to create order", details: error.message },
      { status: 500 }
    )
  }
}
