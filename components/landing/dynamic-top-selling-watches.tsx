"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { ProductCard, type StorefrontProduct } from "@/components/product-card"
import { getLocalPreviewWatches } from "@/lib/localPreviewWatches"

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
          setProducts(data)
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
