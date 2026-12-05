"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ProductCard } from "@/components/product-card"
import { useRouter } from "next/navigation"
import {
  ShoppingCart,
  Heart,
  Truck,
  ShieldCheck,
  Star,
  Share2,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Tag,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import ProductImageGallery from "@/components/product-image-gallery"
import { useCart } from "@/app/context/Cart-Context"
import { useWishlist } from "@/app/context/WishlistContext"
import { COD_ADVANCE, DELIVERY_WINDOW_DAYS, formatINR } from "@/lib/constants"
import { isWatchProduct, normalizeStock } from "@/lib/pricing"
import { trackStorefrontEvent } from "@/lib/analytics"
import { toast } from "sonner"

type ProductDetailProps = {
  product: any
  category?: { name: string; slug: string } | null
  relatedProducts?: any[]
}

export default function ProductDetailClient({
  product,
  category,
  relatedProducts = [],
}: ProductDetailProps) {
  const router = useRouter()
  const { addToCart, buyNow, openCart, promoCode, setPromoCode } = useCart()
  const { toggleWishlist, isInWishlist } = useWishlist()
  const isWatch = isWatchProduct({
    id: product.id,
    name: product.name,
    category_id: product.category_id,
    categoryIds: product.categoryIds,
  })

  useEffect(() => {
    trackStorefrontEvent({
      type: "view",
      path: `/products/detail/${product.id}`,
      productId: product.id,
      productName: product.name,
      isWatch,
    })
  }, [product.id, product.name, isWatch])

  const variants: any[] = Array.isArray(product.variants) ? product.variants : []
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants.length > 0 ? variants[0].name : null
  )
  const [displayedImage, setDisplayedImage] = useState<string | null>(
    variants.length > 0
      ? variants[0].image_url || product.image_url || null
      : product.image_url || product.allImages?.[0] || null
  )

  const [pincode, setPincode] = useState("")
  const [pincodeMsg, setPincodeMsg] = useState<{
    ok: boolean
    text: string
  } | null>(null)

  const currentVariant = variants.find((v: any) => v.name === selectedVariantId)
  const currentStock = currentVariant
    ? normalizeStock(currentVariant.stock)
    : normalizeStock(product.stock)
  const displayPrice =
    currentVariant && currentVariant.price
      ? Number(currentVariant.price)
      : Number(product.price)

  const discountPercentage =
    product.compare_at_price && product.compare_at_price > displayPrice
      ? Math.round(
          ((product.compare_at_price - displayPrice) / product.compare_at_price) *
            100
        )
      : 0

  const galleryImages = displayedImage
    ? Array.from(new Set([displayedImage, ...(product.allImages || [])]))
    : product.allImages || []

  const handleVariantSelect = (variant: any) => {
    setSelectedVariantId(variant.name)
    if (variant.image_url) {
      setDisplayedImage(variant.image_url)
    }
  }

  const handleAddToCart = () => {
    if (currentStock <= 0) return
    addToCart({
      ...product,
      price: displayPrice,
      selectedVariant: selectedVariantId,
      image_url: displayedImage || product.image_url,
    })
    trackStorefrontEvent({
      type: "cart",
      path: `/products/detail/${product.id}`,
      productId: product.id,
      productName: product.name,
      isWatch,
    })
    toast.success(
      `${product.name}${selectedVariantId ? ` (${selectedVariantId})` : ""} added to cart`,
      {
        action: {
          label: "View Cart",
          onClick: openCart,
        },
      }
    )
  }

  const handleExpressCheckout = () => {
    if (currentStock <= 0) return
    trackStorefrontEvent({
      type: "cart",
      path: `/products/detail/${product.id}`,
      productId: product.id,
      productName: product.name,
      isWatch,
    })
    buyNow({
      ...product,
      price: displayPrice,
      selectedVariant: selectedVariantId,
      image_url: displayedImage || product.image_url,
    })
    router.push("/checkout")
  }

  const handleShare = async () => {
    const shareUrl = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl })
      } else {
        await navigator.clipboard.writeText(shareUrl)
        toast.success("Product link copied to clipboard")
      }
    } catch {
      // User cancelled native share
    }
  }

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = pincode.trim()
    if (!/^\d{6}$/.test(clean) || clean.startsWith("0")) {
      setPincodeMsg({
        ok: false,
        text: "Please enter a valid 6-digit Indian pincode.",
      })
      return
    }
    setPincodeMsg({
      ok: true,
      text: `Deliverable to ${clean} in ${DELIVERY_WINDOW_DAYS} • Free Shipping & COD (₹${COD_ADVANCE} advance) available`,
    })
  }

  return (
    <div className="min-h-screen text-foreground px-4 sm:px-6 lg:px-12 pb-20 pt-4 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumb */}
        <nav className="text-xs text-muted-foreground mb-6 flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-foreground transition-colors">
            Catalog
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                href={`/products?category=${category.slug}`}
                className="hover:text-foreground transition-colors"
              >
                {category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-[220px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
          {/* LEFT: Gallery */}
          <div className="relative">
            {product.is_trending && (
              <span className="absolute top-4 left-4 z-20 bg-blue-600 text-white text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider shadow">
                Trending 🔥
              </span>
            )}
            <ProductImageGallery images={galleryImages} />
          </div>

          {/* RIGHT: Product Details */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                      currentStock === 0
                        ? "bg-destructive/10 text-destructive border-destructive/20"
                        : currentStock <= 5
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                    }`}
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    {currentStock === 0
                      ? "Out of Stock"
                      : currentStock <= 5
                      ? `Only ${currentStock} Left in Stock`
                      : "In Stock • Ready to Dispatch"}
                  </span>
                  {product.movement && (
                    <span
                      className={`inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider ${
                        product.is_automatic
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {product.movement}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Share product"
                    onClick={handleShare}
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Toggle wishlist"
                    onClick={() => {
                      const already = isInWishlist(product.id)
                      toggleWishlist(product)
                      toast.success(
                        already
                          ? "Removed from wishlist"
                          : "Added to your wishlist"
                      )
                    }}
                  >
                    <Heart
                      className={`w-5 h-5 transition-colors ${
                        isInWishlist(product.id)
                          ? "fill-red-500 text-red-500"
                          : ""
                      }`}
                    />
                  </Button>
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 font-serif tracking-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-3xl font-bold text-foreground">
                  {formatINR(displayPrice)}
                </span>
                {product.compare_at_price > displayPrice && (
                  <span className="text-lg text-muted-foreground line-through">
                    {formatINR(product.compare_at_price)}
                  </span>
                )}
                {discountPercentage > 0 && (
                  <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">
                    Save {discountPercentage}%
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Inclusive of all taxes • Free Pan-India Delivery
              </p>

              {isWatch && (
                <div className="mt-4 rounded-xl border border-border/80 bg-stone-50/90 dark:bg-zinc-900/50 p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A7B2C] dark:text-[#D4AF37]">
                      <Tag className="w-3.5 h-3.5" />
                      Collector Privilege
                    </span>
                    <span className="text-xs font-semibold text-[#0F2A56] dark:text-sky-300">
                      With WATCH500: {formatINR(Math.max(1, displayPrice - 500))}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { code: "WATCH500", title: "₹500 OFF", desc: "On 1 Watch (Quartz & Auto)" },
                      { code: "PAIR1500", title: "₹1,500 OFF", desc: "On Any 2+ Watches" },
                    ].map((offer) => {
                      const applied = promoCode?.toUpperCase() === offer.code
                      return (
                        <button
                          key={offer.code}
                          type="button"
                          onClick={() => {
                            setPromoCode(offer.code)
                            toast.success(
                              offer.code === "WATCH500"
                                ? `Coupon WATCH500 applied — ₹500 OFF will show in Cart & Checkout!`
                                : `Coupon PAIR1500 selected — Add 2 watches to save ₹1,500 at Checkout!`
                            )
                          }}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                            applied
                              ? "bg-[#064E3B] text-white border-[#064E3B] shadow-sm"
                              : "bg-card hover:border-[#D4AF37]/70 border-border text-foreground"
                          }`}
                        >
                          <div>
                            <div
                              className={`text-xs font-bold tracking-wide ${
                                applied ? "text-[#F5DC8B]" : "text-foreground"
                              }`}
                            >
                              <span className="font-mono">{offer.code}</span> · {offer.title}
                            </div>
                            <div
                              className={`text-[10px] ${
                                applied ? "text-emerald-100" : "text-muted-foreground"
                              }`}
                            >
                              {offer.desc}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full shrink-0 ${
                              applied
                                ? "bg-white/15 text-white inline-flex items-center gap-1"
                                : "border border-border bg-muted/50 text-foreground"
                            }`}
                          >
                            {applied ? (
                              <>
                                <Check className="w-3 h-3" /> Applied
                              </>
                            ) : (
                              "Apply"
                            )}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* VARIANTS */}
            {variants.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-border">
                <span className="text-sm font-medium block">
                  Available Options:{" "}
                  <span className="text-primary font-semibold">
                    {selectedVariantId}
                  </span>
                </span>
                <div className="flex flex-wrap gap-3">
                  {variants.map((variant: any) => {
                    const vStock = normalizeStock(variant.stock)
                    const isSelected = selectedVariantId === variant.name
                    return (
                      <button
                        type="button"
                        key={variant.name}
                        onClick={() => handleVariantSelect(variant)}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                      >
                        <div
                          className={`relative w-16 h-16 rounded-xl border-2 overflow-hidden transition-all ${
                            isSelected
                              ? "border-primary ring-2 ring-primary/20 scale-105"
                              : "border-border group-hover:border-primary/50"
                          }`}
                        >
                          {variant.image_url ? (
                            <img
                              src={variant.image_url}
                              alt={variant.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-muted flex items-center justify-center text-xs font-medium">
                              {variant.name.substring(0, 3)}
                            </div>
                          )}
                          {vStock === 0 && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-[9px] font-bold text-white uppercase">
                              Sold
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-xs font-medium capitalize ${
                            isSelected
                              ? "text-primary font-semibold"
                              : "text-muted-foreground"
                          }`}
                        >
                          {variant.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                onClick={handleAddToCart}
                variant="outline"
                disabled={currentStock <= 0}
                className="flex-1 h-14 text-base rounded-xl border-primary/30 hover:bg-primary/5 text-primary font-bold"
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                {currentStock > 0 ? "Add to Cart" : "Out of Stock"}
              </Button>
              <Button
                type="button"
                variant="cta"
                disabled={currentStock <= 0}
                className="flex-1 h-14 text-base rounded-xl shadow-lg transition-all hover:scale-[1.01] font-bold"
                onClick={handleExpressCheckout}
              >
                Buy Now
              </Button>
            </div>

            {/* PINCODE DELIVERY CHECKER */}
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <MapPin className="w-4 h-4 text-primary" />
                Check Delivery &amp; COD Availability
              </div>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <Input
                  value={pincode}
                  onChange={(e) => {
                    setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    setPincodeMsg(null)
                  }}
                  placeholder="Enter 6-digit pincode (e.g. 500081)"
                  maxLength={6}
                  className="h-10 bg-background"
                />
                <Button type="submit" variant="secondary" className="h-10 px-5 font-semibold">
                  Check
                </Button>
              </form>
              {pincodeMsg && (
                <p
                  className={`text-xs font-medium flex items-center gap-1.5 ${
                    pincodeMsg.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive"
                  }`}
                >
                  {pincodeMsg.ok && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  {pincodeMsg.text}
                </p>
              )}
            </div>

            {/* TRUST BADGES */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center text-center gap-1.5 p-3.5 bg-card rounded-xl border border-border shadow-sm">
                <Truck className="w-5 h-5 text-primary" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  Free Shipping
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 p-3.5 bg-card rounded-xl border border-border shadow-sm">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  7-Day Returns
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 p-3.5 bg-card rounded-xl border border-border shadow-sm">
                <Star className="w-5 h-5 text-primary" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  1-Year Warranty
                </span>
              </div>
            </div>

            {/* TABBED PRODUCT DETAILS */}
            <Tabs defaultValue="overview" className="pt-4 border-t border-border">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="shipping">Shipping</TabsTrigger>
                <TabsTrigger value="warranty">Warranty</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="pt-4 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {product.description
                  ? product.description
                  : "Experience premium quality with this curated GadgetAura product. Engineered for reliability, modern aesthetics, and everyday performance."}
              </TabsContent>

              <TabsContent value="shipping" className="pt-4 text-sm text-muted-foreground space-y-2">
                <p>
                  <strong className="text-foreground">Dispatch Time:</strong>{" "}
                  Orders ship within 1–2 business days from Hyderabad.
                </p>
                <p>
                  <strong className="text-foreground">Delivery Window:</strong>{" "}
                  {DELIVERY_WINDOW_DAYS} across India (Free Standard Shipping).
                </p>
                <p>
                  <strong className="text-foreground">Cash on Delivery:</strong>{" "}
                  Available on all orders with a ₹{COD_ADVANCE} advance via Razorpay.
                </p>
              </TabsContent>

              <TabsContent value="warranty" className="pt-4 text-sm text-muted-foreground space-y-2">
                <p>
                  <strong className="text-foreground">7-Day Return Window:</strong>{" "}
                  Eligible for unused items in original packaging.
                </p>
                <p>
                  <strong className="text-foreground">Quality Guarantee:</strong>{" "}
                  Inspected before dispatch with 1-year manufacturer defect coverage.
                </p>
                <p>
                  Need assistance? Email{" "}
                  <a
                    href="mailto:customersupport@gadgetaura.in"
                    className="text-primary underline"
                  >
                    customersupport@gadgetaura.in
                  </a>
                  .
                </p>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-12 border-t border-border">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-primary text-xs uppercase tracking-[0.3em] font-bold mb-1">
                  More from GadgetAura
                </p>
                <h2 className="text-2xl md:text-3xl font-serif font-bold">
                  You May Also Like
                </h2>
              </div>
              <Link
                href="/products"
                className="text-sm font-semibold text-primary hover:underline"
              >
                View All
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-7 sm:gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  brandFallback={category?.name}
                  imageSizes="(max-width: 768px) 50vw, 25vw"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
