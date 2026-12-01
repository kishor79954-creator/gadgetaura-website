import { NextResponse } from "next/server"
import crypto from "crypto"
import Razorpay from "razorpay"
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabaseServer"
import { timingSafeEqualHex, verifyOrderToken } from "@/lib/orderTokens"
import { calculatePaymentAmounts } from "@/lib/pricing"
import { sendAdminOrderNotification, sendCustomerOrderConfirmation } from "@/lib/email"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      supabase_order_id,
      payment_method,
      order_token,
    } = await req.json()

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !supabase_order_id) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
    }

    const secret = process.env.RAZORPAY_KEY_SECRET
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
    if (!secret || !keyId) {
      throw new Error("Razorpay credentials not configured")
    }

    // 1. Constant-time HMAC verification of Razorpay payment signature
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex")

    if (!timingSafeEqualHex(generatedSignature, String(razorpay_signature))) {
      return NextResponse.json({ error: "Invalid Payment Signature" }, { status: 400 })
    }

    // 2. Verify order token (issued by /api/orders/create) and/or DB record
    const tokenSummary = verifyOrderToken(order_token)
    if (order_token && !tokenSummary) {
      return NextResponse.json({ error: "Tampered order verification token" }, { status: 400 })
    }
    if (
      tokenSummary &&
      (tokenSummary.orderId !== supabase_order_id ||
        tokenSummary.razorpayOrderId !== razorpay_order_id)
    ) {
      return NextResponse.json({ error: "Order mismatch" }, { status: 400 })
    }

    const ssrClient = await createSupabaseServerClient()
    const adminClient = createSupabaseAdminClient()
    const dbClient = adminClient || ssrClient

    // 3. Fetch Razorpay order directly from Razorpay API to verify paid amount & receipt
    const razorpay = new Razorpay({ key_id: keyId, key_secret: secret })
    const rzpOrder = await razorpay.orders.fetch(razorpay_order_id)

    if (!rzpOrder || rzpOrder.receipt !== supabase_order_id) {
      return NextResponse.json(
        { error: "Razorpay order receipt mismatch" },
        { status: 400 }
      )
    }

    let expectedPaise = tokenSummary?.expectedPaise ?? null

    // Cross-check against DB row when accessible (authenticated user or service role)
    const { data: dbOrder } = await dbClient
      .from("orders")
      .select("id, total_amount, payment_method, customer_email, Address")
      .eq("id", supabase_order_id)
      .maybeSingle()

    if (dbOrder) {
      const method = String(dbOrder.payment_method || payment_method || "UPI").toUpperCase() === "COD" ? "COD" : "UPI"
      const { payNow } = calculatePaymentAmounts(Number(dbOrder.total_amount), method)
      expectedPaise = Math.round(payNow * 100)
    }

    if (expectedPaise === null) {
      return NextResponse.json(
        { error: "Could not verify expected order amount" },
        { status: 400 }
      )
    }

    if (Number(rzpOrder.amount) !== expectedPaise || rzpOrder.currency !== "INR") {
      return NextResponse.json(
        { error: "Paid amount does not match order total" },
        { status: 400 }
      )
    }

    const effectiveMethod = tokenSummary?.paymentMethod || (payment_method === "COD" ? "COD" : "UPI")
    const newStatus = effectiveMethod === "COD" ? "cod_advance_paid" : "paid"

    // 4. Update order status via security definer RPC (or admin client fallback)
    const { error: rpcError } = await dbClient.rpc("update_order_payment", {
      _order_id: supabase_order_id,
      _rzp_order_id: razorpay_order_id,
      _rzp_payment_id: razorpay_payment_id,
      _rzp_signature: razorpay_signature,
      _status: newStatus,
    })

    if (rpcError) {
      if (adminClient) {
        const { error: updateErr } = await adminClient
          .from("orders")
          .update({ status: newStatus })
          .eq("id", supabase_order_id)
        if (updateErr) throw updateErr
      } else {
        throw rpcError
      }
    }

    // 5. Decrement product stock softly if RPC / admin client is available (UUID DB products only)
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const dbStockItems = tokenSummary?.items?.filter((item) => uuidRe.test(item.product_id)) || []
    if (dbStockItems.length) {
      await Promise.allSettled(
        dbStockItems.map((item) =>
          dbClient.rpc("decrement_product_stock", {
            _product_id: item.product_id,
            _qty: item.quantity,
            _variant_name: item.variant_name,
          })
        )
      )
    }

    // 6. Send confirmation email to customer + alert to admin
    if (tokenSummary) {
      const notifPayload = {
        orderId: tokenSummary.orderId,
        customerName: tokenSummary.customerName,
        customerEmail: tokenSummary.customerEmail,
        totalAmount: tokenSummary.totalAmount,
        paymentMethod: effectiveMethod,
        items: tokenSummary.items.map((i) => ({
          product_name: i.product_name,
          quantity: i.quantity,
          price: i.price,
        })),
        addressText: tokenSummary.addressText,
      }
      await Promise.allSettled([
        sendCustomerOrderConfirmation(notifPayload),
        sendAdminOrderNotification(notifPayload),
      ])
    }

    return NextResponse.json(
      {
        success: true,
        status: newStatus,
        summary: tokenSummary || {
          orderId: supabase_order_id,
          totalAmount: dbOrder?.total_amount ?? 0,
          paymentMethod: effectiveMethod,
        },
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error("Error verifying Razorpay payment:", error)
    return NextResponse.json(
      { error: "Payment verification failed", details: error.message },
      { status: 500 }
    )
  }
}
