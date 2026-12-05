import { NextResponse } from "next/server"
import { isVerifiedAdminUser } from "@/lib/constants"
import { createSupabaseServerClient } from "@/lib/supabaseServer"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json(
        { isAdmin: false, authenticated: false },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      )
    }

    const isAdmin = isVerifiedAdminUser(user)
    return NextResponse.json(
      {
        isAdmin,
        authenticated: true,
        email: isAdmin ? user.email : null,
      },
      {
        status: isAdmin ? 200 : 403,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch {
    return NextResponse.json(
      { isAdmin: false, authenticated: false },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}
