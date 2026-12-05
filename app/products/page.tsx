"use client"

import { useEffect, useRef, useState, useMemo, useCallback, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { ProductCard } from "@/components/product-card"
import {
  CatalogFiltersBar,
  type BudgetRange,
  type GenderFilter,
  type MovementFilter,
} from "@/components/catalog-filters-bar"
import { filterCatalogItems } from "@/lib/catalogFilters"
import { normalizeStock } from "@/lib/pricing"
import { mergeStorefrontCatalogProducts } from "@/lib/catalogSync"
import {
  buildCatalogSnapshotKey,
  markCatalogSnapshotConsumed,
  readCatalogScrollSnapshot,
  saveCatalogScrollSnapshot,
  type CatalogScrollSnapshot,
} from "@/lib/catalogScrollState"
import {
  getLocalPreviewWatches,
  getLocalWatchBrands,
  getLocalWatchColors,
  WATCHES_CATEGORY_ID,
} from "@/lib/localPreviewWatches"

type Product = {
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

function CatalogContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchString = searchParams.toString()
  const catalogKey = useMemo(
    () => buildCatalogSnapshotKey("/products", searchString),
    [searchString]
  )
  const initialSnapshotRef = useRef<CatalogScrollSnapshot | null | undefined>(undefined)
  if (initialSnapshotRef.current === undefined) {
    initialSnapshotRef.current = readCatalogScrollSnapshot(catalogKey)
  }
  const initialSnap = initialSnapshotRef.current
  const pendingRestoreRef = useRef<CatalogScrollSnapshot | null>(
    initialSnap?.pendingRestore ? initialSnap : null
  )

  const urlCategory = searchParams.get("category") || "all"
  const urlQuery = searchParams.get("q") || ""

  const [products, setProducts] = useState<Product[]>(() =>
    getLocalPreviewWatches(WATCHES_CATEGORY_ID)
  )
  const [categories, setCategories] = useState<Category[]>(() => [
    { id: WATCHES_CATEGORY_ID, name: "Watches", slug: "watches" },
  ])
  const [activeCategory, setActiveCategory] = useState(urlCategory)
  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [budgetRange, setBudgetRange] = useState<BudgetRange>(
    () => (initialSnap?.filters?.budgetRange as BudgetRange) || "all"
  )
  const [genderFilter, setGenderFilter] = useState<GenderFilter>(
    () => (initialSnap?.filters?.genderFilter as GenderFilter) || "all"
  )
  const [colorFilter, setColorFilter] = useState<string>(
    () => initialSnap?.filters?.colorFilter || "all"
  )
  const [movementFilter, setMovementFilter] = useState<MovementFilter>(
    () => (initialSnap?.filters?.movementFilter as MovementFilter) || "all"
  )
  const [brandFilter, setBrandFilter] = useState<string>(
    () => initialSnap?.filters?.brandFilter || "all"
  )
  const [inStockOnly, setInStockOnly] = useState<boolean>(
    () => Boolean(initialSnap?.filters?.inStockOnly)
  )
  const [sortMethod, setSortMethod] = useState<string>(
    () => initialSnap?.filters?.sortMethod || "featured"
  )
  const [visibleCount, setVisibleCount] = useState<number>(
    () => (initialSnap?.visibleCount && initialSnap.visibleCount > 24 ? initialSnap.visibleCount : 24)
  )
  const [loading, setLoading] = useState(true)
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevSearchStringRef = useRef(searchString)

  const watchBrands = useMemo(() => getLocalWatchBrands(), [])
  const watchColors = useMemo(() => getLocalWatchColors(), [])

  const handleBeforeNavigate = useCallback(
    (productId: string) => {
      saveCatalogScrollSnapshot(catalogKey, {
        visibleCount,
        scrollY: typeof window !== "undefined" ? window.scrollY : 0,
        productId,
        pendingRestore: true,
        filters: {
          budgetRange,
          genderFilter,
          colorFilter,
          movementFilter,
          brandFilter,
          inStockOnly,
          sortMethod,
        },
      })
    },
    [
      catalogKey,
      visibleCount,
      budgetRange,
      genderFilter,
      colorFilter,
      movementFilter,
      brandFilter,
      inStockOnly,
      sortMethod,
    ]
  )

  useEffect(() => {
    if (prevSearchStringRef.current === searchString) return
    prevSearchStringRef.current = searchString
    setActiveCategory(searchParams.get("category") || "all")
    setSearchQuery(searchParams.get("q") || "")
    setVisibleCount(24)
  }, [searchParams, searchString])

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
      const watchesCatId = watchesCategory?.id || WATCHES_CATEGORY_ID
      const localPreview = getLocalPreviewWatches(watchesCatId)

      setProducts(
        mergeStorefrontCatalogProducts(localPreview, prodData || [], watchesCatId, pcMap)
      )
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
    const catFiltered =
      activeCategory === "all"
        ? products
        : products.filter((p) => {
            const cat = categories.find(
              (c) => c.slug.toLowerCase() === activeCategory.toLowerCase()
            )
            if (!cat) return false
            const cIds = p.categoryIds || (p.category_id ? [p.category_id] : [])
            return cIds.includes(cat.id)
          })

    return filterCatalogItems(catFiltered, {
      searchQuery,
      budgetRange,
      genderFilter,
      colorFilter,
      movementFilter,
      brandFilter,
      inStockOnly,
      sortMethod,
    })
  }, [
    products,
    categories,
    activeCategory,
    searchQuery,
    budgetRange,
    genderFilter,
    colorFilter,
    movementFilter,
    brandFilter,
    inStockOnly,
    sortMethod,
  ])

  const paginatedProducts = useMemo(
    () => displayProducts.slice(0, visibleCount),
    [displayProducts, visibleCount]
  )

  useEffect(() => {
    const snap = pendingRestoreRef.current
    if (!snap || !snap.pendingRestore) return
    if (activeCategory !== "all" && activeCategory !== "watches" && loading) return
    if (paginatedProducts.length === 0) return

    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (snap.productId) {
          const cardEl = document.querySelector<HTMLElement>(
            `[data-product-id="${CSS.escape(snap.productId)}"]`
          )
          if (cardEl) {
            const top = cardEl.getBoundingClientRect().top + window.scrollY - 140
            window.scrollTo({ top: Math.max(0, top), behavior: "instant" as ScrollBehavior })
            if (!loading) {
              pendingRestoreRef.current = null
              markCatalogSnapshotConsumed(catalogKey)
            }
            return
          }
        }
        if (snap.scrollY > 0) {
          window.scrollTo({ top: snap.scrollY, behavior: "instant" as ScrollBehavior })
        }
        if (!loading) {
          pendingRestoreRef.current = null
          markCatalogSnapshotConsumed(catalogKey)
        }
      })
    })

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [catalogKey, activeCategory, loading, paginatedProducts.length])

  const resetFilters = () => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    setActiveCategory("all")
    setSearchQuery("")
    setBudgetRange("all")
    setGenderFilter("all")
    setColorFilter("all")
    setMovementFilter("all")
    setBrandFilter("all")
    setInStockOnly(false)
    setSortMethod("featured")
    setVisibleCount(24)
    router.replace("/products", { scroll: false })
  }

  const showWatchesOffer =
    activeCategory === "all" || activeCategory.toLowerCase() === "watches"

  return (
    <div className="min-h-screen text-foreground pt-3 sm:pt-6 pb-24 px-4 md:px-6 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Compact Header */}
        <div className="text-center mb-4 sm:mb-7">
          <p className="text-primary text-[10px] sm:text-xs uppercase tracking-[0.35em] font-bold mb-1">
            Curated Collection
          </p>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-foreground">
            {activeCategory.toLowerCase() === "watches" ? "Watches Collection" : "The Catalog"}
          </h1>
          <p className="hidden sm:block text-muted-foreground max-w-xl mx-auto text-sm md:text-base mt-2">
            Discover our curated selection of premium watches, high-end audio, and innovative smart gadgets.
          </p>
        </div>

        {/* Compact Collapsed Filter & Sort Bar (Filters stay hidden until clicked!) */}
        <CatalogFiltersBar
          totalResults={displayProducts.length}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val)
            setVisibleCount(24)
            if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
            searchDebounceRef.current = setTimeout(() => {
              updateUrlParams(activeCategory, val)
            }, 250)
          }}
          onSearchClear={() => {
            if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
            setSearchQuery("")
            updateUrlParams(activeCategory, "")
          }}
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={(slug) => {
            setActiveCategory(slug)
            setVisibleCount(24)
            updateUrlParams(slug, searchQuery)
          }}
          budgetRange={budgetRange}
          onBudgetChange={(v) => {
            setBudgetRange(v)
            setVisibleCount(24)
          }}
          genderFilter={genderFilter}
          onGenderChange={(v) => {
            setGenderFilter(v)
            setVisibleCount(24)
          }}
          colorFilter={colorFilter}
          onColorChange={(v) => {
            setColorFilter(v)
            setVisibleCount(24)
          }}
          availableColors={watchColors}
          movementFilter={movementFilter}
          onMovementChange={(v) => {
            setMovementFilter(v)
            setVisibleCount(24)
          }}
          brandFilter={brandFilter}
          onBrandChange={(v) => {
            setBrandFilter(v)
            setVisibleCount(24)
          }}
          watchBrands={watchBrands}
          inStockOnly={inStockOnly}
          onInStockChange={(v) => {
            setInStockOnly(v)
            setVisibleCount(24)
          }}
          sortMethod={sortMethod}
          onSortChange={setSortMethod}
          onResetAll={resetFilters}
          showMovementAndBrand={showWatchesOffer}
        />

        {/* Grid */}
        {loading && activeCategory !== "all" && activeCategory !== "watches" ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-10 lg:gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-square rounded-2xl bg-muted" />
                <div className="pt-3 space-y-2">
                  <div className="h-3 bg-muted rounded w-1/4" />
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
              Try clearing your search or choosing a different gender, color, or budget option.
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
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-10 lg:gap-8">
              {paginatedProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onBeforeNavigate={handleBeforeNavigate}
                />
              ))}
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
