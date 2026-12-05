"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatINR } from "@/lib/constants"
import { toast } from "sonner"
import { getLocalPreviewWatches, WATCHES_CATEGORY_ID } from "@/lib/localPreviewWatches"
import { buildWatchUpsertPayload, mergeAdminCatalogProducts, resolveProductDbId } from "@/lib/catalogSync"

type ProductRow = {
  id: string
  name: string
  price: number
  image_url: string | null
  homepageslot: number | null
  isSynced?: boolean
}

function HomepageSlotContent() {
  const router = useRouter()
  const sp = useSearchParams()
  const slot = Number(sp.get("slot") || "0")
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState("")
  const [products, setProducts] = useState<ProductRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slot || slot < 1) {
      router.replace("/admin/products")
      return
    }

    const load = async () => {
      setLoading(true)
      setError(null)

      const { data, error } = await supabase
        .from("products")
        .select("id,name,price,image_url,homepageslot,status")
        .order("created_at", { ascending: false })

      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }

      const { merged } = mergeAdminCatalogProducts(
        (data ?? []) as any[],
        getLocalPreviewWatches(WATCHES_CATEGORY_ID)
      )
      setProducts(merged.filter((p: any) => p.status !== "archived") as ProductRow[])
      setLoading(false)
    }

    load()
  }, [slot, router])

  const currentOccupant = useMemo(
    () => products.find((p) => p.homepageslot === slot) || null,
    [products, slot]
  )

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return products
    return products.filter((p) => p.name.toLowerCase().includes(s))
  }, [q, products])

  const assign = async (productId: string) => {
    setLoading(true)

    const { error: clearErr } = await supabase
      .from("products")
      .update({ homepageslot: null })
      .eq("homepageslot", slot)

    if (clearErr) {
      setError(clearErr.message)
      setLoading(false)
      return
    }

    const target = products.find((p) => p.id === productId)
    const dbId = resolveProductDbId(productId)

    if (target && target.isSynced === false) {
      const payload = buildWatchUpsertPayload(productId, WATCHES_CATEGORY_ID, {
        homepageslot: slot,
      })
      if (payload) {
        const { error: upsertErr } = await supabase
          .from("products")
          .upsert(payload, { onConflict: "id" })
        if (upsertErr) {
          setError(upsertErr.message)
          setLoading(false)
          return
        }
      }
    } else {
      const { error: setErr } = await supabase
        .from("products")
        .update({ homepageslot: slot })
        .eq("id", dbId)

      if (setErr) {
        setError(setErr.message)
        setLoading(false)
        return
      }
    }

    toast.success(`Assigned product to Slot #${slot}`)
    router.push("/admin/products")
  }

  const clearSlot = async () => {
    setLoading(true)
    const { error: clearErr } = await supabase
      .from("products")
      .update({ homepageslot: null })
      .eq("homepageslot", slot)

    if (clearErr) {
      setError(clearErr.message)
      setLoading(false)
      return
    }

    toast.success(`Cleared Slot #${slot}`)
    router.push("/admin/products")
  }

  if (loading) {
    return (
      <div className="text-muted-foreground p-8 lg:p-14">Loading products...</div>
    )
  }

  return (
    <div className="text-foreground p-6 md:p-8 lg:p-10 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Assign Homepage Slot #{slot}</h1>
          {currentOccupant && (
            <p className="text-xs text-muted-foreground mt-1">
              Currently assigned: <strong>{currentOccupant.name}</strong>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {currentOccupant && (
            <Button variant="outline" onClick={clearSlot} disabled={loading}>
              Clear Slot
            </Button>
          )}
          <Button asChild variant="secondary">
            <Link href="/admin/products">← Back</Link>
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      <div className="mb-6 max-w-md">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search product by name..."
          className="bg-card border-border"
        />
      </div>

      <div className="space-y-3 max-h-[60vh] overflow-auto">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="border border-border rounded-xl p-4 flex items-center justify-between gap-4 bg-card"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0">
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <div className="font-semibold truncate">{p.name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatINR(p.price)}
                  {p.homepageslot ? (
                    <span className="ml-2 px-2 py-0.5 bg-primary/15 text-primary font-semibold text-xs rounded-full">
                      Slot #{p.homepageslot}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <Button
              onClick={() => assign(p.id)}
              disabled={loading}
              className="shrink-0"
            >
              Put in Slot #{slot}
            </Button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-muted-foreground p-8 text-center">
            No products found. Create some first!
          </div>
        )}
      </div>
    </div>
  )
}

export default function AssignHomepageSlotPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-muted-foreground">Loading slot assignment...</div>
      }
    >
      <HomepageSlotContent />
    </Suspense>
  )
}
