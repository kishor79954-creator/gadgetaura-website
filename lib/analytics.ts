export type AnalyticsEventType = "visit" | "click" | "view" | "cart" | "checkout"

export type AnalyticsPayload = {
  type: AnalyticsEventType
  visitorId?: string
  path?: string
  productId?: string
  productName?: string
  isWatch?: boolean
  amount?: number
}

const BOT_UA_PATTERN =
  /bot|crawl|spider|vercel-screenshot|headlesschrome|antigravity|playwright|puppeteer|webdriver|selenium|cypress|phantomjs|lighthouse|pagespeed|pingdom|uptimerobot|curl\/|wget\/|python-requests|facebookexternalhit|slurp|bingpreview|bytespider|semrush|ahrefs|screaming frog|gtmetrix|petalbot|yandex|^http/i

const SCANNER_OR_ASSET_PATH_PATTERN =
  /^\/(wp-|xmlrpc|cgi-bin|\.env|\.git)|(\.(jpg|jpeg|png|webp|gif|svg|ico|mp4|webm|css|js|map|json|xml|txt)(\?.*)?$)/i

const VISITOR_STORAGE_KEY = "gadgetaura_visitor_id"

export function isBotUserAgent(ua?: string | null): boolean {
  if (!ua) return true
  const trimmed = ua.trim()
  if (!trimmed || trimmed === "Anonymous") return true
  return BOT_UA_PATTERN.test(trimmed)
}

export function isTrackableStorefrontPath(path?: string | null): boolean {
  if (!path) return false
  if (path.startsWith("/admin") || path.startsWith("/api")) return false
  if (SCANNER_OR_ASSET_PATH_PATTERN.test(path)) return false
  return true
}

export function formatDeviceLabel(ua?: string | null): string {
  if (!ua) return "Unknown Device"
  const device = /iphone/i.test(ua)
    ? "iPhone"
    : /ipad/i.test(ua)
    ? "iPad"
    : /android/i.test(ua)
    ? "Android"
    : /macintosh|mac os/i.test(ua)
    ? "Mac"
    : /windows/i.test(ua)
    ? "Windows"
    : "Mobile/Web"

  const browser = /edg/i.test(ua)
    ? "Edge"
    : /opr|opera/i.test(ua)
    ? "Opera"
    : /chrome|crios/i.test(ua)
    ? "Chrome"
    : /firefox|fxios/i.test(ua)
    ? "Firefox"
    : /safari/i.test(ua)
    ? "Safari"
    : "Browser"

  return `${device} • ${browser}`
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return ""
  try {
    let existing = localStorage.getItem(VISITOR_STORAGE_KEY)
    if (!existing) {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)gadgetaura_visitor_id=([^;]+)/)
      if (cookieMatch?.[1]) existing = decodeURIComponent(cookieMatch[1])
    }
    if (!existing || existing.length < 8) {
      existing = crypto.randomUUID()
    }
    localStorage.setItem(VISITOR_STORAGE_KEY, existing)
    document.cookie = `gadgetaura_visitor_id=${encodeURIComponent(
      existing
    )}; path=/; max-age=31536000; SameSite=Lax`
    return existing
  } catch {
    return ""
  }
}

export function trackStorefrontEvent(payload: AnalyticsPayload) {
  if (typeof window === "undefined") return
  if (typeof navigator !== "undefined") {
    if (navigator.webdriver || isBotUserAgent(navigator.userAgent)) return
  }
  const currentPath = payload.path || window.location.pathname
  if (!isTrackableStorefrontPath(currentPath)) return

  const visitorId = payload.visitorId || getOrCreateVisitorId()
  if (!visitorId) return

  const body = JSON.stringify({
    ...payload,
    visitorId,
    path: currentPath,
  })

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" })
      if (navigator.sendBeacon("/api/visitors", blob)) return
    }
    fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch {}
}

