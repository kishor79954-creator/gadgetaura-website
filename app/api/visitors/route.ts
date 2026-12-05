import { NextResponse } from "next/server"
import { createSupabasePublicClient } from "@/lib/supabaseServer"

export const dynamic = "force-dynamic"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}))
    const visitorId =
      typeof body?.visitorId === "string" && UUID_RE.test(body.visitorId)
        ? body.visitorId
        : crypto.randomUUID()
    const path =
      typeof body?.path === "string" && body.path.startsWith("/")
        ? body.path.slice(0, 200)
        : "/"

    const supabase = createSupabasePublicClient()
    await supabase.from("visitors").insert({
      id: visitorId,
      path,
      user_agent: req.headers.get("user-agent") || "Anonymous",
    })

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}
