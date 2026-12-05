"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { ProductCard, type StorefrontProduct } from "@/components/product-card"
import { getLocalPreviewWatches } from "@/lib/localPreviewWatches"
import { getLocalWatchIdByUuid } from "@/lib/catalogSync"

type TopSellingProduct = StorefrontProduct & {
  homepageslot?: number
}

export function DynamicTopSellingWatches() {
  const [products, setProducts] = useState<TopSellingProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTopSelling = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("id, name, price, compare_at_price, image_url, homepageslot, stock, variants")
          .in("homepageslot", [5, 6, 7, 8])
          .eq("status", "active")
          .order("homepageslot", { ascending: true })

        if (!error && data && data.length > 0) {
          const localMap = new Map(
            getLocalPreviewWatches().map((w) => [w.id, w])
          )
          const enriched = data.map((p: any) => {
            const localId = getLocalWatchIdByUuid(p.id)
            const localMeta = localId ? localMap.get(localId) : undefined
            return localMeta
              ? {
                  ...localMeta,
                  ...p,
                  id: localMeta.id,
                  image_url: p.image_url || localMeta.image_url,
                }
              : p
          })
          setProducts(enriched)
        } else {
          setProducts(getLocalPreviewWatches().slice(0, 4))
        }
      } catch {
        setProducts(getLocalPreviewWatches().slice(0, 4))
      }
      setLoading(false)
    }

    fetchTopSelling()
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-6">
        {[5, 6, 7, 8].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-square rounded-2xl bg-muted" />
            <div className="pt-3 space-y-2">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-5 bg-muted rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-6">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          imageSizes="(max-width: 768px) 50vw, 25vw"
        />
      ))}
    </div>
  )
}
