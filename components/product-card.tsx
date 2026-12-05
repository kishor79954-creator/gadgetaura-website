"use client"

import { memo, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Heart, Plus, Check } from "lucide-react"
import { useWishlist } from "@/app/context/WishlistContext"
import { useCart } from "@/app/context/Cart-Context"
import { formatINR } from "@/lib/constants"
import { isWatchProduct, normalizeStock } from "@/lib/pricing"
import { trackStorefrontEvent } from "@/lib/analytics"
import { toast } from "sonner"

export type StorefrontProduct = {
  id: string
  name: string
  brand?: string | null
  movement?: string | null
  is_automatic?: boolean | null
  image_count?: number | null
  price: number
  compare_at_price?: number | null
  image_url: string | null
  stock?: number | null
  stock_count?: number | null
  is_trending?: boolean | null
  variants?: any[] | null
}

type ProductCardProps = {
  product: StorefrontProduct
  brandFallback?: string
  imageSizes?: string
  onBeforeNavigate?: (productId: string) => void
}

function resolveCapsuleLabel(product: StorefrontProduct, soldOut: boolean, stock: number): string | null {
  if (soldOut) return "Sold Out"

  const movementLabel = product.is_automatic
    ? "Automatic"
    : product.movement
      ? product.movement.includes("Quartz")
        ? "Quartz"
        : product.movement
      : stock > 0 && stock <= 5
        ? `Only ${stock} Left`
        : product.is_trending
          ? "Trending"
          : null

  const photoCountLabel =
    typeof product.image_count === "number" && product.image_count > 1
      ? `${product.image_count} Photos`
      : null

  const parts = [movementLabel, photoCountLabel].filter(Boolean)
  return parts.length > 0 ? parts.join(" • ") : null
}

function ProductCardBase({
  product,
  brandFallback,
  imageSizes = "(max-width: 768px) 50vw, 33vw",
  onBeforeNavigate,
}: ProductCardProps) {
  const router = useRouter()
  const { toggleWishlist, isInWishlist } = useWishlist()
  const { addToCart, openCart } = useCart()
  const [justAdded, setJustAdded] = useState(false)

  const isWatch =
    Boolean(product.is_automatic || product.movement) ||
    isWatchProduct({ id: product.id, name: product.name })

  const rawStock = product.stock ?? product.stock_count
  const stock = normalizeStock(rawStock)
  const soldOut = stock === 0
  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0
  const saved = isInWishlist(product.id)

  const discountPct =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
      : 0

  const brandText = (product.brand || brandFallback || "").trim()
  const capsuleLabel = resolveCapsuleLabel(product, soldOut, stock)

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWishlist(product)
    toast.success(
      saved ? `${product.name} removed from wishlist` : `${product.name} saved to wishlist`
    )
  }

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (soldOut) return

    if (hasVariants) {
      onBeforeNavigate?.(product.id)
      trackStorefrontEvent({
        type: "click",
        productId: product.id,
        productName: product.name,
        isWatch,
      })
      router.push(`/products/detail/${product.id}`)
      return
    }

    addToCart(product)
    trackStorefrontEvent({
      type: "cart",
      productId: product.id,
      productName: product.name,
      isWatch,
    })
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1200)

    toast.success(`${product.name} added to cart`, {
      action: { label: "View Cart", onClick: openCart },
    })
  }

  return (
    <Link
      href={`/products/detail/${product.id}`}
      data-product-id={product.id}
      onClick={() => {
        onBeforeNavigate?.(product.id)
        trackStorefrontEvent({
          type: "click",
          productId: product.id,
          productName: product.name,
          isWatch,
        })
      }}
      className="card-lazy-visibility group relative flex flex-col w-full h-full text-left cursor-pointer focus:outline-none"
      style={{ touchAction: "pan-y" }}
    >
      {/* Borderless Glass Studio Image Tile (GPU-light translucent frost without expensive per-card blur passes) */}
      <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 ring-1 ring-black/[0.05] dark:ring-white/10 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.10)] dark:shadow-[0_10px_22px_-10px_rgba(0,0,0,0.45)]">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes={imageSizes}
            className="object-cover transition-transform duration-300 ease-out md:group-hover:scale-[1.03] pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/50 text-xs">
            No Image
          </div>
        )}

        {soldOut && (
          <div className="absolute inset-0 bg-background/60 z-10 pointer-events-none" />
        )}

        {/* Top-Right Translucent Frosted Wishlist Circle */}
        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={handleWishlistClick}
          className="absolute top-2.5 right-2.5 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/90 hover:bg-white dark:bg-neutral-900/85 dark:hover:bg-neutral-900 border border-white/80 dark:border-white/15 shadow-sm transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              saved ? "fill-red-500 text-red-500" : "text-neutral-700 dark:text-white"
            }`}
          />
        </button>

        {/* Bottom Translucent Frosted Glass Capsule */}
        {capsuleLabel && (
          <div className="absolute bottom-2.5 inset-x-2.5 z-20 flex justify-center pointer-events-none">
            <span className="max-w-full truncate rounded-full bg-white/90 dark:bg-neutral-900/85 border border-white/85 dark:border-white/15 px-3 py-1 text-[10px] sm:text-[11px] font-medium tracking-tight text-neutral-800 dark:text-neutral-100 shadow-sm">
              {capsuleLabel}
            </span>
          </div>
        )}
      </div>

      {/* Direct-on-Canvas Typography & Royal Blue Amount + Emerald/Gold CTA */}
      <div className="pt-2.5 sm:pt-3 px-0.5 flex flex-col flex-1">
        {brandText && (
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground leading-none mb-1 truncate">
            {brandText}
          </span>
        )}

        <h3 className="text-[14px] sm:text-[16px] font-semibold leading-[1.28] tracking-tight text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors line-clamp-2 min-h-[36px] sm:min-h-[41px]">
          {product.name}
        </h3>

        <div className="mt-auto pt-2 sm:pt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap pointer-events-none">
            <span className="text-[16px] sm:text-[18px] font-bold tracking-tight tabular-nums text-[#0F2A56] dark:text-[#60A5FA] leading-none">
              {formatINR(product.price)}
            </span>
            {discountPct > 0 && (
              <span className="text-[11px] sm:text-[12px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                -{discountPct}%
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={soldOut}
            aria-label={
              soldOut
                ? "Sold Out"
                : hasVariants
                  ? `Select options for ${product.name}`
                  : `Add ${product.name} to cart`
            }
            title={soldOut ? "Sold Out" : hasVariants ? "Choose Options" : "Quick Add to Cart"}
            className={`flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-transform duration-150 shadow-sm relative z-30 ${
              soldOut
                ? "bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                : justAdded
                  ? "bg-emerald-600 text-white border border-emerald-400/50 scale-105 cursor-pointer"
                  : "bg-[#064E3B] text-[#F5DC8B] border border-[#D4AF37]/50 hover:bg-[#053D2E] dark:bg-[#0B5D46] dark:text-[#FCE79C] dark:border-[#E5C158]/50 hover:scale-105 active:scale-95 cursor-pointer"
            }`}
          >
            {justAdded ? (
              <Check className="w-4 h-4 stroke-[2.4]" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.3]" />
            )}
          </button>
        </div>
      </div>
    </Link>
  )
}

export const ProductCard = memo(ProductCardBase)
