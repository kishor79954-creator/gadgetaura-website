import crypto from "crypto"

export type VerifiedOrderSummary = {
  orderId: string
  razorpayOrderId: string
  expectedPaise: number
  totalAmount: number
  subtotal: number
  discount: number
  promoCode: string | null
  paymentMethod: "UPI" | "COD"
  customerEmail: string
  customerName: string
  addressText: string
  items: {
    product_id: string
    product_name: string
    variant_name: string | null
    quantity: number
    price: number
    image_url?: string | null
  }[]
}

function getSigningSecret(): string {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) {
    throw new Error("RAZORPAY_KEY_SECRET is not configured")
  }
  return secret
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"))
  } catch {
    return false
  }
}

export function signOrderToken(payload: VerifiedOrderSummary): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("hex")
  return `${encoded}.${sig}`
}

export function verifyOrderToken(token: string | null | undefined): VerifiedOrderSummary | null {
  if (!token || !token.includes(".")) return null
  const [encoded, sig] = token.split(".", 2)
  if (!encoded || !sig) return null

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("hex")

  if (!timingSafeEqualHex(sig, expectedSig)) return null

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as VerifiedOrderSummary
  } catch {
    return null
  }
}
