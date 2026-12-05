"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { ProductCard } from "@/components/product-card"
import {
  CatalogFiltersBar,
  type BudgetRange,
  type GenderFilter,
  type MovementFilter,
} from "@/components/catalog-filters-bar"
import { filterCatalogItems } from "@/lib/catalogFilters"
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

type Category = { id: string; name: string; slug: string }
type Product = {
  id: string
  created_at?: string
  name: string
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
  status?: string
  stock: number | null
  is_trending?: boolean | null
  variants?: any[] | null
}

export default function CategoryProductsPage() {
  const { slug } = useParams<{ slug: string }>()
  const isWatchesSlug = slug?.toLowerCase() === "watches"
  const catalogKey = useMemo(
    () => buildCatalogSnapshotKey(`/products/${slug || ""}`, ""),
    [slug]
  )
  const initialSnapshotRef = useRef<CatalogScrollSnapshot | null | undefined>(undefined)
  if (initialSnapshotRef.current === undefined) {
    initialSnapshotRef.current = readCatalogScrollSnapshot(catalogKey)
  }
  const initialSnap = initialSnapshotRef.current
  const pendingRestoreRef = useRef<CatalogScrollSnapshot | null>(
    initialSnap?.pendingRestore ? initialSnap : null
  )

  const [category, setCategory] = useState<Category | null>(() =>
    isWatchesSlug ? { id: WATCHES_CATEGORY_ID, name: "Watches", slug: "watches" } : null
  )
  const [products, setProducts] = useState<Product[]>(() =>
    isWatchesSlug ? getLocalPreviewWatches(WATCHES_CATEGORY_ID) : []
  )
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
  const [sortMethod, setSortMethod] = useState<string>(
    () => initialSnap?.filters?.sortMethod || "featured"
  )
  const [visibleCount, setVisibleCount] = useState<number>(
    () => (initialSnap?.visibleCount && initialSnap.visibleCount > 24 ? initialSnap.visibleCount : 24)
  )
  const [loading, setLoading] = useState(() => !isWatchesSlug)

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
          sortMethod,
        },
      })
    },
    [catalogKey, visibleCount, budgetRange, genderFilter, colorFilter, movementFilter, brandFilter, sortMethod]
  )

  const watchBrands = useMemo(
    () => (category?.slug?.toLowerCase() === "watches" ? getLocalWatchBrands() : []),
    [category]
  )
  const watchColors = useMemo(
    () => (category?.slug?.toLowerCase() === "watches" ? getLocalWatchColors() : []),
    [category]
  )

  const filteredProducts = useMemo(
    () =>
      filterCatalogItems(products, {
        budgetRange,
        genderFilter,
        colorFilter,
        movementFilter,
        brandFilter,
        sortMethod,
      }),
    [products, budgetRange, genderFilter, colorFilter, movementFilter, brandFilter, sortMethod]
  )

  const paginatedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  )

  useEffect(() => {
    const snap = pendingRestoreRef.current
    if (!snap || !snap.pendingRestore) return
    if (loading || paginatedProducts.length === 0) return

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
            pendingRestoreRef.current = null
            markCatalogSnapshotConsumed(catalogKey)
            return
          }
        }
        if (snap.scrollY > 0) {
          window.scrollTo({ top: snap.scrollY, behavior: "instant" as ScrollBehavior })
        }
        pendingRestoreRef.current = null
        markCatalogSnapshotConsumed(catalogKey)
      })
    })

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [catalogKey, loading, paginatedProducts.length])

  const resetFilters = () => {
    setBudgetRange("all")
    setGenderFilter("all")
    setColorFilter("all")
    setMovementFilter("all")
    setBrandFilter("all")
    setSortMethod("featured")
    setVisibleCount(24)
  }

  useEffect(() => {
    const run = async () => {
      if (!isWatchesSlug) setLoading(true)
      let cat: Category | null = null
      let rows: any[] | null = null

      try {
        const { data: catRow } = await supabase
          .from("categories")
          .select("id,name,slug")
          .eq("slug", slug)
          .single()
        cat = catRow
      } catch {}

      if (!cat && isWatchesSlug) {
        cat = { id: WATCHES_CATEGORY_ID, name: "Watches", slug: "watches" }
      }

      if (!cat) {
        setCategory(null)
        setLoading(false)
        return
      }
      setCategory(cat)

      try {
        const { data: pcData } = await supabase
          .from("product_categories")
          .select("product_id")
          .eq("category_id", cat.id)

        const productIds = (pcData || []).map((pc: any) => pc.product_id)

        let productsQuery = supabase
          .from("products")
          .select("id,name,price,compare_at_price,image_url,status,stock,variants,created_at,is_trending,category_id")
          .order("created_at", { ascending: false })

        if (productIds.length > 0) {
          productsQuery = productsQuery.or(
            `id.in.(${productIds.join(",")}),category_id.eq.${cat.id}`
          )
        } else {
          productsQuery = productsQuery.eq("category_id", cat.id)
        }

        const res = await productsQuery
        rows = res.data
      } catch {}

      if (cat.slug?.toLowerCase() === "watches") {
        const localPreview = getLocalPreviewWatches(cat.id)
        setProducts(mergeStorefrontCatalogProducts(localPreview, rows || [], cat.id))
      } else {
        setProducts((rows || []).filter((p: any) => p.status === "active"))
      }
      setLoading(false)
    }
    run()
  }, [slug, isWatchesSlug])

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-background flex items-center justify-center text-muted-foreground">
        Loading collection...
      </div>
    )
  }

  if (!category) {
    return (
      <div className="min-h-[70vh] bg-background text-foreground flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-serif font-bold mb-3">Category Not Found</h1>
        <p className="text-muted-foreground mb-6">
          This collection may have been moved or renamed.
        </p>
        <Button asChild className="rounded-xl">
          <Link href="/products">Browse All Products</Link>
        </Button>
      </div>
    )
  }

  const isWatchCategory = category.slug.toLowerCase() === "watches"

  return (
    <div className="min-h-screen bg-background text-foreground pt-3 sm:pt-6 pb-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <nav className="text-xs text-muted-foreground mb-3 sm:mb-5 flex items-center gap-2">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-foreground">
            Catalog
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">{category.name}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-4 sm:mb-6 border-b border-border pb-4 sm:pb-5">
          <div>
            <div className="text-primary text-[10px] sm:text-xs font-bold tracking-widest uppercase mb-1">
              Collection
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold font-serif">
              {category.name}
            </h1>
          </div>
          <div className="text-muted-foreground text-xs sm:text-sm">
            {filteredProducts.length} {filteredProducts.length === 1 ? "Product" : "Products"} Found
          </div>
        </div>

        {/* Compact Filter & Sort Bar (Collapsed until clicked!) */}
        <CatalogFiltersBar
          totalResults={filteredProducts.length}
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
          sortMethod={sortMethod}
          onSortChange={setSortMethod}
          onResetAll={resetFilters}
          showMovementAndBrand={isWatchCategory}
        />

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-10 md:gap-8">
          {paginatedProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              brandFallback={category.name}
              onBeforeNavigate={handleBeforeNavigate}
            />
          ))}
        </div>

        {filteredProducts.length > paginatedProducts.length && (
          <div className="mt-10 text-center space-y-3">
            <p className="text-xs text-muted-foreground font-medium">
              Showing {paginatedProducts.length} of {filteredProducts.length} items
            </p>
            <Button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 24)}
              className="rounded-full px-8 font-bold uppercase tracking-wider text-xs"
            >
              Load More ({filteredProducts.length - paginatedProducts.length} remaining)
            </Button>
          </div>
        )}

        {filteredProducts.length === 0 && (
          <div className="text-center py-20 bg-card rounded-2xl border border-border px-6">
            <div className="text-2xl font-bold mb-2">No Watches Match Your Filters</div>
            <p className="text-muted-foreground text-sm mb-5">
              Try clearing your filter selection to view more items.
            </p>
            <Button type="button" onClick={resetFilters} className="rounded-full">
              Reset All Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
