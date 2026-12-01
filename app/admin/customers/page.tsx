"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Phone, MapPin, User, Pencil } from "lucide-react"
import { formatINR, getOrderStatusMeta } from "@/lib/constants"
import { toast } from "sonner"

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [editingCustomer, setEditingCustomer] = useState<any>(null)
  const [editForm, setEditForm] = useState({ name: "", phone: "", city: "" })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchCustomers()
  }, [])

  const fetchCustomers = async () => {
    setLoading(true)

    const { data: orders, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })

    if (orderError) {
      toast.error("Error fetching customers: " + orderError.message)
      setLoading(false)
      return
    }

    if (orders && orders.length > 0) {
      const customerMap = new Map()

      orders.forEach((order) => {
        const email = order.customer_email || "Unknown"
        const address = order.Address || order.address

        const parseAddr = (a: any) => {
          if (!a) return null
          if (typeof a === "string") {
            try {
              return JSON.parse(a)
            } catch {
              return null
            }
          }
          return a
        }
        const addrObj = parseAddr(address)

        const resolvedName = addrObj?.first_name
          ? `${addrObj.first_name} ${addrObj.last_name || ""}`.trim()
          : addrObj?.name || addrObj?.fullName || null
        const resolvedPhone =
          addrObj?.phone || addrObj?.mobile || addrObj?.contact || null
        const resolvedCity = addrObj?.city || addrObj?.town || null

        if (!customerMap.has(email)) {
          customerMap.set(email, {
            email,
            name: resolvedName || email.split("@")[0],
            phone: resolvedPhone || "N/A",
            city: resolvedCity || "N/A",
            totalOrders: 0,
            totalSpent: 0,
            lastOrder: order.created_at,
            latestOrderId: order.id,
            latestAddress: addrObj || {},
            qualityScore:
              (resolvedName ? 1 : 0) + (resolvedPhone ? 1 : 0) + (resolvedCity ? 1 : 0),
          })
        }

        const cust = customerMap.get(email)
        cust.totalOrders += 1

        const meta = getOrderStatusMeta(order.status)
        if (!meta.isCancelled && meta.bare !== "pending") {
          cust.totalSpent += Number(order.total_amount || 0)
        }

        if (new Date(order.created_at) > new Date(cust.lastOrder)) {
          cust.lastOrder = order.created_at
          const newScore =
            (resolvedName ? 1 : 0) + (resolvedPhone ? 1 : 0) + (resolvedCity ? 1 : 0)

          if (newScore >= cust.qualityScore) {
            if (resolvedName) cust.name = resolvedName
            if (resolvedPhone) cust.phone = resolvedPhone
            if (resolvedCity) cust.city = resolvedCity
            cust.latestOrderId = order.id
            cust.latestAddress = addrObj || {}
            cust.qualityScore = newScore
          }
        }
      })

      setCustomers(Array.from(customerMap.values()))
    } else {
      setCustomers([])
    }

    setLoading(false)
  }

  const startEdit = (cust: any) => {
    setEditingCustomer(cust)
    setEditForm({
      name: cust.name === "Guest User" ? "" : cust.name,
      phone: cust.phone === "N/A" ? "" : cust.phone,
      city: cust.city === "N/A" ? "" : cust.city,
    })
  }

  const saveCustomer = async () => {
    if (!editingCustomer?.latestOrderId) return
    setSaving(true)

    const [firstName, ...lastNameParts] = editForm.name.trim().split(/\s+/)
    const lastName = lastNameParts.join(" ")

    const updatedAddress = {
      ...(editingCustomer.latestAddress || {}),
      first_name: firstName || "",
      last_name: lastName,
      phone: editForm.phone.trim(),
      city: editForm.city.trim(),
    }

    const { error } = await supabase
      .from("orders")
      .update({ Address: updatedAddress })
      .eq("id", editingCustomer.latestOrderId)

    setSaving(false)
    if (error) {
      toast.error("Failed to update customer info: " + error.message)
      return
    }

    toast.success("Customer details updated")
    setEditingCustomer(null)
    fetchCustomers()
  }

  return (
    <div className="text-foreground p-4 md:p-8 lg:p-10 w-full max-w-full overflow-x-hidden">
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold">Customers</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Customer directory aggregated from order history.
        </p>
      </div>

      <div className="rounded-2xl border border-border overflow-x-auto bg-card w-full max-w-full shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Customer</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Net Spent</TableHead>
              <TableHead className="w-[50px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((cust) => (
                <TableRow
                  key={cust.email}
                  className="border-border hover:bg-muted/40 transition-colors group"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground capitalize">{cust.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Last order: {new Date(cust.lastOrder).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3" /> {cust.email}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" /> {cust.phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <MapPin className="w-3 h-3 text-muted-foreground" /> {cust.city}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {cust.totalOrders}
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-600 dark:text-emerald-400">
                    {formatINR(cust.totalSpent)}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => startEdit(cust)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingCustomer} onOpenChange={() => setEditingCustomer(null)}>
        <DialogContent className="bg-card border-border text-card-foreground">
          <DialogHeader>
            <DialogTitle>Edit Customer Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input
                value={editForm.city}
                onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingCustomer(null)}>
              Cancel
            </Button>
            <Button onClick={saveCustomer} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
