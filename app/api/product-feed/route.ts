import { NextResponse } from "next/server"
import { STORE_DOMAIN, STORE_NAME, escapeXml } from "@/lib/constants"
import { isInStock } from "@/lib/pricing"
import { createSupabasePublicClient } from "@/lib/supabaseServer"
import { getLocalPreviewWatches } from "@/lib/localPreviewWatches"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = createSupabasePublicClient()

    const { data: products, error } = await supabase
      .from("products")
      .select("id, name, description, price, image_url, status, stock")
      .eq("status", "active")

    if (error) {
      console.error("Product feed error:", error)
      return new NextResponse("Error generating feed", { status: 500 })
    }

    const dbIds = new Set((products || []).map((p) => String(p.id)))
    const catalogWatches = getLocalPreviewWatches()
      .filter((w) => !dbIds.has(w.id))
      .map((w) => ({
        id: w.id,
        name: w.name,
        description: w.description,
        price: w.price,
        image_url: w.image_url,
        stock: w.stock,
        brand: w.brand,
        isWatch: true,
      }))

    const allFeedItems = [
      ...(products || []).map((p: any) => ({ ...p, brand: STORE_NAME, isWatch: false })),
      ...catalogWatches,
    ]

    const items = allFeedItems
      .map((p: any) => {
        const price = Number(p.price).toFixed(2)
        const title = escapeXml(p.name || "")
        const desc = escapeXml(
          (p.description || `Premium product from ${STORE_NAME}: ${p.name}`).substring(0, 5000)
        )
        const rawImage = p.image_url || "/logo.png"
        const absImage = rawImage.startsWith("/") ? `${STORE_DOMAIN}${rawImage}` : rawImage
        const imageUrl = escapeXml(absImage)
        const productUrl = escapeXml(`${STORE_DOMAIN}/products/detail/${p.id}`)
        const inStock = isInStock(p.stock)
        const brandLabel = escapeXml(p.brand || STORE_NAME)
        const category = p.isWatch ? "Watches" : "Electronics"

        return `
    <item>
      <g:id>${escapeXml(p.id)}</g:id>
      <g:title>${title}</g:title>
      <g:description>${desc}</g:description>
      <g:link>${productUrl}</g:link>
      <g:image_link>${imageUrl}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${inStock ? "in stock" : "out of stock"}</g:availability>
      <g:price>${price} INR</g:price>
      <g:brand>${brandLabel}</g:brand>
      <g:google_product_category>${category}</g:google_product_category>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Standard</g:service>
        <g:price>0 INR</g:price>
      </g:shipping>
    </item>`
      })
      .join("\n")

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${STORE_NAME} Product Feed</title>
    <link>${STORE_DOMAIN}</link>
    <description>${STORE_NAME} - Premium Gadgets Store</description>
    ${items}
  </channel>
</rss>`

    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    })
  } catch (err) {
    console.error("Product feed fatal error:", err)
    return new NextResponse("Error generating feed", { status: 500 })
  }
}
