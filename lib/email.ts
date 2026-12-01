import { Resend } from "resend"
import {
  ADMIN_EMAIL,
  COD_ADVANCE,
  STORE_DOMAIN,
  STORE_NAME,
  SUPPORT_EMAIL,
  escapeHtml,
  formatINR,
} from "./constants"

type OrderEmailItem = {
  product_name: string
  quantity: number
  price: number
}

export type OrderNotificationPayload = {
  orderId: string
  customerName: string
  customerEmail: string
  totalAmount: number
  paymentMethod: string
  items: OrderEmailItem[]
  addressText?: string
}

function getFromAddress(): string {
  return process.env.RESEND_FROM_EMAIL || `${STORE_NAME} <noreply@gadgetaura.in>`
}

function renderItemsRows(items: OrderEmailItem[]): string {
  return items
    .map(
      (item) => `
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #222;">
            ${escapeHtml(item.product_name)} <span style="color: #666;">&times; ${Number(item.quantity)}</span>
          </td>
          <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: 600; color: #111;">
            ${escapeHtml(formatINR(Number(item.price) * Number(item.quantity)))}
          </td>
        </tr>`
    )
    .join("")
}

/**
 * Sends an order confirmation email to the customer.
 */
export async function sendCustomerOrderConfirmation(payload: OrderNotificationPayload) {
  if (!process.env.RESEND_API_KEY || !payload.customerEmail) return { skipped: true }

  const resend = new Resend(process.env.RESEND_API_KEY)
  const isCOD = payload.paymentMethod.toUpperCase() === "COD"
  const paidNow = isCOD ? Math.min(COD_ADVANCE, payload.totalAmount) : payload.totalAmount
  const payOnDelivery = isCOD ? Math.max(0, payload.totalAmount - paidNow) : 0
  const shortId = payload.orderId.slice(0, 8).toUpperCase()

  return resend.emails.send({
    from: getFromAddress(),
    to: payload.customerEmail,
    replyTo: SUPPORT_EMAIL,
    subject: `Order Confirmed #${shortId} — ${STORE_NAME}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1a1a1a;">
        <div style="padding: 24px; background: #0a0a0a; color: #fff; border-radius: 12px 12px 0 0;">
          <h1 style="margin: 0; font-size: 22px; color: #D4AF37;">${STORE_NAME}</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #ccc;">Order Confirmation &bull; #${escapeHtml(shortId)}</p>
        </div>
        <div style="padding: 24px; border: 1px solid #e5e5e5; border-top: 0; border-radius: 0 0 12px 12px;">
          <p style="margin-top: 0;">Hi ${escapeHtml(payload.customerName || "Valued Customer")},</p>
          <p>Thank you for shopping with <strong>${STORE_NAME}</strong>! We have received your order and payment.</p>

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            ${renderItemsRows(payload.items)}
            <tr>
              <td style="padding: 12px 0 4px; color: #555;">Payment Method</td>
              <td style="padding: 12px 0 4px; text-align: right; font-weight: 600;">${escapeHtml(isCOD ? "Cash on Delivery" : "Paid Online (UPI / Card)")}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #555;">Amount Paid Now</td>
              <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #16a34a;">${escapeHtml(formatINR(paidNow))}</td>
            </tr>
            ${
              isCOD
                ? `<tr>
                    <td style="padding: 4px 0; color: #555;">Pay on Delivery</td>
                    <td style="padding: 4px 0; text-align: right; font-weight: 600;">${escapeHtml(formatINR(payOnDelivery))}</td>
                  </tr>`
                : ""
            }
            <tr>
              <td style="padding: 12px 0 0; font-size: 16px; font-weight: 700;">Order Total</td>
              <td style="padding: 12px 0 0; text-align: right; font-size: 16px; font-weight: 700;">${escapeHtml(formatINR(payload.totalAmount))}</td>
            </tr>
          </table>

          ${
            payload.addressText
              ? `<div style="padding: 14px; background: #f8f8f8; border-radius: 8px; margin-bottom: 20px; font-size: 13px;">
                  <strong>Delivery Address:</strong><br />
                  ${escapeHtml(payload.addressText)}
                </div>`
              : ""
          }

          <p style="font-size: 13px; color: #555;">
            Orders are typically dispatched within 1–2 business days and delivered in 3–5 business days.
            Track your order anytime at <a href="${STORE_DOMAIN}/orders/${encodeURIComponent(payload.orderId)}">${STORE_DOMAIN}/orders</a>.
          </p>
          <p style="font-size: 12px; color: #888; margin-top: 24px;">
            Need help? Reply to this email or write to <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.
          </p>
        </div>
      </div>
    `,
  })
}

/**
 * Notifies store admin of a verified new order (Email + optional WhatsApp via Twilio).
 */
export async function sendAdminOrderNotification(payload: OrderNotificationPayload) {
  const adminEmail = process.env.ADMIN_EMAIL || ADMIN_EMAIL
  const shortId = payload.orderId.slice(0, 8).toUpperCase()

  let emailPromise: Promise<unknown> = Promise.resolve({ skipped: true })
  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY)
    emailPromise = resend.emails.send({
      from: getFromAddress(),
      to: adminEmail,
      subject: `New Order #${shortId} (${formatINR(payload.totalAmount)}) — ${STORE_NAME}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;">
          <h2 style="color: #111; margin-top: 0;">New Verified Order Received</h2>
          <p><strong>Order ID:</strong> ${escapeHtml(payload.orderId)}</p>
          <p><strong>Customer:</strong> ${escapeHtml(payload.customerName)} (${escapeHtml(payload.customerEmail)})</p>
          <p><strong>Payment Method:</strong> ${escapeHtml(payload.paymentMethod)}</p>
          <p><strong>Total Amount:</strong> ${escapeHtml(formatINR(payload.totalAmount))}</p>
          ${payload.addressText ? `<p><strong>Address:</strong> ${escapeHtml(payload.addressText)}</p>` : ""}
          <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
            ${renderItemsRows(payload.items)}
          </table>
          <p style="margin-top: 24px; font-size: 12px; color: #666;">
            Manage this order in the <a href="${STORE_DOMAIN}/admin/orders">Admin Console</a>.
          </p>
        </div>
      `,
    })
  }

  const twilioSid = process.env.TWILIO_ACCOUNT_SID
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN
  const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER
  const adminWhatsAppNumber = process.env.ADMIN_WHATSAPP_NUMBER

  let whatsappPromise: Promise<unknown> = Promise.resolve({ skipped: true })
  if (twilioSid && twilioAuthToken && twilioWhatsAppNumber && adminWhatsAppNumber) {
    const whatsappMessage = `New Order #${shortId}\nCustomer: ${payload.customerName}\nMethod: ${payload.paymentMethod}\nAmount: ${formatINR(payload.totalAmount)}`
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`
    whatsappPromise = fetch(twilioUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization:
          "Basic " + Buffer.from(`${twilioSid}:${twilioAuthToken}`).toString("base64"),
      },
      body: new URLSearchParams({
        To: adminWhatsAppNumber,
        From: twilioWhatsAppNumber,
        Body: whatsappMessage,
      }),
    }).then((res) => res.json())
  }

  const [emailResult, whatsappResult] = await Promise.allSettled([
    emailPromise,
    whatsappPromise,
  ])

  return {
    emailStatus: emailResult.status,
    whatsappStatus: whatsappResult.status,
  }
}
