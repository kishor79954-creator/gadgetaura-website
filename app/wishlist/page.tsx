"use client"

import { useWishlist } from "@/app/context/WishlistContext"
import { Button } from "@/components/ui/button"
import { ProductCard } from "@/components/product-card"
import { HeartCrack, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function WishlistPage() {
  const { items } = useWishlist()

  return (
    <div className="min-h-screen pt-6 pb-24 px-4 md:px-6 text-foreground bg-background transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <Link
          href="/products"
          className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Continue Shopping
        </Link>
        <div className="flex items-center justify-between mb-10">
          <h1 className="text-3xl md:text-5xl font-bold font-serif text-primary">
            Your Wishlist
          </h1>
          <span className="text-muted-foreground font-medium bg-muted px-4 py-1.5 rounded-full text-sm">
            {items.length} {items.length === 1 ? "Item" : "Items"}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-24 flex flex-col items-center border border-dashed border-border rounded-2xl bg-card/50">
            <HeartCrack className="w-16 h-16 text-muted-foreground/30 mb-6" />
            <h2 className="text-2xl font-bold mb-3 text-foreground">
              Your wishlist is empty
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Save your favorite gadgets here to easily find them later or add them to your cart when you&apos;re ready.
            </p>
            <Button asChild size="lg" className="rounded-xl px-8 shadow-lg shadow-primary/20">
              <Link href="/products">Explore Gadgets</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-6">
            {items.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                brandFallback="Saved"
                imageSizes="(max-width: 768px) 50vw, 25vw"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
