import { normalizeStock } from "@/lib/pricing"

export type BudgetRange = "all" | "under-2500" | "2500-3000" | "3000-4000" | "above-4000"
export type GenderFilter = "all" | "Men" | "Women" | "Unisex"
export type MovementFilter = "all" | "automatic" | "quartz"

export type FilterableProduct = {
  id: string
  created_at?: string
  name: string
  description?: string | null
  brand?: string
  movement?: string
  is_automatic?: boolean
  gender?: string
  colors?: string[]
  color?: string
  price: number
  compare_at_price: number | null
  stock: number | null
  is_trending?: boolean | null
}

export function filterCatalogItems<T extends FilterableProduct>(
  items: T[],
  {
    searchQuery = "",
    budgetRange = "all",
    genderFilter = "all",
    colorFilter = "all",
    movementFilter = "all",
    brandFilter = "all",
    inStockOnly = false,
    sortMethod = "featured",
  }: {
    searchQuery?: string
    budgetRange?: BudgetRange
    genderFilter?: GenderFilter
    colorFilter?: string
    movementFilter?: MovementFilter
    brandFilter?: string
    inStockOnly?: boolean
    sortMethod?: string
  }
): T[] {
  let list = [...items]

  const q = searchQuery.trim().toLowerCase()
  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
    )
  }

  if (budgetRange === "under-2500") {
    list = list.filter((p) => Number(p.price) <= 2500)
  } else if (budgetRange === "2500-3000") {
    list = list.filter((p) => Number(p.price) > 2500 && Number(p.price) <= 3000)
  } else if (budgetRange === "3000-4000") {
    list = list.filter((p) => Number(p.price) > 3000 && Number(p.price) <= 4000)
  } else if (budgetRange === "above-4000") {
    list = list.filter((p) => Number(p.price) > 4000)
  }

  if (genderFilter !== "all") {
    list = list.filter((p) => {
      if (p.gender) return p.gender === genderFilter
      const txt = p.name.toLowerCase()
      if (genderFilter === "Women") return /\bwomen|ladies|lady|girl\b/.test(txt)
      if (genderFilter === "Men") return !/\bwomen|ladies|lady|girl\b/.test(txt)
      return true
    })
  }

  if (colorFilter !== "all") {
    const target = colorFilter.toLowerCase()
    list = list.filter((p) => {
      if (Array.isArray(p.colors) && p.colors.length > 0) {
        return p.colors.some((c) => c.toLowerCase() === target)
      }
      if (p.color) return p.color.toLowerCase() === target
      return p.name.toLowerCase().includes(target)
    })
  }

  if (inStockOnly) {
    list = list.filter((p) => normalizeStock(p.stock) > 0)
  }

  if (movementFilter !== "all") {
    list = list.filter((p) => {
      const isAuto =
        typeof p.is_automatic === "boolean"
          ? p.is_automatic
          : false
      return movementFilter === "automatic" ? isAuto : !isAuto
    })
  }

  if (brandFilter !== "all") {
    list = list.filter((p) => {
      if (p.brand) return p.brand === brandFilter
      return p.name.toLowerCase().includes(brandFilter.toLowerCase())
    })
  }

  list.sort((a, b) => {
    switch (sortMethod) {
      case "price_asc":
        return Number(a.price) - Number(b.price)
      case "price_desc":
        return Number(b.price) - Number(a.price)
      case "discount_desc": {
        const discA =
          a.compare_at_price && a.compare_at_price > a.price
            ? (a.compare_at_price - a.price) / a.compare_at_price
            : 0
        const discB =
          b.compare_at_price && b.compare_at_price > b.price
            ? (b.compare_at_price - b.price) / b.compare_at_price
            : 0
        return discB - discA
      }
      case "newest":
        return (
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
        )
      case "featured":
      default: {
        if (a.is_trending && !b.is_trending) return -1
        if (!a.is_trending && b.is_trending) return 1
        const aStock = normalizeStock(a.stock)
        const bStock = normalizeStock(b.stock)
        if (aStock > 0 && bStock === 0) return -1
        if (aStock === 0 && bStock > 0) return 1
        return 0
      }
    }
  })

  return list
}
