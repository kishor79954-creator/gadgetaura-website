"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabaseClient"
import {
  Activity,
  ArrowUpRight,
  Clock,
  Eye,
  IndianRupee,
  MousePointerClick,
  Pause,
  Play,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
  Watch,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/constants"

type TimePreset = "today" | "yesterday" | "7d" | "30d" | "all" | "custom"

type AnalyticsResponse = {
  generatedAt: string
  range: { startIso: string; endIso: string }
  summary: {
    liveVisitorsNow: number
    uniqueVisitors: number
    pageVisits: number
    watchClicks: number
    uniqueWatchClickers: number
    watchDetailViews: number
    uniqueWatchViewers: number
    uniqueWatchEngaged: number
    allProductViews: number
    cartAdds: number
    uniqueCartUsers: number
    checkoutStarts: number
    uniqueCheckoutUsers: number
    confirmedOrders: number
    submittedOrders: number
    revenue: number
    watchCtrPct: number
    clickToCartPct: number
    clickToPurchasePct: number
    visitorToOrderPct: number
  }
  timeline: Array<{
    label: string
    uniqueVisitors: number
    watchViews: number
    clicks: number
    orders: number
  }>
  topWatches: Array<{
    productId: string
    name: string
    clicks: number
    views: number
    cartAdds: number
    uniqueViewers: number
  }>
  recentActivity: Array<{
    id: string
    type: string
    visitorTag: string
    deviceLabel?: string
    productName: string | null
    productId: string | null
    targetPath: string
    isWatch: boolean
    visitedAt: string
  }>
}

function getDateWindow(
  preset: TimePreset,
  customStart: string,
  customEnd: string
): { startIso: string; endIso: string; label: string } {
  const now = new Date()
  const istToday = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })

  if (preset === "today") {
    return {
      startIso: new Date(`${istToday}T00:00:00+05:30`).toISOString(),
      endIso: now.toISOString(),
      label: `Today (${istToday})`,
    }
  }

  if (preset === "yesterday") {
    const todayStartMs = Date.parse(`${istToday}T00:00:00+05:30`)
    const yStart = new Date(todayStartMs - 24 * 60 * 60 * 1000)
    const yEnd = new Date(todayStartMs - 1)
    return {
      startIso: yStart.toISOString(),
      endIso: yEnd.toISOString(),
      label: "Yesterday",
    }
  }

  if (preset === "7d") {
    const d = new Date(Date.parse(`${istToday}T00:00:00+05:30`) - 6 * 24 * 60 * 60 * 1000)
    return {
      startIso: d.toISOString(),
      endIso: now.toISOString(),
      label: "Last 7 Days",
    }
  }

  if (preset === "30d") {
    const d = new Date(Date.parse(`${istToday}T00:00:00+05:30`) - 29 * 24 * 60 * 60 * 1000)
    return {
      startIso: d.toISOString(),
      endIso: now.toISOString(),
      label: "Last 30 Days",
    }
  }

  if (preset === "all") {
    return {
      startIso: "2024-01-01T00:00:00.000Z",
      endIso: now.toISOString(),
      label: "All Time",
    }
  }

  const startStr = customStart || istToday
  const endStr = customEnd || istToday
  return {
    startIso: new Date(`${startStr}T00:00:00+05:30`).toISOString(),
    endIso: new Date(`${endStr}T23:59:59+05:30`).toISOString(),
    label: `${startStr} to ${endStr}`,
  }
}

function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000))
  if (diffSec < 60) return `${diffSec}s ago`
  const min = Math.floor(diffSec / 60)
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

