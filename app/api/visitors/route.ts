import { NextResponse } from "next/server"
import {
  encodeAnalyticsPath,
  isBotUserAgent,
  isTrackableStorefrontPath,
  type AnalyticsEventType,
} from "@/lib/analytics"
import { createSupabaseAdminClient, createSupabasePublicClient } from "@/lib/supabaseServer"

export const dynamic = "force-dynamic"

const VALID_TYPES = new Set<AnalyticsEventType>([
  "visit",
  "click",
  "view",
  "cart",
  "checkout",
])

export async function POST(req: Request) {
  try {
    const userAgent = req.headers.get("user-agent") || ""
    if (isBotUserAgent(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" }, { status: 200 })
    }

    const body = await req.json().catch(() => ({}))
    const visitorId =
      typeof body?.visitorId === "string" ? body.visitorId.trim().slice(0, 48) : ""
    if (!visitorId || visitorId.length < 8) {
      return NextResponse.json({ ok: false, skipped: "invalid_visitor" }, { status: 200 })
    }

    const rawType = String(body?.type || "visit") as AnalyticsEventType
    const type: AnalyticsEventType = VALID_TYPES.has(rawType) ? rawType : "visit"
    const path = typeof body?.path === "string" ? body.path.trim() : "/"
    if (!isTrackableStorefrontPath(path)) {
      return NextResponse.json({ ok: true, skipped: "excluded_path" }, { status: 200 })
    }

    const encodedPath = encodeAnalyticsPath({
      type,
      visitorId,
      path,
      productId: typeof body?.productId === "string" ? body.productId : undefined,
      productName: typeof body?.productName === "string" ? body.productName : undefined,
      isWatch: typeof body?.isWatch === "boolean" ? body.isWatch : undefined,
      amount: typeof body?.amount === "number" ? body.amount : undefined,
    })

    const dbClient = createSupabaseAdminClient() || createSupabasePublicClient()
    await dbClient.from("visitors").insert({
      id: crypto.randomUUID(),
      path: encodedPath,
      user_agent: userAgent.slice(0, 240),
    })

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}
