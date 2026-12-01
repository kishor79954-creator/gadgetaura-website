import { COD_ADVANCE } from "./constants"

export type PromoResult = {
  valid: boolean
  code: string
  discount: number
  description: string
  error?: string
}

const PROMO_RULES: Record<
  string,
  { type: "percent" | "flat"; value: number; minOrder: number; maxDiscount?: number; description: string }
> = {
  AURA5: {
    type: "percent",
    value: 5,
    minOrder: 499,
    maxDiscount: 500,
    description: "5% off (up to ₹500) on orders ₹499+",
  },
  WELCOME100: {
    type: "flat",
    value: 100,
    minOrder: 999,
    description: "₹100 off on orders ₹999+",
  },
}

/**
 * Validates promo codes deterministically on both client preview and server checkout.
 */
export function evaluatePromoCode(rawCode: string | null | undefined, subtotal: number): PromoResult {
  const code = (rawCode || "").trim().toUpperCase()
  if (!code) {
    return { valid: false, code: "", discount: 0, description: "" }
  }

  const rule = PROMO_RULES[code]
  if (!rule) {
    return { valid: false, code, discount: 0, description: "", error: "Invalid promo code" }
  }

  if (subtotal < rule.minOrder) {
    return {
      valid: false,
      code,
      discount: 0,
      description: rule.description,
      error: `Minimum order of ₹${rule.minOrder.toLocaleString("en-IN")} required for ${code}`,
    }
  }

  let discount =
    rule.type === "percent"
      ? Math.round((subtotal * rule.value) / 100)
      : rule.value

  if (rule.maxDiscount) {
    discount = Math.min(discount, rule.maxDiscount)
  }

  discount = Math.max(0, Math.min(discount, subtotal))

  return {
    valid: true,
    code,
    discount,
    description: rule.description,
  }
}

export function calculatePaymentAmounts(
  totalAmount: number,
  paymentMethod: "UPI" | "COD"
): { payNow: number; payOnDelivery: number } {
  const safeTotal = Math.max(0, Math.round(totalAmount))
  if (paymentMethod === "COD") {
    const payNow = Math.min(COD_ADVANCE, safeTotal)
    return {
      payNow,
      payOnDelivery: Math.max(0, safeTotal - payNow),
    }
  }
  return { payNow: safeTotal, payOnDelivery: 0 }
}

export function normalizeStock(stock: number | null | undefined): number {
  if (stock === null || stock === undefined || Number.isNaN(Number(stock))) {
    return 0
  }
  return Math.max(0, Number(stock))
}

export function isInStock(stock: number | null | undefined): boolean {
  return normalizeStock(stock) > 0
}
