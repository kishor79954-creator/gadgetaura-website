"use client"

import { useEffect, useState, useMemo } from "react"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Eye,
  Truck,
  CheckCircle,
  PackageCheck,
  X,
  Mail,
  Phone,
  MapPin,
  Trash2,
  RefreshCw,
  Search,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { COD_ADVANCE, formatINR, getOrderStatusMeta } from "@/lib/constants"
import { calculatePaymentAmounts } from "@/lib/pricing"
import { toast } from "sonner"

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [statusFilter, setStatusFilter] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")

  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null)
  const [trackingUrl, setTrackingUrl] = useState("")

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    setLoading(true)

    const { data: ordersData, error: ordersError } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })

    if (ordersError) {
      toast.error("Error fetching orders: " + ordersError.message)
      setLoading(false)
      return
    }

    setOrders(ordersData || [])
    setLoading(false)
  }

  const updateStatus = async (id: string, newStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", id)

    if (error) {
      toast.error("Failed to update order: " + error.message)
    } else {
      toast.success(`Order updated to ${newStatus}`)
      fetchOrders()
    }
  }

  const handleDeleteOrder = async (id: string) => {
    const ok = window.confirm("Delete this order permanently? This cannot be undone.")
    if (!ok) return

    const { error } = await supabase.from("orders").delete().eq("id", id)
    if (error) {
      toast.error("Failed to delete order: " + error.message)
    } else {
      toast.success("Order deleted")
      if (selectedOrder?.id === id) setSelectedOrder(null)
      fetchOrders()
    }
  }

  const handleShipOrder = async () => {
    if (!shippingOrderId) return
    if (!trackingUrl.trim()) {
      toast.error("Please enter a tracking URL")
      return
    }

    const { error } = await supabase
      .from("orders")
      .update({ status: "shipped", tracking_url: trackingUrl.trim() })
      .eq("id", shippingOrderId)

    if (error) {
      toast.error("Failed to update shipping info: " + error.message)
    } else {
      toast.success("Order marked as shipped")
      setShippingOrderId(null)
      setTrackingUrl("")
      fetchOrders()
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const meta = getOrderStatusMeta(order.status)
      if (statusFilter === "awaiting" && !meta.canConfirm) return false
      if (statusFilter === "confirmed" && meta.bare !== "confirmed") return false
      if (statusFilter === "shipped" && meta.bare !== "shipped") return false
      if (statusFilter === "delivered" && meta.bare !== "delivered") return false
      if (statusFilter === "cancelled" && !meta.isCancelled && !meta.isReturnRequested) {
        return false
      }

      const q = searchTerm.trim().toLowerCase()
      if (q) {
        const fullName = `${order.Address?.first_name || ""} ${order.Address?.last_name || ""}`.toLowerCase()
        return (
          order.id.toLowerCase().includes(q) ||
          (order.customer_email || "").toLowerCase().includes(q) ||
          fullName.includes(q)
        )
      }
      return true
    })
  }, [orders, statusFilter, searchTerm])

  const getPaymentBadge = (order: any) => {
    const method = (order.payment_method || "").toLowerCase()
    const isCOD =
      method.includes("cod") || method.includes("cash") || method.includes("delivery")
    const meta = getOrderStatusMeta(order.status)

    if (isCOD) {
      const { payNow, payOnDelivery } = calculatePaymentAmounts(
        Number(order.total_amount || 0),
        "COD"
      )
      return (
        <div className="flex flex-col items-start gap-1">
          <Badge
            variant="outline"
            className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20 text-[10px] whitespace-nowrap"
          >
            COD ({meta.bare === "pending" ? "Unpaid" : `₹${payNow} Advance Paid`})
          </Badge>
          <span className="text-[10px] text-muted-foreground font-mono">
            Collect: {formatINR(payOnDelivery)}
          </span>
        </div>
      )
    }

    return (
      <Badge
        variant="outline"
        className={
          meta.bare === "pending"
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px]"
            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]"
        }
      >
        {meta.bare === "pending" ? "Online (Pending)" : "Paid Online"}
      </Badge>
    )
  }

  return (
    <div className="text-foreground p-4 md:p-8 lg:p-10 relative w-full max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Orders Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Confirm payments, add shipping tracking, and manage fulfillment.
          </p>
        </div>
        <Button onClick={fetchOrders} variant="outline" className="w-fit">
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All" },
            { id: "awaiting", label: "Needs Confirm" },
            { id: "confirmed", label: "Confirmed" },
            { id: "shipped", label: "Shipped" },
            { id: "delivered", label: "Delivered" },
            { id: "cancelled", label: "Cancelled / Returns" },
          ].map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={statusFilter === tab.id ? "default" : "outline"}
              onClick={() => setStatusFilter(tab.id)}
              className="text-xs rounded-full"
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order ID, name, email..."
            className="pl-9 bg-card"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border overflow-x-auto bg-card w-full max-w-full shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Order ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  Loading orders...
                </TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => {
                const meta = getOrderStatusMeta(order.status)

                return (
                  <TableRow
                    key={order.id}
                    className="border-border hover:bg-muted/40 transition-colors"
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground">
                          {order.Address?.first_name || "Guest"}{" "}
                          {order.Address?.last_name || ""}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {order.customer_email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-foreground">
                      {formatINR(order.total_amount)}
                    </TableCell>

                    <TableCell>{getPaymentBadge(order)}</TableCell>

                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {meta.canConfirm && (
                          <Button
                            size="sm"
                            className="h-8 bg-blue-600 hover:bg-blue-500 text-white text-xs"
                            onClick={() => updateStatus(order.id, "confirmed")}
                          >
                            <PackageCheck className="w-3 h-3 mr-1" /> Confirm
                          </Button>
                        )}
                        {meta.canShip && (
                          <Button
                            size="sm"
                            className="h-8 bg-purple-600 hover:bg-purple-500 text-white text-xs"
                            onClick={() => setShippingOrderId(order.id)}
                          >
                            <Truck className="w-3 h-3 mr-1" /> Ship
                          </Button>
                        )}
                        {meta.canDeliver && (
                          <Button
                            size="sm"
                            className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                            onClick={() => updateStatus(order.id, "delivered")}
                          >
                            <CheckCircle className="w-3 h-3 mr-1" /> Deliver
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => setSelectedOrder(order)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Tracking Modal */}
      {shippingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card text-card-foreground border border-border rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h2 className="text-xl font-bold mb-4">Add Tracking Details</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground block mb-2">
                  Tracking URL
                </label>
                <Input
                  placeholder="Paste tracking link here..."
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                />
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <Button variant="ghost" onClick={() => setShippingOrderId(null)}>
                  Cancel
                </Button>
                <Button
                  className="bg-purple-600 hover:bg-purple-500 text-white"
                  onClick={handleShipOrder}
                >
                  Save &amp; Mark Shipped
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card text-card-foreground border border-border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <div className="sticky top-0 bg-card p-6 border-b border-border flex justify-between items-center z-10">
              <div>
                <h2 className="text-2xl font-bold flex flex-wrap items-center gap-2 font-mono">
                  Order #{selectedOrder.id.slice(0, 8).toUpperCase()}
                  <StatusBadge status={selectedOrder.status} />
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  {new Date(selectedOrder.created_at).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 bg-muted hover:bg-muted/80 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="bg-muted/40 rounded-xl p-5 border border-border">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                    Customer Contact
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Email Address</p>
                        <p className="text-sm font-medium">{selectedOrder.customer_email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Phone Number</p>
                        <p className="text-sm font-medium">
                          {selectedOrder.Address?.phone || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/40 rounded-xl p-5 border border-border">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                    Shipping Address
                  </h3>
                  <div className="flex gap-3">
                    <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg h-fit">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p className="font-bold text-foreground text-base">
                        {selectedOrder.Address?.first_name}{" "}
                        {selectedOrder.Address?.last_name}
                      </p>
                      <p>{selectedOrder.Address?.hno}</p>
                      <p>{selectedOrder.Address?.area}</p>
                      <p className="font-medium text-foreground pt-1">
                        {selectedOrder.Address?.city}, {selectedOrder.Address?.state} -{" "}
                        {selectedOrder.Address?.pincode}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-muted/40 rounded-xl p-5 border border-border">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                    Payment Details
                  </h3>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-muted-foreground text-sm">Method</span>
                    <Badge variant="outline" className="capitalize">
                      {selectedOrder.payment_method || "Online"}
                    </Badge>
                  </div>
                  {(selectedOrder.payment_method?.toLowerCase().includes("cod") ||
                    selectedOrder.payment_method?.toLowerCase().includes("cash")) && (() => {
                    const { payNow, payOnDelivery } = calculatePaymentAmounts(
                      Number(selectedOrder.total_amount || 0),
                      "COD"
                    )
                    return (
                      <div className="bg-background p-3 rounded-lg text-sm space-y-1 mt-2 border border-border">
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>Advance Paid</span>
                          <span>{formatINR(payNow)}</span>
                        </div>
                        <div className="flex justify-between font-bold pt-1 border-t border-border">
                          <span>Amount to Collect</span>
                          <span>{formatINR(payOnDelivery)}</span>
                        </div>
                      </div>
                    )
                  })()}
                </div>

                <div className="bg-muted/40 rounded-xl border border-border overflow-hidden">
                  <div className="p-4 border-b border-border flex justify-between items-center">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Order Items
                    </h3>
                    <span className="text-xs bg-background border border-border px-2 py-1 rounded">
                      {selectedOrder.order_items?.length || 0} Items
                    </span>
                  </div>
                  <div className="p-4 space-y-3 max-h-[200px] overflow-y-auto">
                    {selectedOrder.order_items?.map((item: any) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center text-sm"
                      >
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-muted-foreground text-xs">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          {formatINR(Number(item.price) * Number(item.quantity))}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-muted/60 border-t border-border flex justify-between items-center">
                    <span className="font-bold text-muted-foreground">Total Amount</span>
                    <span className="font-bold text-primary text-lg">
                      {formatINR(selectedOrder.total_amount)}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Delete Order
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const meta = getOrderStatusMeta(status)
  return (
    <span
      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  )
}
