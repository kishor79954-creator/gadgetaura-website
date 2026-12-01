import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { ADMIN_EMAIL, STORE_NAME, escapeHtml } from "@/lib/constants"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RECENT_REQUESTS = new Map<string, number>()

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = String(body?.name || "").trim()
    const email = String(body?.email || "").trim()
    const subject = String(body?.subject || "").trim()
    const message = String(body?.message || "").trim()
    const website = String(body?.website || "").trim() // Honeypot

    // Silently ignore obvious spam bots
    if (website) {
      return NextResponse.json({ success: true })
    }

    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 })
    }

    if (name.length > 120 || subject.length > 200 || message.length > 5000) {
      return NextResponse.json({ error: "Input exceeds maximum length" }, { status: 400 })
    }

    // Simple per-IP throttle (30 seconds)
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
    const now = Date.now()
    const last = RECENT_REQUESTS.get(ip) || 0
    if (now - last < 30_000) {
      return NextResponse.json(
        { error: "Please wait a moment before sending another message" },
        { status: 429 }
      )
    }
    RECENT_REQUESTS.set(ip, now)

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Email service not configured" }, { status: 503 })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const safeName = escapeHtml(name)
    const safeEmail = escapeHtml(email)
    const safeSubject = escapeHtml(subject)
    const safeMessage = escapeHtml(message)

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || `${STORE_NAME} Contact Form <noreply@gadgetaura.in>`,
      to: process.env.ADMIN_EMAIL || ADMIN_EMAIL,
      replyTo: email,
      subject: `[Contact Form] ${subject.replace(/[\r\n]+/g, " ")}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #f5b800; padding-bottom: 10px;">New Contact Form Submission</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 100px;"><strong>Name:</strong></td>
              <td style="padding: 8px 0; color: #333;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Email:</strong></td>
              <td style="padding: 8px 0;"><a href="mailto:${safeEmail}" style="color: #f5b800;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Subject:</strong></td>
              <td style="padding: 8px 0; color: #333;">${safeSubject}</td>
            </tr>
          </table>
          <div style="margin-top: 20px; padding: 16px; background: #f9f9f9; border-radius: 8px; border-left: 4px solid #f5b800;">
            <strong style="color: #666;">Message:</strong>
            <p style="color: #333; margin: 8px 0 0; white-space: pre-wrap;">${safeMessage}</p>
          </div>
          <p style="margin-top: 20px; font-size: 12px; color: #999;">Sent from ${STORE_NAME} contact form at gadgetaura.in</p>
        </div>
      `,
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Contact form error:", error)
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 })
  }
}
