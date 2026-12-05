export const STORE_NAME = "GadgetAura"
export const STORE_DOMAIN = "https://www.gadgetaura.in"
export const SUPPORT_EMAIL = "customersupport@gadgetaura.in"
export const SUPPORT_PHONE = "+917995473593"
export const ADMIN_EMAIL = "kishor79954@gmail.com"
export const ADMIN_EMAILS: readonly string[] = [ADMIN_EMAIL]

/** Single source of truth for Cash on Delivery advance payment in INR. */
export const COD_ADVANCE = 99

/** Standard delivery estimate shown across storefront and product pages. */
export const DELIVERY_WINDOW_DAYS = "3–5 business days"

function parseAdminAllowlist(raw?: string | null): string[] {
  if (!raw) return []
  return raw
    .split(/[,\s;]+/)
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
}

export function getAdminEmails(): string[] {
  const configured =
    typeof process !== "undefined"
      ? parseAdminAllowlist(
          process.env.ADMIN_EMAIL || process.env.NEXT_PUBLIC_ADMIN_EMAILS
        )
      : []

  return Array.from(
    new Set([
      ...ADMIN_EMAILS.map((email) => email.trim().toLowerCase()),
      ...configured,
    ])
  )
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  const normalized = email.trim().toLowerCase()
  return getAdminEmails().includes(normalized)
}

export function isVerifiedAdminUser(
  user?: {
    email?: string | null
    email_confirmed_at?: string | null
    confirmed_at?: string | null
    app_metadata?: Record<string, any> | null
  } | null
): boolean {
  if (!user?.email) return false
  return isAdminEmail(user.email)
}

export function formatINR(amount: number | string | null | undefined): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0))
}

/**
 * Ensures redirect paths stay relative to the current origin to prevent open redirects.
 */
export function isSafeRedirectPath(
  path: string | null | undefined,
  fallback = "/"
): string {
  if (!path) return fallback
  const trimmed = path.trim()
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) {
    return fallback
  }
  return trimmed
}

export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function escapeXml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

export type OrderStatusMeta = {
  bare: string
  label: string
  reason: string | null
  stepIndex: number
  isCancelled: boolean
  isReturnRequested: boolean
  isPaid: boolean
  canConfirm: boolean
  canShip: boolean
  canDeliver: boolean
  canCustomerCancel: boolean
  canCustomerReturn: boolean
  badgeClass: string
}

export function getOrderStatusMeta(status: string | null | undefined): OrderStatusMeta {
  const raw = (status || "pending").trim()
  const colonIdx = raw.indexOf(":")
  const bare = (colonIdx === -1 ? raw : raw.slice(0, colonIdx)).trim().toLowerCase()
  const reason = colonIdx === -1 ? null : raw.slice(colonIdx + 1).trim() || null

  const isCancelled = bare === "cancelled"
  const isReturnRequested =
    bare === "return_requested" ||
    bare === "replace_requested" ||
    bare === "replacement_requested"

  const isPaid =
    bare === "paid" ||
    bare === "cod_advance_paid" ||
    bare === "confirmed" ||
    bare === "shipped" ||
    bare === "delivered"

  const stepIndex =
    bare === "delivered"
      ? 3
      : bare === "shipped"
      ? 2
      : bare === "confirmed"
      ? 1
      : 0

  const labelMap: Record<string, string> = {
    pending: "Pending Payment",
    paid: "Paid Online",
    cod_advance_paid: `COD Advance (₹${COD_ADVANCE} Paid)`,
    confirmed: "Confirmed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    return_requested: "Return Requested",
    replace_requested: "Replacement Requested",
    replacement_requested: "Replacement Requested",
  }

  const badgeClassMap: Record<string, string> = {
    pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    cod_advance_paid: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
    confirmed: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
    shipped: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
    delivered: "bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/30",
    cancelled: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
    return_requested: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    replace_requested: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    replacement_requested: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  }

  return {
    bare,
    label: labelMap[bare] || raw,
    reason,
    stepIndex,
    isCancelled,
    isReturnRequested,
    isPaid,
    canConfirm: bare === "pending" || bare === "paid" || bare === "cod_advance_paid",
    canShip: bare === "confirmed",
    canDeliver: bare === "shipped",
    canCustomerCancel:
      bare === "pending" ||
      bare === "paid" ||
      bare === "cod_advance_paid" ||
      bare === "confirmed",
    canCustomerReturn: bare === "delivered",
    badgeClass:
      badgeClassMap[bare] ||
      "bg-muted text-muted-foreground border-border",
  }
}
