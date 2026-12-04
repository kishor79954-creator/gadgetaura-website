import { COD_ADVANCE } from "./constants"

export const WATCHES_CATEGORY_ID = "d2bc4222-5a79-4ba0-be8d-0c94636d429b"

export type PromoCartItemInput = {
  id?: string | null
  product_id?: string | null
  name?: string | null
  price: number
  quantity: number
  category_id?: string | null
  categoryIds?: string[] | null
  isWatch?: boolean
}

export type PromoResult = {
  valid: boolean
  code: string
  discount: number
  description: string
  error?: string
}

const WATCH_NAME_RE =
  /\b(watch|watches|smartwatch|g-shock|casio|rolex|seiko|fossil|tissot|hublot|omega|cartier|rado|patek|audemars|armani|tommy|diesel|lacoste|tag\s*heuer|gucci|montblanc|raymond\s*weil|sevenfriday|richard\s*mille|jacob)\b/i

export function isWatchProduct(item: Partial<PromoCartItemInput> | null | undefined): boolean {
  if (!item) return false
  if (item.isWatch === true) return true
  const pid = String(item.product_id || item.id || "").trim()
  if (pid.startsWith("watch-") || pid.startsWith("preview-")) return true
  if (item.category_id === WATCHES_CATEGORY_ID) return true
  if (Array.isArray(item.categoryIds) && item.categoryIds.includes(WATCHES_CATEGORY_ID)) return true
  return WATCH_NAME_RE.test(String(item.name || ""))
}

export function countWatchItems(items: PromoCartItemInput[] = []): {
  watchCount: number
  watchSubtotal: number
} {
  let watchCount = 0
  let watchSubtotal = 0
  for (const item of items) {
    if (isWatchProduct(item)) {
      const qty = Math.max(0, Math.floor(Number(item.quantity || 0)))
      watchCount += qty
      watchSubtotal += Number(item.price || 0) * qty
    }
  }
  return { watchCount, watchSubtotal }
}

const GENERAL_PROMO_RULES: Record<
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

function canonicalizeWatchCode(rawCode: string): string {
  if (rawCode === "FIRST500" || rawCode === "AUTO500") return "WATCH500"
  if (rawCode === "WATCH1500" || rawCode === "PAIR1000") return "PAIR1500"
  return rawCode
}

/**
 * Validates promo codes deterministically on both client preview and server checkout.
 * Supports WATCH500 (₹500 off any 1+ watch) and PAIR1500 (₹1,500 off any 2+ watches)
 * across both Quartz and Automatic watches, as well as general store codes.
 */
export function evaluatePromoCode(
  rawCode: string | null | undefined,
  subtotal: number,
  items?: PromoCartItemInput[]
): PromoResult {
  const upper = (rawCode || "").trim().toUpperCase()
  if (!upper) {
    return { valid: false, code: "", discount: 0, description: "" }
  }

  const code = canonicalizeWatchCode(upper)

  if (code === "WATCH500" || code === "PAIR1500") {
    const hasItems = Array.isArray(items) && items.length > 0
    const { watchCount, watchSubtotal } = hasItems
      ? countWatchItems(items)
      : { watchCount: subtotal >= 3499 ? 2 : 1, watchSubtotal: subtotal }

    if (hasItems && watchCount < 1) {
      return {
        valid: false,
        code,
        discount: 0,
        description:
          code === "PAIR1500"
            ? "₹1,500 off on any 2+ watches (Quartz & Automatic)"
            : "₹500 off on any 1+ watch (Quartz & Automatic)",
        error: `${code} is valid on watches only (Quartz & Automatic).`,
      }
    }

    if (code === "PAIR1500") {
      if (hasItems && watchCount < 2) {
        return {
          valid: false,
          code,
          discount: 0,
          description: "₹1,500 off on any 2+ watches",
          error: "Add 1 more watch to unlock ₹1,500 OFF (PAIR1500), or use WATCH500 for ₹500 OFF!",
        }
      }
      if (watchSubtotal < 3000) {
        return {
          valid: false,
          code,
          discount: 0,
          description: "₹1,500 off on any 2+ watches",
          error: "Minimum watch total of ₹3,000 required for PAIR1500",
        }
      }
      const discount = Math.max(0, Math.min(1500, subtotal))
      return {
        valid: true,
        code: "PAIR1500",
        discount,
        description: "₹1,500 OFF on 2+ watches (Quartz & Automatic)",
      }
    }

    // WATCH500
    if (watchSubtotal < 1200) {
      return {
        valid: false,
        code,
        discount: 0,
        description: "₹500 off on any watch",
        error: "Minimum watch value of ₹1,200 required for WATCH500",
      }
    }
    const discount = Math.max(0, Math.min(500, subtotal))
    return {
      valid: true,
      code: "WATCH500",
      discount,
      description: "₹500 OFF on any watch (Quartz & Automatic)",
    }
  }

  const rule = GENERAL_PROMO_RULES[code]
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
