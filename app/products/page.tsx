"use client"

import { useEffect, useState, useMemo, Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { Input } from "@/components/ui/input"
import { Filter, ShoppingCart, Heart, Search, X } from "lucide-react"
import { useWishlist } from "@/app/context/WishlistContext"
import { useCart } from "@/app/context/Cart-Context"
import { formatINR } from "@/lib/constants"
import { normalizeStock } from "@/lib/pricing"
import {
  getLocalPreviewWatches,
  getLocalWatchBrands,
  WATCHES_CATEGORY_ID,
} from "@/lib/localPreviewWatches"
import { toast } from "sonner"

type Product = {
  id: string
  created_at?: string
  name: string
  description?: string | null
  brand?: string
  movement?: string
  is_automatic?: boolean
  image_count?: number
  price: number
  compare_at_price: number | null
  image_url: string | null
  category_id: string | null
  categoryIds?: string[]
  stock: number | null
  is_trending: boolean | null
  variants?: any[] | null
}

type Category = {
  id: string
  name: string
  slug: string
}

type PriceRange = "all" | "under-1000" | "1000-3000" | "above-3000"

function CatalogContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlCategory = searchParams.get("category") || "all"
  const urlQuery = searchParams.get("q") || ""

  const { toggleWishlist, isInWishlist } = useWishlist()
  const { addToCart, openCart } = useCart()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [activeCategory, setActiveCategory] = useState(urlCategory)
  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [priceRange, setPriceRange] = useState<PriceRange>("all")
  const [movementFilter, setMovementFilter] = useState<"all" | "automatic" | "quartz">("all")
  const [brandFilter, setBrandFilter] = useState<string>("all")
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortMethod, setSortMethod] = useState("featured")
  const [visibleCount, setVisibleCount] = useState(24)
  const [loading, setLoading] = useState(true)

  const watchBrands = useMemo(() => getLocalWatchBrands(), [])

  useEffect(() => {
    setActiveCategory(searchParams.get("category") || "all")
    setSearchQuery(searchParams.get("q") || "")
    setVisibleCount(24)
  }, [searchParams])

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)

      let catData: any[] | null = null
      let prodData: any[] | null = null
      let pcData: any[] | null = null

      try {
        const [catRes, prodRes, pcRes] = await Promise.all([
          supabase.from("categories").select("id,name,slug").order("name"),
          supabase
            .from("products")
            .select("*")
            .eq("status", "active")
            .order("created_at", { ascending: false }),
          supabase.from("product_categories").select("product_id, category_id"),
        ])
        catData = catRes.data
        prodData = prodRes.data
        pcData = pcRes.data
        if (prodRes.error) console.error("Error fetching products:", prodRes.error.message)
      } catch (err) {
        console.error("Catalog fetch error:", err)
      }

      const resolvedCats =
        catData && catData.length > 0
          ? catData
          : [{ id: WATCHES_CATEGORY_ID, name: "Watches", slug: "watches" }]
      setCategories(resolvedCats)

      const pcMap: Record<string, string[]> = {}
      if (pcData) {
        pcData.forEach((pc: any) => {
          if (!pcMap[pc.product_id]) pcMap[pc.product_id] = []
          pcMap[pc.product_id].push(pc.category_id)
        })
      }

      const watchesCategory = resolvedCats.find(
        (c: any) => c.slug?.toLowerCase() === "watches"
      )
      const localPreview = getLocalPreviewWatches(
        watchesCategory?.id || WATCHES_CATEGORY_ID
      )

      const dbProducts = prodData
        ? prodData.map((p: any) => ({
            ...p,
            categoryIds: pcMap[p.id] || (p.category_id ? [p.category_id] : []),
            is_trending: Boolean(p.is_trending),
            stock: normalizeStock(p.stock),
          }))
        : []

      setProducts([...localPreview, ...dbProducts])
      setLoading(false)
    }

    fetchData()
  }, [])

  const updateUrlParams = (nextCategory: string, nextQ: string) => {
    const params = new URLSearchParams()
    if (nextCategory && nextCategory !== "all") params.set("category", nextCategory)
    if (nextQ.trim()) params.set("q", nextQ.trim())
    const qs = params.toString()
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false })
  }

  const displayProducts = useMemo(() => {
    let list =
      activeCategory === "all"
        ? [...products]
        : products.filter((p) => {
            const cat = categories.find(
              (c) => c.slug.toLowerCase() === activeCategory.toLowerCase()
            )
            if (!cat) return false
            const cIds = p.categoryIds || (p.category_id ? [p.category_id] : [])
            return cIds.includes(cat.id)
          })

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q)
      )
    }

    if (priceRange === "under-1000") {
      list = list.filter((p) => Number(p.price) < 1000)
    } else if (priceRange === "1000-3000") {
      list = list.filter((p) => Number(p.price) >= 1000 && Number(p.price) <= 3000)
    } else if (priceRange === "above-3000") {
      list = list.filter((p) => Number(p.price) > 3000)
    }

    if (inStockOnly) {
      list = list.filter((p) => normalizeStock(p.stock) > 0)
    }

    if (movementFilter !== "all") {
      list = list.filter((p) => {
        const isAuto =
          typeof p.is_automatic === "boolean"
            ? p.is_automatic
            : /\bautomatic\b/i.test(p.name)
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
  }, [
    products,
    categories,
    activeCategory,
    searchQuery,
    priceRange,
    movementFilter,
    brandFilter,
    inStockOnly,
    sortMethod,
  ])

  const paginatedProducts = useMemo(
    () => displayProducts.slice(0, visibleCount),
    [displayProducts, visibleCount]
  )

  const resetFilters = () => {
    setActiveCategory("all")
    setSearchQuery("")
    setPriceRange("all")
    setMovementFilter("all")
    setBrandFilter("all")
    setInStockOnly(false)
    setSortMethod("featured")
    setVisibleCount(24)
    router.replace("/products", { scroll: false })
  }

  return (
    <div className="min-h-screen text-foreground pt-6 pb-24 px-4 md:px-6 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <p className="text-primary text-xs uppercase tracking-[0.35em] font-bold mb-2">
            Curated Collection
          </p>
          <h1 className="text-4xl md:text-5xl font-serif mb-3 font-bold text-foreground">
            The Catalog
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
            Discover our curated selection of premium watches, high-end audio, and innovative smart gadgets.
          </p>
        </div>

        {/* Search & Sort Toolbar */}
        <div className="bg-card border border-border rounded-2xl p-4 md:p-5 mb-8 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value
                  setSearchQuery(val)
                  updateUrlParams(activeCategory, val)
                }}
                placeholder="Search watches, audio, smart gadgets..."
                className="pl-10 pr-9 h-10 rounded-full bg-background"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery("")
                    updateUrlParams(activeCategory, "")
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 justify-between md:justify-end">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none px-3 py-2 rounded-full border border-input bg-background">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded border-input accent-primary"
                />
                In Stock Only
              </label>

              <div className="text-xs text-primary uppercase tracking-widest font-bold flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                {displayProducts.length} Items
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <select
                  value={sortMethod}
                  onChange={(e) => setSortMethod(e.target.value)}
                  className="appearance-none bg-background text-foreground border border-input rounded-full px-4 py-2 pr-8 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="discount_desc">Biggest Discount</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Categories & Price Chips */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all")
                  updateUrlParams("all", searchQuery)
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all border cursor-pointer ${
                  activeCategory === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-transparent border-input text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.slug)
                    updateUrlParams(cat.slug, searchQuery)
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all border cursor-pointer ${
                    activeCategory.toLowerCase() === cat.slug.toLowerCase()
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-transparent border-input text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Any Price" },
                  { id: "under-1000", label: "Under ₹1,000" },
                  { id: "1000-3000", label: "₹1k–₹3k" },
                  { id: "above-3000", label: "₹3,000+" },
                ] as { id: PriceRange; label: string }[]
              ).map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => {
                    setPriceRange(r.id)
                    setVisibleCount(24)
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all border cursor-pointer ${
                    priceRange === r.id
                      ? "bg-secondary text-secondary-foreground border-primary/40"
                      : "bg-transparent border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {watchBrands.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                  Movement:
                </span>
                {(
                  [
                    { id: "all", label: "All Movements" },
                    { id: "automatic", label: "Automatic" },
                    { id: "quartz", label: "Quartz & Digital" },
                  ] as const
                ).map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => {
                      setMovementFilter(m.id)
                      setVisibleCount(24)
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all border cursor-pointer ${
                      movementFilter === m.id
                        ? "bg-primary/15 text-primary border-primary/50"
                        : "bg-transparent border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Brand:
                </span>
                <select
                  value={brandFilter}
                  onChange={(e) => {
                    setBrandFilter(e.target.value)
                    setVisibleCount(24)
                  }}
                  className="bg-background text-foreground border border-input rounded-full px-3.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                >
                  <option value="all">All Watch Brands ({watchBrands.length})</option>
                  {watchBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-card overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-muted" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-5 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : displayProducts.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-2xl px-6">
            <p className="text-xl font-bold mb-2">No products match your filters</p>
            <p className="text-muted-foreground text-sm mb-6">
              Try clearing your search or choosing a different category or price range.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {paginatedProducts.map((p) => {
              const stock = normalizeStock(p.stock)
              const soldOut = stock === 0
              const hasVariants = Array.isArray(p.variants) && p.variants.length > 0

              const handleQuickAdd = (e: React.MouseEvent) => {
                e.preventDefault()
                e.stopPropagation()
                if (soldOut) return
                if (hasVariants) {
                  router.push(`/products/detail/${p.id}`)
                  return
                }
                addToCart(p)
                toast.success(`${p.name} added to cart`, {
                  action: { label: "View Cart", onClick: openCart },
                })
              }

              return (
                <div key={p.id} className="h-full">
                  <Link
                    href={`/products/detail/${p.id}`}
                    className="group relative h-full flex flex-col rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 md:hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10 bg-card border border-border"
                    style={{ touchAction: "pan-y" }}
                  >
                    <div className="relative w-full aspect-square flex-shrink-0">
                      <div className="absolute top-3 left-3 z-30 flex flex-col gap-1.5 pointer-events-none">
                        {p.is_automatic && (
                          <span className="bg-amber-500/95 text-black text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-sm w-max">
                            Automatic
                          </span>
                        )}
                        {p.is_trending && (
                          <span className="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-sm w-max">
                            Trending 🔥
                          </span>
                        )}
                        {stock > 0 && stock <= 5 && (
                          <span className="bg-indigo-950 text-indigo-200 border border-indigo-900 text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-sm w-max animate-pulse">
                            Only {stock} Left!
                          </span>
                        )}
                        {soldOut && (
                          <span className="bg-neutral-700 text-white text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-sm w-max">
                            Sold Out
                          </span>
                        )}
                      </div>

                      {typeof p.image_count === "number" && p.image_count > 1 && (
                        <div className="absolute bottom-3 left-3 z-30 pointer-events-none">
                          <span className="bg-black/65 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-sm">
                            {p.image_count} Views
                          </span>
                        </div>
                      )}

                      <div className="absolute bottom-3 right-3 z-30 pointer-events-none">
                        {p.compare_at_price && p.compare_at_price > p.price && (
                          <span className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] sm:text-xs font-bold px-2 py-1 rounded shadow-md">
                            {Math.round(((p.compare_at_price - p.price) / p.compare_at_price) * 100)}% OFF
                          </span>
                        )}
                      </div>

                      <div className="absolute top-3 right-3 z-40">
                        <button
                          type="button"
                          aria-label={isInWishlist(p.id) ? "Remove from wishlist" : "Add to wishlist"}
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            const already = isInWishlist(p.id)
                            toggleWishlist(p)
                            toast.success(
                              already
                                ? `${p.name} removed from wishlist`
                                : `${p.name} saved to wishlist`
                            )
                          }}
                          className="bg-black/45 hover:bg-black/65 backdrop-blur-md p-2 rounded-full transition-all cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 transition-colors ${
                              isInWishlist(p.id)
                                ? "fill-red-500 text-red-500"
                                : "text-white"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="absolute inset-0 block overflow-hidden bg-muted border-b border-border/20 rounded-t-2xl">
                        {p.image_url ? (
                          <Image
                            src={p.image_url}
                            alt={p.name}
                            fill
                            sizes="(max-width: 768px) 50vw, 33vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-700 pointer-events-none"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/50 bg-muted">
                            No Image
                          </div>
                        )}
                        {soldOut && (
                          <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] z-10 pointer-events-none" />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 p-3 sm:p-4 w-full flex flex-col justify-between transition-colors rounded-b-2xl bg-card relative z-20">
                      <div className="mb-2">
                        <h3 className="text-[14px] sm:text-[16px] font-bold transition-colors line-clamp-1 leading-tight tracking-tight text-left text-card-foreground group-hover:text-primary">
                          {p.name}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between w-full mt-auto">
                        <div className="flex flex-col text-left pointer-events-none">
                          {p.compare_at_price && p.compare_at_price > p.price && (
                            <span className="text-[11px] sm:text-xs text-muted-foreground line-through font-medium leading-none mb-1">
                              {formatINR(p.compare_at_price)}
                            </span>
                          )}
                          <span className="text-sm sm:text-lg font-bold leading-none text-card-foreground">
                            {formatINR(p.price)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleQuickAdd}
                          disabled={soldOut}
                          className={`flex-shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all shadow-sm z-40 relative ${
                            soldOut
                              ? "bg-muted text-muted-foreground cursor-not-allowed"
                              : "bg-primary text-primary-foreground hover:opacity-90 hover:scale-105 active:scale-95 cursor-pointer"
                          }`}
                          title={
                            soldOut
                              ? "Sold Out"
                              : hasVariants
                              ? "Choose Options"
                              : "Quick Add to Cart"
                          }
                        >
                          <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>
                    </div>
                  </Link>
                </div>
              )
            })}
          </div>

          {displayProducts.length > paginatedProducts.length && (
            <div className="mt-10 text-center space-y-3">
              <p className="text-xs text-muted-foreground font-medium">
                Showing {paginatedProducts.length} of {displayProducts.length} items
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="px-8 py-3 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:opacity-90 transition-all shadow-md cursor-pointer"
              >
                Load More ({displayProducts.length - paginatedProducts.length} remaining)
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  )
}

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-16 text-center text-muted-foreground">
          Loading Catalog...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  )
}
