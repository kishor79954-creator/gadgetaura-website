import { NextResponse } from "next/server"
import { isAdminEmail } from "@/lib/constants"
import { sendAdminOrderNotification } from "@/lib/email"
import { verifyOrderToken } from "@/lib/orderTokens"
import { createSupabaseServerClient } from "@/lib/supabaseServer"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { orderId, customerName, customerEmail, totalAmount, items, paymentMethod, orderToken } = body

    const ssrClient = await createSupabaseServerClient()
    const {
      data: { user },
    } = await ssrClient.auth.getUser()

    const verifiedToken = verifyOrderToken(orderToken)
    const isAdmin = isAdminEmail(user?.email)

    if (!isAdmin && !verifiedToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const payload = verifiedToken
      ? {
          orderId: verifiedToken.orderId,
          customerName: verifiedToken.customerName,
          customerEmail: verifiedToken.customerEmail,
          totalAmount: verifiedToken.totalAmount,
          paymentMethod: verifiedToken.paymentMethod,
          items: verifiedToken.items,
          addressText: verifiedToken.addressText,
        }
      : {
          orderId: String(orderId || ""),
          customerName: String(customerName || "Customer"),
          customerEmail: String(customerEmail || ""),
          totalAmount: Number(totalAmount || 0),
          paymentMethod: String(paymentMethod || "Online"),
          items: Array.isArray(items) ? items : [],
        }

    const result = await sendAdminOrderNotification(payload)
    return NextResponse.json({ success: true, ...result }, { status: 200 })
  } catch (error: any) {
    console.error("Notify admin error:", error)
    return NextResponse.json({ error: error.message || "Notification error" }, { status: 500 })
  }
}
