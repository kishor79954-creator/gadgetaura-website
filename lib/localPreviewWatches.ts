import summaryData from "@/data/local-watches-summary.json"

export const WATCH_MARKUP_INR = 2000
export const WATCH_MARKUP_STANDARD_INR = WATCH_MARKUP_INR
export const WATCHES_CATEGORY_ID = "d2bc4222-5a79-4ba0-be8d-0c94636d429b"

export type LocalWatchSummary = {
  id: string
  created_at: string
  name: string
  brand: string
  movement: "Automatic" | "Quartz / Digital" | string
  is_automatic: boolean
  gender?: "Men" | "Women" | "Unisex" | string
  colors?: string[]
  color?: string
  price: number
  compare_at_price: number
  image_url: string
  image_count: number
  category_id: string
  categoryIds: string[]
  stock: number
  is_trending: boolean
  description: string
}

export function isLocalPreviewEnabled(): boolean {
  return true
}

export function getLocalPreviewWatches(
  categoryId = WATCHES_CATEGORY_ID
): LocalWatchSummary[] {
  if (!isLocalPreviewEnabled()) return []
  return (summaryData as LocalWatchSummary[]).map((w) => ({
    ...w,
    category_id: categoryId,
    categoryIds: [categoryId],
  }))
}

export function getLocalWatchBrands(): string[] {
  if (!isLocalPreviewEnabled()) return []
  const counts = new Map<string, number>()
  for (const w of summaryData as LocalWatchSummary[]) {
    if (w.brand) counts.set(w.brand, (counts.get(w.brand) || 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([brand]) => brand)
}

export function getLocalWatchColors(): string[] {
  if (!isLocalPreviewEnabled()) return []
  const counts = new Map<string, number>()
  for (const w of summaryData as LocalWatchSummary[]) {
    for (const c of w.colors || (w.color ? [w.color] : [])) {
      if (c) counts.set(c, (counts.get(c) || 0) + 1)
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([color]) => color)
}
