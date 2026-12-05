import { MetadataRoute } from "next"
import { STORE_DOMAIN } from "@/lib/constants"
import { createSupabasePublicClient } from "@/lib/supabaseServer"
import { getLocalPreviewWatches } from "@/lib/localPreviewWatches"
import { getLocalWatchUuid } from "@/lib/catalogSync"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: STORE_DOMAIN,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${STORE_DOMAIN}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${STORE_DOMAIN}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${STORE_DOMAIN}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${STORE_DOMAIN}/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${STORE_DOMAIN}/policies/shipping`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${STORE_DOMAIN}/policies/refunds`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${STORE_DOMAIN}/policies/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${STORE_DOMAIN}/policies/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ]

  try {
    const supabase = createSupabasePublicClient()
    const [{ data: products }, { data: categories }] = await Promise.all([
      supabase
        .from("products")
        .select("id, created_at")
        .eq("status", "active"),
      supabase.from("categories").select("slug"),
    ])

    const categoryUrls: MetadataRoute.Sitemap = (categories || []).map((c: any) => ({
      url: `${STORE_DOMAIN}/products/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }))

    const localWatches = getLocalPreviewWatches()
    const localUuidSet = new Set(localWatches.map((w) => getLocalWatchUuid(w.id).toLowerCase()))

    const productUrls: MetadataRoute.Sitemap = (products || [])
      .filter((p: any) => !localUuidSet.has(String(p.id).toLowerCase()))
      .map((p: any) => ({
        url: `${STORE_DOMAIN}/products/detail/${p.id}`,
        lastModified: p.created_at ? new Date(p.created_at) : new Date(),
        changeFrequency: "weekly",
        priority: 0.85,
      }))

    const localWatchUrls: MetadataRoute.Sitemap = localWatches.map((w) => ({
      url: `${STORE_DOMAIN}/products/detail/${w.id}`,
      lastModified: w.created_at ? new Date(w.created_at) : new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    }))

    return [...staticPages, ...categoryUrls, ...productUrls, ...localWatchUrls]
  } catch {
    const localWatchUrls: MetadataRoute.Sitemap = getLocalPreviewWatches().map((w) => ({
      url: `${STORE_DOMAIN}/products/detail/${w.id}`,
      lastModified: w.created_at ? new Date(w.created_at) : new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    }))
    return [...staticPages, ...localWatchUrls]
  }
}
