import { NextResponse } from "next/server"
import { isVerifiedAdminUser, getOrderStatusMeta } from "@/lib/constants"
import {
  formatDeviceLabel,
  parseAnalyticsRow,
  type ParsedAnalyticsRow,
} from "@/lib/analytics"
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabaseServer"

export const dynamic = "force-dynamic"

const IST_TZ = "Asia/Kolkata"

async function fetchVisitorsInRange(
  client: any,
  startIso: string,
  endIso: string
): Promise<any[]> {
  const allRows: any[] = []
  const pageSize = 1000
  const maxPages = 6

  for (let page = 0; page < maxPages; page++) {
    const from = page * pageSize
    const to = from + pageSize - 1
    const { data, error } = await client
      .from("visitors")
      .select("id, visited_at, path, user_agent")
      .gte("visited_at", startIso)
      .lte("visited_at", endIso)
      .order("visited_at", { ascending: false })
      .range(from, to)

    if (error || !data || data.length === 0) break
    allRows.push(...data)
    if (data.length < pageSize) break
  }

  return allRows
}

export async function GET(req: Request) {
  try {
    const ssrClient = await createSupabaseServerClient()
    const {
      data: { user },
      error: authError,
    } = await ssrClient.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!isVerifiedAdminUser(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const url = new URL(req.url)
    const now = new Date()
    const nowMs = now.getTime()

    const defaultStart = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString()
    const startParam = url.searchParams.get("start")
    const endParam = url.searchParams.get("end")

    const startDate = startParam && !Number.isNaN(Date.parse(startParam))
      ? new Date(startParam)
      : new Date(defaultStart)
    const endDate = endParam && !Number.isNaN(Date.parse(endParam))
      ? new Date(endParam)
      : now

    const startIso = startDate.toISOString()
    const endIso = endDate.toISOString()
    const startMs = startDate.getTime()
    const endMs = endDate.getTime()
    const isHourly = endMs - startMs <= 48 * 60 * 60 * 1000

    const dbClient = createSupabaseAdminClient() || ssrClient
    const liveSinceIso = new Date(nowMs - 5 * 60 * 1000).toISOString()

    const [rangeRows, liveRows, ordersRes] = await Promise.all([
      fetchVisitorsInRange(dbClient, startIso, endIso),
      fetchVisitorsInRange(dbClient, liveSinceIso, now.toISOString()),
      dbClient
        .from("orders")
        .select("id, total_amount, status, created_at")
        .gte("created_at", startIso)
        .lte("created_at", endIso)
        .order("created_at", { ascending: false }),
    ])

    const parsedLive = liveRows
      .map(parseAnalyticsRow)
      .filter((r): r is ParsedAnalyticsRow => r !== null)
    const liveVisitorsSet = new Set<string>(parsedLive.map((r) => r.visitorKey))

    const parsedRange = rangeRows
      .map(parseAnalyticsRow)
      .filter((r): r is ParsedAnalyticsRow => r !== null)

    const uniqueVisitorsSet = new Set<string>()
    const watchClickUsersSet = new Set<string>()
    const watchViewUsersSet = new Set<string>()
    const watchEngagedUsersSet = new Set<string>()
    const cartUsersSet = new Set<string>()
    const checkoutUsersSet = new Set<string>()

    let pageVisits = 0
    let watchClicks = 0
    let watchDetailViews = 0
    let allProductViews = 0
    let cartAdds = 0
    let checkoutStarts = 0

    const watchLeaderboard = new Map<
      string,
      {
        productId: string
        name: string
        clicks: number
        views: number
        cartAdds: number
        viewers: Set<string>
      }
    >()

    const timelineMap = new Map<
      string,
      {
        sortKey: number
        label: string
        visitors: Set<string>
        watchViews: number
        clicks: number
        orders: number
      }
    >()

    const getBucket = (tsMs: number) => {
      if (isHourly) {
        const d = new Date(tsMs)
        const istHourStr = d.toLocaleString("en-IN", {
          timeZone: IST_TZ,
          hour: "2-digit",
          hour12: true,
        })
        const istDayStr = d.toLocaleDateString("en-CA", { timeZone: IST_TZ })
        const istHour24 = Number(
          d.toLocaleString("en-GB", {
            timeZone: IST_TZ,
            hour: "2-digit",
            hour12: false,
          })
        )
        const key = `${istDayStr}-${String(istHour24).padStart(2, "0")}`
        const hourEpoch = Math.floor(tsMs / (60 * 60 * 1000)) * (60 * 60 * 1000)
        return { key, sortKey: hourEpoch, label: istHourStr }
      }

      const d = new Date(tsMs)
      const dayKey = d.toLocaleDateString("en-CA", { timeZone: IST_TZ })
      const label = d.toLocaleDateString("en-IN", {
        timeZone: IST_TZ,
        day: "numeric",
        month: "short",
      })
      const dayEpoch = Date.parse(`${dayKey}T00:00:00+05:30`) || tsMs
      return { key: dayKey, sortKey: dayEpoch, label }
    }

    for (const ev of parsedRange) {
      uniqueVisitorsSet.add(ev.visitorKey)

      const bucket = getBucket(ev.timestampMs)
      if (!timelineMap.has(bucket.key)) {
        timelineMap.set(bucket.key, {
          sortKey: bucket.sortKey,
          label: bucket.label,
          visitors: new Set(),
          watchViews: 0,
          clicks: 0,
          orders: 0,
        })
      }
      const b = timelineMap.get(bucket.key)!
      b.visitors.add(ev.visitorKey)

      if (ev.type === "visit") {
        pageVisits += 1
        if (ev.isWatch) {
          watchEngagedUsersSet.add(ev.visitorKey)
        }
      } else if (ev.type === "click") {
        if (ev.isWatch) {
          watchClicks += 1
          watchClickUsersSet.add(ev.visitorKey)
          watchEngagedUsersSet.add(ev.visitorKey)
          b.clicks += 1
        }
      } else if (ev.type === "view") {
        allProductViews += 1
        if (ev.isWatch) {
          watchDetailViews += 1
          watchViewUsersSet.add(ev.visitorKey)
          watchEngagedUsersSet.add(ev.visitorKey)
          b.watchViews += 1
        }
      } else if (ev.type === "cart") {
        cartAdds += 1
        cartUsersSet.add(ev.visitorKey)
        if (ev.isWatch) watchEngagedUsersSet.add(ev.visitorKey)
      } else if (ev.type === "checkout") {
        checkoutStarts += 1
        checkoutUsersSet.add(ev.visitorKey)
      }

      if (
        ev.isWatch &&
        ev.productId &&
        (ev.type === "click" || ev.type === "view" || ev.type === "cart")
      ) {
        const entry = watchLeaderboard.get(ev.productId) || {
          productId: ev.productId,
          name: ev.productName || ev.productId,
          clicks: 0,
          views: 0,
          cartAdds: 0,
          viewers: new Set<string>(),
        }
        if (ev.productName && entry.name === ev.productId) {
          entry.name = ev.productName
        }
        if (ev.type === "click") entry.clicks += 1
        if (ev.type === "view") entry.views += 1
        if (ev.type === "cart") entry.cartAdds += 1
        entry.viewers.add(ev.visitorKey)
        watchLeaderboard.set(ev.productId, entry)
      }
    }

    const allOrders = ordersRes.data || []
    const validOrders = allOrders.filter((o: any) => {
      const meta = getOrderStatusMeta(o.status)
      return !meta.isCancelled && meta.bare !== "pending"
    })
    const nonCancelledOrders = allOrders.filter(
      (o: any) => !getOrderStatusMeta(o.status).isCancelled
    )

    const revenue = validOrders.reduce(
      (sum: number, o: any) => sum + Number(o.total_amount || 0),
      0
    )

    for (const o of validOrders) {
      const oMs = Date.parse(o.created_at)
      if (!Number.isFinite(oMs)) continue
      const bucket = getBucket(oMs)
      if (!timelineMap.has(bucket.key)) {
        timelineMap.set(bucket.key, {
          sortKey: bucket.sortKey,
          label: bucket.label,
          visitors: new Set(),
          watchViews: 0,
          clicks: 0,
          orders: 0,
        })
      }
      timelineMap.get(bucket.key)!.orders += 1
    }

    const uniqueVisitors = uniqueVisitorsSet.size
    const uniqueWatchEngaged = watchEngagedUsersSet.size
    const uniqueWatchViewers = watchViewUsersSet.size
    const uniqueWatchClickers = watchClickUsersSet.size
    const uniqueCartUsers = cartUsersSet.size
    const uniqueCheckoutUsers = checkoutUsersSet.size
    const confirmedOrdersCount = validOrders.length

    const watchCtrPct =
      uniqueVisitors > 0 ? Number(((uniqueWatchEngaged / uniqueVisitors) * 100).toFixed(1)) : 0
    const clickToCartPct =
      uniqueWatchEngaged > 0
        ? Number(((uniqueCartUsers / uniqueWatchEngaged) * 100).toFixed(1))
        : 0
    const clickToPurchasePct =
      uniqueWatchEngaged > 0
        ? Number(((confirmedOrdersCount / uniqueWatchEngaged) * 100).toFixed(1))
        : 0
    const visitorToOrderPct =
      uniqueVisitors > 0
        ? Number(((confirmedOrdersCount / uniqueVisitors) * 100).toFixed(1))
        : 0

    const timeline = Array.from(timelineMap.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .map((item) => ({
        label: item.label,
        uniqueVisitors: item.visitors.size,
        watchViews: item.watchViews,
        clicks: item.clicks,
        orders: item.orders,
      }))

    const topWatches = Array.from(watchLeaderboard.values())
      .map((item) => ({
        productId: item.productId,
        name: item.name,
        clicks: item.clicks,
        views: item.views,
        cartAdds: item.cartAdds,
        uniqueViewers: item.viewers.size,
      }))
      .sort((a, b) => b.views + b.clicks - (a.views + a.clicks))
      .slice(0, 20)

    const recentActivity = parsedLive
      .concat(parsedRange.filter((r) => r.timestampMs < nowMs - 5 * 60 * 1000))
      .slice(0, 25)
      .map((ev) => ({
        id: ev.id,
        type: ev.type,
        visitorTag: ev.visitorKey.startsWith("legacy:")
          ? "Legacy"
          : ev.visitorKey.slice(0, 6).toUpperCase(),
        deviceLabel: formatDeviceLabel(ev.userAgent),
        productName: ev.productName,
        productId: ev.productId,
        targetPath: ev.targetPath,
        isWatch: ev.isWatch,
        visitedAt: ev.visitedAt,
      }))

    return NextResponse.json(
      {
        generatedAt: now.toISOString(),
        range: { startIso, endIso },
        summary: {
          liveVisitorsNow: liveVisitorsSet.size,
          uniqueVisitors,
          pageVisits,
          watchClicks,
          uniqueWatchClickers,
          watchDetailViews,
          uniqueWatchViewers,
          uniqueWatchEngaged,
          allProductViews,
          cartAdds,
          uniqueCartUsers,
          checkoutStarts,
          uniqueCheckoutUsers,
          confirmedOrders: confirmedOrdersCount,
          submittedOrders: nonCancelledOrders.length,
          revenue,
          watchCtrPct,
          clickToCartPct,
          clickToPurchasePct,
          visitorToOrderPct,
        },
        timeline,
        topWatches,
        recentActivity,
      },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Analytics query failed" },
      { status: 500 }
    )
  }
}
