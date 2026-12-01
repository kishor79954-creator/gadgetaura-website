"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { supabase } from "@/lib/supabaseClient"
import { ArrowRight, Heart, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GlowCard } from "@/components/ui/spotlight-card"
import { useCart } from "@/app/context/Cart-Context"
import { useWishlist } from "@/app/context/WishlistContext"
import { formatINR } from "@/lib/constants"
import { normalizeStock } from "@/lib/pricing"
import { getLocalPreviewWatches, getLocalWatchBrands, WATCHES_CATEGORY_ID } from "@/lib/localPreviewWatches"
import { toast } from "sonner"

type Category = { id: string; name: string; slug: string }
type Product = {
  id: string
  name: string
  brand?: string
  movement?: string
  is_automatic?: boolean
  image_count?: number
  price: number
  compare_at_price: number | null
  image_url: string | null
  status?: string
  stock: number | null
  variants?: any[] | null
}

export default function CategoryProductsPage() {
  const { slug } = useParams<{ slug: string }>()
  const router = useRouter()
  const { addToCart, openCart } = useCart()
  const { toggleWishlist, isInWishlist } = useWishlist()

  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [movementFilter, setMovementFilter] = useState<"all" | "automatic" | "quartz">("all")
  const [brandFilter, setBrandFilter] = useState<string>("all")
  const [visibleCount, setVisibleCount] = useState(24)
  const [loading, setLoading] = useState(true)

  const watchBrands = useMemo(
    () => (category?.slug?.toLowerCase() === "watches" ? getLocalWatchBrands() : []),
    [category]
  )

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (movementFilter !== "all") {
        const isAuto =
          typeof p.is_automatic === "boolean"
            ? p.is_automatic
            : /\bautomatic\b/i.test(p.name)
        if (movementFilter === "automatic" && !isAuto) return false
        if (movementFilter === "quartz" && isAuto) return false
      }
      if (brandFilter !== "all") {
        if (p.brand) {
          if (p.brand !== brandFilter) return false
        } else if (!p.name.toLowerCase().includes(brandFilter.toLowerCase())) {
          return false
        }
      }
      return true
    })
  }, [products, movementFilter, brandFilter])

  const paginatedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  )

  useEffect(() => {
    const run = async () => {
      setLoading(true)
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

      if (!cat && slug?.toLowerCase() === "watches") {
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
          .select("id,name,price,compare_at_price,image_url,status,stock,variants")
          .eq("status", "active")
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

      const localPreview =
        cat.slug?.toLowerCase() === "watches" ? getLocalPreviewWatches(cat.id) : []
      setProducts([...localPreview, ...(rows || [])])
      setLoading(false)
    }
    run()
  }, [slug])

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

  return (
    <div className="min-h-screen bg-background text-foreground pt-6 pb-20 px-6">
      <div className="max-w-7xl mx-auto">
        <nav className="text-xs text-muted-foreground mb-6 flex items-center gap-2">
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

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 border-b border-border pb-6">
          <div>
            <div className="text-primary text-xs font-bold tracking-widest uppercase mb-2">
              Collection
            </div>
            <h1 className="text-4xl md:text-5xl font-bold font-serif">{category.name}</h1>
          </div>
          <div className="text-muted-foreground text-sm">
            {filteredProducts.length} {filteredProducts.length === 1 ? "Product" : "Products"} Found
          </div>
        </div>

        {watchBrands.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    movementFilter === m.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-input text-muted-foreground hover:text-foreground"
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
                <option value="all">All Brands ({watchBrands.length})</option>
                {watchBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {paginatedProducts.map((p) => {
            const stock = normalizeStock(p.stock)
            const soldOut = stock === 0
            const hasVariants = Array.isArray(p.variants) && p.variants.length > 0

            return (
              <div key={p.id} className="h-full">
                <GlowCard
                  glowColor="amber"
                  customSize={true}
                  className="flex flex-col h-full w-full !p-0 overflow-hidden group border-border bg-card"
                >
                  <Link
                    href={`/products/detail/${p.id}`}
                    className="relative aspect-square w-full overflow-hidden bg-muted block"
                  >
                    <button
                      type="button"
                      aria-label="Toggle wishlist"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleWishlist(p)
                      }}
                      className="absolute top-3 right-3 z-30 bg-black/45 hover:bg-black/65 backdrop-blur-md p-2 rounded-full transition-all"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isInWishlist(p.id) ? "fill-red-500 text-red-500" : "text-white"
                        }`}
                      />
                    </button>

                    {p.image_url ? (
                      <Image
                        src={p.image_url}
                        alt={p.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">
                        No Image
                      </div>
                    )}
                    {soldOut && (
                      <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="bg-neutral-800 text-white text-xs font-bold uppercase px-3 py-1 rounded">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </Link>

                  <div className="p-4 sm:p-6 flex flex-col flex-grow">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-primary text-[11px] font-bold tracking-widest uppercase">
                        {p.brand || category.name}
                      </span>
                      {p.is_automatic && (
                        <span className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          Automatic
                        </span>
                      )}
                    </div>

                    <Link href={`/products/detail/${p.id}`}>
                      <h3 className="text-base sm:text-xl font-semibold mb-2 text-card-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {p.name}
                      </h3>
                    </Link>

                    <div className="flex items-baseline gap-2 mb-5">
                      <span className="text-lg font-bold text-card-foreground">
                        {formatINR(p.price)}
                      </span>
                      {p.compare_at_price && p.compare_at_price > p.price && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatINR(p.compare_at_price)}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto grid grid-cols-[1fr_auto] gap-2.5">
                      <Button
                        disabled={soldOut}
                        variant="cta"
                        size="cta-sm"
                        className="uppercase tracking-wider shadow-md"
                        onClick={() => {
                          if (soldOut) return
                          if (hasVariants) {
                            router.push(`/products/detail/${p.id}`)
                            return
                          }
                          addToCart(p)
                          toast.success(`${p.name} added to cart`, {
                            action: { label: "View Cart", onClick: openCart },
                          })
                        }}
                      >
                        <ShoppingCart className="w-4 h-4 mr-1.5" />
                        {soldOut ? "Sold Out" : hasVariants ? "Options" : "Add"}
                      </Button>

                      <Button
                        asChild
                        variant="outline"
                        size="icon"
                        className="border-border hover:bg-muted"
                      >
                        <Link href={`/products/detail/${p.id}`} aria-label={`View ${p.name}`}>
                          <ArrowRight className="w-5 h-5 text-foreground" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </GlowCard>
              </div>
            )
          })}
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
          <div className="text-center py-20 bg-card rounded-2xl border border-border">
            <div className="text-2xl font-bold mb-2">Coming Soon</div>
            <p className="text-muted-foreground">
              New products are being added to this collection.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
