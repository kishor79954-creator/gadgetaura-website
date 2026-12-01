import { NextResponse } from "next/server"
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabaseServer"
import { SUPPORT_EMAIL, escapeHtml, getOrderStatusMeta } from "@/lib/constants"
import { Resend } from "resend"

export const dynamic = "force-dynamic"

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { action, reason } = await req.json()

    const cleanReason = String(reason || "").trim()
    if (!cleanReason) {
      return NextResponse.json({ error: "Please provide a reason" }, { status: 400 })
    }

    if (!["cancel", "return", "replace"].includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }

    const ssrClient = await createSupabaseServerClient()
    const {
      data: { user },
    } = await ssrClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const adminClient = createSupabaseAdminClient()
    const dbClient = adminClient || ssrClient

    const { data: order, error: fetchError } = await dbClient
      .from("orders")
      .select("id, user_id, status, customer_email")
      .eq("id", id)
      .single()

    if (fetchError || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (order.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const meta = getOrderStatusMeta(order.status)
    let nextStatus = ""

    if (action === "cancel") {
      if (!meta.canCustomerCancel) {
        return NextResponse.json(
          { error: "This order can no longer be cancelled" },
          { status: 400 }
        )
      }
      nextStatus = `cancelled: ${cleanReason.slice(0, 300)}`
    } else {
      if (!meta.canCustomerReturn) {
        return NextResponse.json(
          { error: "Returns/replacements are only available for delivered orders" },
          { status: 400 }
        )
      }
      const prefix = action === "return" ? "return_requested" : "replacement_requested"
      nextStatus = `${prefix}: ${cleanReason.slice(0, 300)}`
    }

    // Try admin client -> customer_update_order_status RPC -> SSR client
    let updated = false
    if (adminClient) {
      const { error } = await adminClient
        .from("orders")
        .update({ status: nextStatus })
        .eq("id", id)
      if (!error) updated = true
    }

    if (!updated) {
      const { error: rpcErr } = await ssrClient.rpc("customer_update_order_status", {
        _order_id: id,
        _new_status: nextStatus,
      })
      if (!rpcErr) updated = true
    }

    if (!updated) {
      const { error: directErr } = await ssrClient
        .from("orders")
        .update({ status: nextStatus })
        .eq("id", id)
      if (!directErr) updated = true
    }

    if (!updated) {
      return NextResponse.json(
        {
          error: `Unable to update order automatically. Please contact ${SUPPORT_EMAIL} with Order #${id.slice(0, 8)}`,
        },
        { status: 403 }
      )
    }

    // Notify admin softly
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY)
        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || "GadgetAura <noreply@gadgetaura.in>",
          to: process.env.ADMIN_EMAIL || "kishor79954@gmail.com",
          subject: `Customer Order Update (#${id.slice(0, 8).toUpperCase()})`,
          html: `<p>Customer <strong>${escapeHtml(order.customer_email)}</strong> updated order <strong>${escapeHtml(id)}</strong> to: <strong>${escapeHtml(nextStatus)}</strong></p>`,
        })
      } catch {
        // Non-blocking notification
      }
    }

    return NextResponse.json({ success: true, status: nextStatus }, { status: 200 })
  } catch (error: any) {
    console.error("Customer order action failed:", error)
    return NextResponse.json(
      { error: error?.message || "Failed to update order" },
      { status: 500 }
    )
  }
}