export function encodeAnalyticsPath(payload: {
  type: AnalyticsEventType
  visitorId: string
  path?: string
  productId?: string
  productName?: string
  isWatch?: boolean
  amount?: number
}): string {
  const params = new URLSearchParams()
  params.set("vid", payload.visitorId.slice(0, 48))

  if (payload.type === "visit") {
    params.set("to", (payload.path || "/").slice(0, 120))
    return `/_ev/visit?${params.toString()}`
  }

  if (payload.productId) params.set("pid", payload.productId.slice(0, 80))
  if (payload.isWatch !== undefined) params.set("cat", payload.isWatch ? "watches" : "other")
  if (payload.productName) params.set("name", payload.productName.slice(0, 90))
  if (payload.amount !== undefined && Number.isFinite(payload.amount)) {
    params.set("amt", String(Math.round(payload.amount)))
  }

  return `/_ev/${payload.type}?${params.toString()}`
}

export type ParsedAnalyticsRow = {
  id: string
  visitedAt: string
  timestampMs: number
  type: AnalyticsEventType
  visitorKey: string
  targetPath: string
  productId: string | null
  productName: string | null
  isWatch: boolean
  userAgent: string
}

function getLocalDayKey(ms: number): string {
  return new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
}

export function parseAnalyticsRow(row: {
  id: string
  visited_at: string
  path?: string | null
  user_agent?: string | null
}): ParsedAnalyticsRow | null {
  const rawPath = (row.path || "").trim()
  const ua = row.user_agent || ""
  if (!rawPath || !isTrackableStorefrontPath(rawPath) || isBotUserAgent(ua)) {
    return null
  }

  const ts = Date.parse(row.visited_at)
  if (!Number.isFinite(ts)) return null

  if (rawPath.startsWith("/_ev/")) {
    const qIdx = rawPath.indexOf("?")
    const actionPart = (qIdx >= 0 ? rawPath.slice(5, qIdx) : rawPath.slice(5)) as AnalyticsEventType
    const params = new URLSearchParams(qIdx >= 0 ? rawPath.slice(qIdx + 1) : "")
    const vid = params.get("vid")
    if (!vid) return null
    const validType: AnalyticsEventType =
      actionPart === "click" ||
      actionPart === "view" ||
      actionPart === "cart" ||
      actionPart === "checkout"
        ? actionPart
        : "visit"

    return {
      id: row.id,
      visitedAt: row.visited_at,
      timestampMs: ts,
      type: validType,
      visitorKey: vid,
      targetPath: params.get("to") || "/",
      productId: params.get("pid") || null,
      productName: params.get("name") || null,
      isWatch: params.get("cat") === "watches",
      userAgent: ua,
    }
  }

  // Legacy visitor row (before structured event tracking)
  const dayKey = getLocalDayKey(ts)
  const legacyProductMatch = rawPath.match(/^\/products\/detail\/([^/?#]+)/)
  const isWatchPath =
    rawPath.includes("category=watches") ||
    rawPath.startsWith("/products/watches") ||
    Boolean(legacyProductMatch?.[1]?.includes("watch") || legacyProductMatch?.[1]?.startsWith("preview-"))

  return {
    id: row.id,
    visitedAt: row.visited_at,
    timestampMs: ts,
    type: legacyProductMatch ? "view" : "visit",
    visitorKey: `legacy:${dayKey}:${ua.slice(0, 60)}`,
    targetPath: rawPath,
    productId: legacyProductMatch?.[1] || null,
    productName: legacyProductMatch?.[1] || null,
    isWatch: isWatchPath,
    userAgent: ua,
  }
}

export function countUniqueVisitorsFromRows(
  rows: Array<{ id: string; visited_at: string; path?: string | null; user_agent?: string | null }>
): number {
  const unique = new Set<string>()
  for (const row of rows) {
    const parsed = parseAnalyticsRow(row)
    if (parsed) unique.add(parsed.visitorKey)
  }
  return unique.size
}