export default function AdminAnalyticsPage() {
  const [preset, setPreset] = useState<TimePreset>("today")
  const [customStart, setCustomStart] = useState("")
  const [customEnd, setCustomEnd] = useState("")
  const [liveEnabled, setLiveEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<AnalyticsResponse | null>(null)
  const [adSpendInput, setAdSpendInput] = useState("0")

  // Load persisted ad spend for active preset so admin does not re-type it
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`ga_ad_spend_${preset}`)
      setAdSpendInput(saved ?? "0")
    } catch {}
  }, [preset])

  const handleAdSpendChange = (val: string) => {
    setAdSpendInput(val)
    try {
      localStorage.setItem(`ga_ad_spend_${preset}`, val)
    } catch {}
  }

  const windowInfo = useMemo(
    () => getDateWindow(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  )

  const loadAnalytics = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true)
      else setLoading(true)
      setError(null)

      try {
        const qs = new URLSearchParams({
          start: windowInfo.startIso,
          end: windowInfo.endIso,
        })
        const res = await fetch(`/api/admin/analytics?${qs.toString()}`, {
          cache: "no-store",
        })
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.error || "Could not load analytics")
        }
        setData(json as AnalyticsResponse)
      } catch (err: any) {
        setError(err?.message || "Analytics load error")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [windowInfo.startIso, windowInfo.endIso]
  )

  useEffect(() => {
    loadAnalytics(false)
  }, [loadAnalytics])

  useEffect(() => {
    if (!liveEnabled) return

    let refreshTimeout: ReturnType<typeof setTimeout> | null = null
    const triggerDebouncedRefresh = () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      refreshTimeout = setTimeout(() => {
        if (document.visibilityState === "visible") {
          loadAnalytics(true)
        }
      }, 400)
    }

    const channel = supabase
      .channel("admin-realtime-visitors-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitors" },
        triggerDebouncedRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        triggerDebouncedRefresh
      )
      .subscribe()

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAnalytics(true)
      }
    }, 10000)

    return () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      clearInterval(timer)
      supabase.removeChannel(channel)
    }
  }, [liveEnabled, loadAnalytics])

  const adSpend = Math.max(0, Number(adSpendInput) || 0)
  const s = data?.summary

  const costPerOrder =
    s && adSpend > 0 && s.confirmedOrders > 0 ? adSpend / s.confirmedOrders : null
  const costPerWatchView =
    s && adSpend > 0 && s.watchDetailViews > 0 ? adSpend / s.watchDetailViews : null
  const costPerCartAdd =
    s && adSpend > 0 && s.cartAdds > 0 ? adSpend / s.cartAdds : null
  const costPerVisitor =
    s && adSpend > 0 && s.uniqueVisitors > 0 ? adSpend / s.uniqueVisitors : null
  const roas = s && adSpend > 0 ? s.revenue / adSpend : null

  return (
    <div className="bg-background min-h-screen text-foreground p-4 md:p-8 lg:p-10 space-y-6 pb-20 max-w-[1600px] mx-auto overflow-x-hidden">
      {/* HEADER + REAL-TIME CONTROLS */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
              Real-Time Analytics & CPR
            </h1>
            <Badge
              variant="outline"
              className={`gap-1.5 text-xs ${
                liveEnabled
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-border text-muted-foreground"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveEnabled ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"
                }`}
              />
              {liveEnabled ? "Real-Time Live" : "Paused"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            100% real-time unique visitors, watch views, clicks & ad CPR for{" "}
            <strong className="text-foreground">{windowInfo.label}</strong>
            {data?.generatedAt && (
              <span className="ml-2 text-xs">
                · Updated{" "}
                {new Date(data.generatedAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-card p-1 rounded-xl border border-border">
            {(
              [
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "7d", label: "7 Days" },
                { id: "30d", label: "30 Days" },
                { id: "all", label: "All Time" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                variant={preset === opt.id ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setPreset(opt.id)}
                className="text-xs h-8 px-3 font-semibold"
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLiveEnabled((v) => !v)}
            className="gap-1.5 h-9"
          >
            {liveEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {liveEnabled ? "Pause" : "Resume"}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={refreshing}
            onClick={() => loadAnalytics(true)}
            className="gap-1.5 h-9"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-end gap-4 bg-card p-4 rounded-2xl border border-border w-fit">
          <div className="space-y-1">
            <label className="text-[11px] uppercase font-bold text-muted-foreground">
              Start Date
            </label>
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] uppercase font-bold text-muted-foreground">
              End Date
            </label>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      {loading && !s ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-muted" />
          ))}
        </div>
      ) : (
        s && (
          <>
            {/* ROW 1: REAL-TIME VISITOR & WATCH VIEW KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Activity className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Active Last 5m
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-medium">
                  Live Visitors Right Now
                </p>
                <p className="text-3xl font-bold mt-1">{s.liveVisitorsNow}</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Deduplicated human sessions (bots excluded)
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Users className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {s.pageVisits} page hits
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-medium">
                  Unique Visitors ({windowInfo.label})
                </p>
                <p className="text-3xl font-bold mt-1">{s.uniqueVisitors}</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  1 visitor visiting multiple pages = 1 count
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <Watch className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {s.watchCtrPct}% Watch CTR
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-medium">
                  People Who Viewed / Clicked Watches
                </p>
                <p className="text-3xl font-bold mt-1">{s.uniqueWatchEngaged}</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {s.watchDetailViews} watch page views · {s.watchClicks} card clicks
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    <ShoppingCart className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {s.clickToCartPct}% Watch → Cart
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-medium">
                  Add to Cart / Checkout / Orders
                </p>
                <p className="text-3xl font-bold mt-1">
                  {s.cartAdds} <span className="text-sm font-medium text-muted-foreground">adds</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {s.checkoutStarts} checkouts · {s.confirmedOrders} paid/confirmed orders
                </p>
              </div>
            </div>

            {/* ROW 2: CPR (COST PER RESULT) & CONVERSION FUNNEL */}
            <div className="bg-card border border-border rounded-2xl p-5 md:p-6 shadow-sm space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-primary" />
                    CPR (Cost Per Result) & Funnel Efficiency
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Enter your Instagram/Meta ad spend for this timeline to compute true CPR against live store results.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="ad-spend-input"
                    className="text-xs font-semibold text-muted-foreground whitespace-nowrap"
                  >
                    Ad Spend (₹):
                  </label>
                  <Input
                    id="ad-spend-input"
                    type="number"
                    min="0"
                    value={adSpendInput}
                    onChange={(e) => handleAdSpendChange(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-32 h-9 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-xl bg-muted/40 border border-border p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    CPR (Cost / Order)
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {adSpend <= 0
                      ? "₹0 spend"
                      : costPerOrder !== null
                      ? formatINR(Math.round(costPerOrder))
                      : "0 orders yet"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {s.confirmedOrders} confirmed orders ({s.submittedOrders} submitted)
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 border border-border p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    Cost / Watch View
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {adSpend <= 0
                      ? "—"
                      : costPerWatchView !== null
                      ? formatINR(Math.round(costPerWatchView))
                      : "No views"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {s.watchDetailViews} watch detail views
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 border border-border p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    Cost / Add to Cart
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {adSpend <= 0
                      ? "—"
                      : costPerCartAdd !== null
                      ? formatINR(Math.round(costPerCartAdd))
                      : "No cart adds"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {s.cartAdds} cart additions ({s.uniqueCartUsers} shoppers)
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 border border-border p-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    Cost / Unique Visitor
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {adSpend <= 0
                      ? "—"
                      : costPerVisitor !== null
                      ? formatINR(Math.round(costPerVisitor))
                      : "0 visitors"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Click-to-Purchase Rate: {s.clickToPurchasePct}%
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 border border-border p-4 col-span-2 lg:col-span-1">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    Revenue & ROAS
                  </p>
                  <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                    {formatINR(s.revenue)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {roas !== null ? `${roas.toFixed(2)}x ROAS` : `Store CVR: ${s.visitorToOrderPct}%`}
                  </p>
                </div>
              </div>
            </div>

            {/* ROW 3: TRAFFIC TIMELINE CHART */}
            <div className="bg-card border border-border rounded-2xl p-5 md:p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Visitors & Watch Views Timeline
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Hourly breakdown (for Today/Yesterday) or Daily breakdown (7d/30d)
                  </p>
                </div>
              </div>

              {data.timeline.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-sm text-muted-foreground">
                  No real-time visitor events recorded in this timeline yet.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Area
                        type="monotone"
                        dataKey="uniqueVisitors"
                        name="Unique Visitors"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="watchViews"
                        name="Watch Views"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.15}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* ROW 4: TOP VIEWED WATCHES + LIVE VISITOR STREAM */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Top Watched Watches */}
              <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-5 md:p-6 shadow-sm">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                  <Eye className="w-5 h-5 text-primary" />
                  Most Viewed & Clicked Watches
                </h2>
                <p className="text-xs text-muted-foreground mb-4">
                  Real customer clicks & detail page opens ranked by interest
                </p>

                {data.topWatches.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No watch clicks or detail views tracked in this timeframe yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                          <th className="pb-2.5 font-semibold">Watch</th>
                          <th className="pb-2.5 font-semibold text-right">Clicks</th>
                          <th className="pb-2.5 font-semibold text-right">Views</th>
                          <th className="pb-2.5 font-semibold text-right">People</th>
                          <th className="pb-2.5 font-semibold text-right">Cart</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {data.topWatches.map((w) => (
                          <tr key={w.productId} className="hover:bg-muted/30">
                            <td className="py-2.5 pr-3">
                              <Link
                                href={`/products/detail/${w.productId}`}
                                className="font-medium hover:text-primary inline-flex items-center gap-1"
                              >
                                <span className="line-clamp-1">{w.name}</span>
                                <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
                              </Link>
                            </td>
                            <td className="py-2.5 text-right tabular-nums">{w.clicks}</td>
                            <td className="py-2.5 text-right tabular-nums font-semibold">
                              {w.views}
                            </td>
                            <td className="py-2.5 text-right tabular-nums">
                              {w.uniqueViewers}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                              {w.cartAdds}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Real-Time Stream */}
              <div className="lg:col-span-5 bg-card border border-border rounded-2xl p-5 md:p-6 shadow-sm">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                  <MousePointerClick className="w-5 h-5 text-primary" />
                  Live Customer Activity
                </h2>
                <p className="text-xs text-muted-foreground mb-4">
                  Latest real-time human actions across the storefront
                </p>

                {data.recentActivity.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    Waiting for customer activity in this timeframe.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {data.recentActivity.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-xl border border-border/70 bg-muted/20 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground font-semibold">
                              Visitor #{ev.visitorTag}
                            </span>
                            {ev.deviceLabel && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                                {ev.deviceLabel}
                              </span>
                            )}
                            <span className="font-semibold capitalize text-foreground">
                              {ev.type === "visit"
                                ? "Visited"
                                : ev.type === "click"
                                ? "Clicked"
                                : ev.type === "view"
                                ? "Viewed"
                                : ev.type === "cart"
                                ? "Added to Cart"
                                : "Started Checkout"}
                            </span>
                          </div>
                          <p className="text-muted-foreground truncate">
                            {ev.productName || ev.targetPath}
                          </p>
                        </div>
                        <span className="inline-flex flex-col items-end text-[10px] text-muted-foreground shrink-0 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                            <Clock className="w-3 h-3" />
                            {formatTimeAgo(ev.visitedAt)}
                          </span>
                          <span>
                            {new Date(ev.visitedAt).toLocaleTimeString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
