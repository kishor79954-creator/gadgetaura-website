"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import type { StackProduct } from "@/components/ui/vertical-image-stack"
import { VerticalImageStack } from "@/components/ui/vertical-image-stack"

export function DynamicPremiumStack() {
  const [premium, setPremium] = useState<StackProduct[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const fetchPremium = async () => {
      const { data: slotted } = await supabase
        .from("products")
        .select("id, name, price, compare_at_price, image_url, homepageslot, stock")
        .in("homepageslot", [11, 12, 13, 14, 15])
        .eq("status", "active")
        .order("homepageslot", { ascending: true })

      if (slotted && slotted.length > 0) {
        setPremium(slotted as unknown as StackProduct[])
        setLoaded(true)
        return
      }

      // Fallback to real top active products rather than unrelated placeholder items
      const { data: fallback } = await supabase
        .from("products")
        .select("id, name, price, compare_at_price, image_url, homepageslot, stock")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(5)

      if (fallback && fallback.length > 0) {
        setPremium(fallback as unknown as StackProduct[])
      }
      setLoaded(true)
    }

    fetchPremium()
  }, [])

  if (!loaded || premium.length === 0) {
    return null
  }

  return (
    <section className="py-8 text-foreground overflow-hidden">
      <VerticalImageStack products={premium} />
    </section>
  )
}
