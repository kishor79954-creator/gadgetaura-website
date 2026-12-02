"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { ProductCard, type StorefrontProduct } from "@/components/product-card"

type FeaturedProduct = StorefrontProduct & {
  homepageslot: number
}

export function DynamicFeaturedProducts() {
  const [featured, setFeatured] = useState<FeaturedProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchFeatured = async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, compare_at_price, image_url, homepageslot, stock, variants")
        .in("homepageslot", [1, 2, 3, 4])
        .eq("status", "active")
        .order("homepageslot", { ascending: true })

      if (!error) setFeatured(data ?? [])
      setLoading(false)
    }

    fetchFeatured()
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-6">
        {[1, 2, 3, 4].map((i) => (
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
      {featured.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          imageSizes="(max-width: 768px) 50vw, 25vw"
        />
      ))}
    </div>
  )
}
