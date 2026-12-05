"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabaseClient"
import {
  TrendingUp,
  ShoppingBag,
  CheckCircle,
  Clock,
  IndianRupee,
  Calendar,
  ChevronRight,
  Search,
  Users,
  Download,
  Eye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { formatINR, getOrderStatusMeta } from "@/lib/constants"
import { countUniqueVisitorsFromRows } from "@/lib/analytics"

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  color,
  bgColor,
}: any) {
  return (
    <div className="bg-card border border-border p-6 rounded-2xl hover:border-primary/30 transition-all shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${bgColor} ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div>
        <p className="text-muted-foreground text-sm font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-foreground mt-1 tracking-tight">
          {value}
        </h3>
        <p className="text-xs text-muted-foreground mt-2">{subtitle}</p>
      </div>
    </div>
  )
}

export default function AdminOverview() {
  const [orders, setOrders] = useState<any[]>([])
  const [visitors, setVisitors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  const [timeRange, setTimeRange] = useState("30d")
  const [customStart, setCustomStart] = useState("")
  const [customEnd, setCustomEnd] = useState("")

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    setLoading(true)

    const [{ data: vData }, { data, error }] = await Promise.all([
      supabase
        .from("visitors")
        .select("id, visited_at, path, user_agent")
        .order("visited_at", { ascending: false })
        .limit(2000),
      supabase
        .from("orders")
        .select("id, total_amount, status, created_at, customer_email, Address")
        .order("created_at", { ascending: false }),
    ])

    if (vData) setVisitors(vData)

    if (!error && data) {
      const finalOrders = data.map((order) => {
        let name = order.customer_email || "Anonymous"
        if (order.Address && typeof order.Address === "object" && order.Address.first_name) {
          name = `${order.Address.first_name} ${order.Address.last_name || ""}`.trim()
        }
        return { ...order, customer_name: name }
      })

      setOrders(finalOrders)
    } else if (error) {
      console.error("Dashboard fetchOrders error:", error)
    }
    setLoading(false)
  }

  const filteredOrders = useMemo(() => {
    if (orders.length === 0) return []
    if (timeRange === "all") return orders

    const now = new Date()
    let startTime = new Date()

    if (timeRange === "today") startTime = new Date()
    else if (timeRange === "7d") startTime.setDate(now.getDate() - 7)
    else if (timeRange === "30d") startTime.setDate(now.getDate() - 30)
    else if (timeRange === "custom" && customStart) startTime = new Date(customStart)

    startTime.setHours(0, 0, 0, 0)
    const endTime =
      timeRange === "custom" && customEnd ? new Date(customEnd) : new Date()
    endTime.setHours(23, 59, 59, 999)

    return orders.filter((o) => {
      const orderDate = new Date(o.created_at)
      return orderDate >= startTime && orderDate <= endTime
    })
  }, [orders, timeRange, customStart, customEnd])

  const filteredVisitors = useMemo(() => {
    if (visitors.length === 0) return []
    if (timeRange === "all") return visitors

    const now = new Date()
    let startTime = new Date()

    if (timeRange === "today") startTime = new Date()
    else if (timeRange === "7d") startTime.setDate(now.getDate() - 7)
    else if (timeRange === "30d") startTime.setDate(now.getDate() - 30)
    else if (timeRange === "custom" && customStart) startTime = new Date(customStart)

    startTime.setHours(0, 0, 0, 0)
    const endTime =
      timeRange === "custom" && customEnd ? new Date(customEnd) : new Date()
    endTime.setHours(23, 59, 59, 999)

    return visitors.filter((v) => {
      const visitDate = new Date(v.visited_at)
      return visitDate >= startTime && visitDate <= endTime
    })
  }, [visitors, timeRange, customStart, customEnd])

  const uniqueVisitorCount = useMemo(
    () => countUniqueVisitorsFromRows(filteredVisitors),
    [filteredVisitors]
  )

  // Net verified orders (excludes cancelled & unpaid pending orders)
  const validRevenueOrders = useMemo(
    () =>
      filteredOrders.filter((o) => {
        const meta = getOrderStatusMeta(o.status)
        return !meta.isCancelled && meta.bare !== "pending"
      }),
    [filteredOrders]
  )

  const chartData = useMemo(() => {
    if (validRevenueOrders.length === 0) return []
    const grouped = validRevenueOrders.reduce((acc, order) => {
      const dateKey = new Date(order.created_at).toLocaleDateString("en-CA")
      if (!acc[dateKey]) {
        acc[dateKey] = {
          revenue: 0,
          orders: 0,
          dateObj: new Date(order.created_at),
        }
      }
      acc[dateKey].revenue += Number(order.total_amount || 0)
      acc[dateKey].orders += 1
      return acc
    }, {} as Record<string, any>)

    return Object.entries(grouped)
      .map(([key, val]: any) => ({
        dateStr: key,
        displayDate: val.dateObj.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short",
        }),
        revenue: val.revenue,
        orders: val.orders,
      }))
      .sort((a, b) => new Date(a.dateStr).getTime() - new Date(b.dateStr).getTime())
  }, [validRevenueOrders])

  const busiestDay = useMemo(() => {
    if (chartData.length === 0) return "N/A"
    return [...chartData].sort((a, b) => b.revenue - a.revenue)[0]?.displayDate || "N/A"
  }, [chartData])

  const searchedOrders = useMemo(() => {
    const q = searchTerm.toLowerCase().trim()
    if (!q) return orders
    return orders.filter(
      (o) =>
        o.customer_name?.toLowerCase().includes(q) ||
        o.customer_email?.toLowerCase().includes(q) ||
        o.id.toString().toLowerCase().includes(q)
    )
  }, [orders, searchTerm])

  const statusDistribution = useMemo(() => {
    if (filteredOrders.length === 0) return []
    const counts = filteredOrders.reduce((acc, order) => {
      const label = getOrderStatusMeta(order.status).label
      acc[label] = (acc[label] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredOrders])

  const PIE_COLORS = ["#EAB308", "#22C55E", "#3B82F6", "#EF4444", "#F97316", "#A855F7"]

  const periodRevenue = validRevenueOrders.reduce(
    (sum, o) => sum + Number(o.total_amount || 0),
    0
  )
  const avgOrderValue =
    validRevenueOrders.length > 0 ? periodRevenue / validRevenueOrders.length : 0

  const handleDownloadReport = () => {
    const header = ["Order ID", "Date", "Customer Name", "Email", "Amount (INR)", "Status"]
    const rows = filteredOrders.map((o) => [
      o.id,
      new Date(o.created_at).toISOString(),
      `"${String(o.customer_name || "").replace(/"/g, '""')}"`,
      `"${String(o.customer_email || "").replace(/"/g, '""')}"`,
      o.total_amount || 0,
      `"${String(o.status || "").replace(/"/g, '""')}"`,
    ])
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `gadgetaura-orders-${timeRange}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="p-8 space-y-8 animate-pulse bg-background min-h-screen">
        <div className="h-10 w-48 bg-muted rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-32 bg-muted rounded-2xl" />
          ))}
        </div>
        <div className="h-96 bg-muted rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="bg-background min-h-screen text-foreground p-4 md:p-8 lg:p-10 space-y-6 md:space-y-8 pb-20 max-w-[1600px] mx-auto overflow-x-hidden">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-foreground">
            GadgetAura Dashboard
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Store performance, net revenue, and order activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" size="sm" className="h-10 font-bold gap-2">
            <Link href="/admin/analytics">
              <TrendingUp className="w-4 h-4 text-primary" />
              Real-Time Visitor &amp; CPR Panel
            </Link>
          </Button>
          <div className="flex items-center gap-1.5 bg-card p-1.5 rounded-xl border border-border w-fit">
            {["today", "7d", "30d", "all", "custom"].map((range) => (
              <Button
                key={range}
                variant={timeRange === range ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setTimeRange(range)}
                className="text-xs h-8 px-3 sm:px-4 capitalize font-bold"
              >
                {range === "all" ? "Lifetime" : range}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* CUSTOM DATE PICKER */}
      {timeRange === "custom" && (
        <div className="flex flex-wrap items-center gap-4 bg-card p-5 rounded-xl border border-border w-fit">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">
              Start Date
            </label>
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-background border-border h-10 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">
              End Date
            </label>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-background border-border h-10 text-sm"
            />
          </div>
        </div>
      )}

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
        <StatCard
          title="Net Revenue"
          value={formatINR(periodRevenue)}
          icon={IndianRupee}
          subtitle={`${validRevenueOrders.length} verified orders`}
          color="text-emerald-600 dark:text-emerald-400"
          bgColor="bg-emerald-500/10"
        />
        <StatCard
          title="Total Orders"
          value={filteredOrders.length}
          icon={ShoppingBag}
          subtitle="All orders in period"
          color="text-blue-600 dark:text-blue-400"
          bgColor="bg-blue-500/10"
        />
        <StatCard
          title="Unique Visitors"
          value={uniqueVisitorCount}
          icon={Users}
          subtitle={`${timeRange === "all" ? "Lifetime" : timeRange === "today" ? "Today's" : "Period"} real visitors`}
          color="text-purple-600 dark:text-purple-400"
          bgColor="bg-purple-500/10"
        />
        <StatCard
          title="Delivered"
          value={
            filteredOrders.filter(
              (o) => getOrderStatusMeta(o.status).bare === "delivered"
            ).length
          }
          icon={CheckCircle}
          subtitle="Fulfilled successfully"
          color="text-primary"
          bgColor="bg-primary/10"
        />
        <StatCard
          title="Awaiting Action"
          value={
            filteredOrders.filter((o) => {
              const bare = getOrderStatusMeta(o.status).bare
              return bare === "paid" || bare === "cod_advance_paid" || bare === "pending"
            }).length
          }
          icon={Clock}
          subtitle="Needs confirmation"
          color="text-orange-600 dark:text-orange-400"
          bgColor="bg-orange-500/10"
        />
      </div>

      {/* ANALYTICS SECTION */}
      <div className="grid lg:grid-cols-3 gap-6 md:gap-8 w-full max-w-full">
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-4 md:p-8 shadow-sm overflow-hidden w-full">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-xl flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Net Revenue Trend
            </h3>
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest bg-muted px-3 py-1 rounded-full border border-border">
              {timeRange === "all" ? "Lifetime view" : `Last ${timeRange}`}
            </span>
          </div>

          <div className="h-[250px] md:h-[320px] w-full mt-4 -ml-4 md:ml-0">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EAB308" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#EAB308" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="displayDate"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#6B7280", fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#6B7280", fontSize: 12 }}
                    tickFormatter={(value) => `₹${value.toLocaleString("en-IN")}`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#111827",
                      borderColor: "#374151",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                    itemStyle={{ color: "#EAB308", fontWeight: "bold" }}
                    formatter={(val: number) => [formatINR(val), "Revenue"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#EAB308"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                <Calendar className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm font-medium">No verified sales in this period</p>
              </div>
            )}
          </div>
        </div>

        {/* ORDER DISTRIBUTION PIE CHART */}
        <div className="bg-card border border-border rounded-2xl p-4 md:p-8 flex flex-col shadow-sm">
          <h3 className="font-bold text-lg md:text-xl mb-4 text-center">
            Order Status
          </h3>
          <div className="flex-1 min-h-[250px] w-full relative">
            {statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusDistribution.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#111827",
                      borderColor: "#374151",
                      borderRadius: "8px",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                <p className="text-sm">No orders yet</p>
              </div>
            )}
            {statusDistribution.length > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                <span className="text-2xl font-black">{filteredOrders.length}</span>
                <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">
                  Total
                </span>
              </div>
            )}
          </div>
        </div>

        {/* INSIGHTS PANEL */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl p-4 md:p-8 flex flex-col shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h3 className="font-bold text-lg md:text-xl">Quick Intelligence</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadReport}
              disabled={filteredOrders.length === 0}
              className="text-xs font-bold uppercase tracking-wider w-fit"
            >
              <Download className="w-4 h-4 mr-2" /> Export CSV Report
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
            <div className="p-5 rounded-2xl bg-muted/50 border border-border">
              <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">
                Average Order Value
              </p>
              <p className="text-3xl font-black mt-2 text-foreground">
                {formatINR(avgOrderValue)}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-muted/50 border border-border">
              <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">
                Verified Orders
              </p>
              <div className="flex items-center gap-2 mt-2">
                <p className="text-3xl font-black text-foreground">
                  {validRevenueOrders.length}
                </p>
                <TrendingUp className="w-5 h-5 text-emerald-500" />
              </div>
            </div>

            <div className="bg-blue-500/5 border border-blue-500/15 p-5 rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-blue-500" />
                <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                  Period Summary
                </p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                {validRevenueOrders.length > 0
                  ? `Generated ${formatINR(periodRevenue)} across ${validRevenueOrders.length} verified orders. Busiest day: ${busiestDay}.`
                  : "No verified orders in this timeframe yet."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* RECENT TRANSACTIONS */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden w-full max-w-full">
        <div className="p-4 md:p-8 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="font-bold text-lg md:text-xl">Recent Transactions</h3>
          <div className="relative group w-full sm:w-auto">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by customer or ID..."
              className="bg-background border border-border rounded-full py-2.5 pl-10 pr-4 text-xs focus:border-primary outline-none w-full sm:w-72 transition-all"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground bg-muted/50">
                <th className="px-4 md:px-8 py-3 md:py-4 font-bold">Customer</th>
                <th className="px-4 md:px-8 py-3 md:py-4 font-bold">Date</th>
                <th className="px-4 md:px-8 py-3 md:py-4 font-bold">Amount</th>
                <th className="px-4 md:px-8 py-3 md:py-4 font-bold">Status</th>
                <th className="px-4 md:px-8 py-3 md:py-4 font-bold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {searchedOrders.slice(0, 10).map((order) => {
                const meta = getOrderStatusMeta(order.status)
                return (
                  <tr
                    key={order.id}
                    className="border-b border-border hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-4 md:px-8 py-4 min-w-[150px]">
                      <p className="font-bold text-foreground">
                        {order.customer_name || "Anonymous"}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-mono uppercase">
                        #{order.id.toString().slice(0, 8)}
                      </p>
                    </td>
                    <td className="px-4 md:px-8 py-4 text-muted-foreground font-medium whitespace-nowrap">
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 md:px-8 py-4 font-bold text-foreground whitespace-nowrap">
                      {formatINR(order.total_amount)}
                    </td>
                    <td className="px-4 md:px-8 py-4 min-w-[140px]">
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 md:px-8 py-4 text-right">
                      <Button asChild size="sm" variant="ghost">
                        <Link href="/admin/orders">
                          <Eye className="w-4 h-4 mr-1" /> Manage
                        </Link>
                      </Button>
                    </td>
                  </tr>
                )
              })}
              {searchedOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center py-20 text-muted-foreground italic"
                  >
                    No transactions found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 text-center bg-muted/40">
          <Button
            asChild
            variant="ghost"
            className="text-xs text-muted-foreground font-bold tracking-widest uppercase hover:text-foreground group"
          >
            <Link href="/admin/orders">
              Explore All Transactions{" "}
              <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
