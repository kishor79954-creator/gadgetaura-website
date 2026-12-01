"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { PackageSearch, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { formatINR, getOrderStatusMeta } from "@/lib/constants"

type Order = {
  id: string
  created_at: string
  total_amount: number
  status: string
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    let mounted = true

    const loadOrders = async () => {
      setLoading(true)

      const { data: sessionRes } = await supabase.auth.getSession()
      const session = sessionRes.session

      if (!session) {
        router.replace("/auth?redirect=/orders")
        return
      }

      const { data, error } = await supabase
        .from("orders")
        .select("id, created_at, total_amount, status")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })

      if (!mounted) return

      if (error) {
        toast({
          title: "Could not load orders",
          description: error.message,
          variant: "destructive",
        })
        setOrders([])
      } else {
        setOrders((data ?? []) as Order[])
      }

      setLoading(false)
    }

    loadOrders()
    return () => {
      mounted = false
    }
  }, [router, toast])

  if (loading) {
    return (
      <div className="pt-20 text-center text-muted-foreground bg-background min-h-[70vh]">
        Loading your orders...
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="pt-16 pb-24 px-6 min-h-[70vh] flex flex-col items-center justify-center text-center bg-background text-foreground">
        <PackageSearch className="w-20 h-20 text-primary mb-6" />
        <h1 className="text-3xl font-bold mb-3">No Orders Yet</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          You haven&apos;t placed any orders yet. Start shopping to see your orders here.
        </p>

        <Link href="/products">
          <Button className="bg-primary text-primary-foreground px-10 py-6 uppercase tracking-widest font-bold rounded-xl">
            <ShoppingBag className="mr-2 w-4 h-4" />
            Start Shopping
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="pt-6 pb-24 px-4 md:px-6 min-h-screen bg-background text-foreground transition-colors duration-300">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8 font-serif">My Orders</h1>

        <div className="space-y-4">
          {orders.map((order) => {
            const meta = getOrderStatusMeta(order.status)
            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block border border-border rounded-2xl p-6 hover:border-primary transition bg-card text-card-foreground shadow-sm"
              >
                <div className="flex justify-between items-center gap-6">
                  <div>
                    <p className="font-bold font-mono text-sm sm:text-base">
                      Order #{order.id.slice(0, 8).toUpperCase()}
                    </p>

                    <p className="text-sm text-muted-foreground mt-0.5">
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>

                    <span
                      className={`inline-flex mt-3 px-3 py-1 text-xs font-bold rounded-full border ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="text-lg font-bold">
                    {formatINR(order.total_amount ?? 0)}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
