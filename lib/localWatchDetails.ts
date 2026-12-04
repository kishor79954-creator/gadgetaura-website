import fullData from "@/data/local-watches-full.json"
import { isLocalPreviewEnabled, type LocalWatchSummary } from "@/lib/localPreviewWatches"

export type LocalPreviewVariant = {
  name: string
  price: number
  stock: number
  image_url: string
}

export type LocalPreviewWatch = LocalWatchSummary & {
  wholesale_price: number
  markup: number
  allImages: string[]
  status: "active"
  variants: LocalPreviewVariant[]
  source_ref: string
}

export function getLocalPreviewWatchById(id: string): LocalPreviewWatch | null {
  if (!isLocalPreviewEnabled()) return null
  return (fullData as LocalPreviewWatch[]).find((w) => w.id === id) || null
}

export function getRelatedLocalWatches(watch: LocalPreviewWatch, limit = 4): LocalWatchSummary[] {
  if (!isLocalPreviewEnabled()) return []
  const list = (fullData as LocalPreviewWatch[]).filter((w) => w.id !== watch.id)
  const sameBrand = list.filter((w) => w.brand === watch.brand)
  const sameMovement = list.filter(
    (w) => w.brand !== watch.brand && w.is_automatic === watch.is_automatic
  )
  const rest = list.filter(
    (w) => w.brand !== watch.brand && w.is_automatic !== watch.is_automatic
  )
  return [...sameBrand, ...sameMovement, ...rest].slice(0, limit).map((w) => ({
    id: w.id,
    created_at: w.created_at,
    name: w.name,
    brand: w.brand,
    movement: w.movement,
    is_automatic: w.is_automatic,
    gender: w.gender,
    colors: w.colors,
    color: w.color,
    price: w.price,
    compare_at_price: w.compare_at_price,
    image_url: w.image_url,
    image_count: w.allImages.length,
    category_id: w.category_id,
    categoryIds: w.categoryIds,
    stock: w.stock,
    is_trending: w.is_trending,
    description: w.description,
  }))
}
