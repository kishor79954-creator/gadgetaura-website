"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, ArrowRight } from "lucide-react"
import Image from "next/image"
import { supabase } from "@/lib/supabaseClient"
import { formatINR } from "@/lib/constants"
import { getLocalPreviewWatches, WATCHES_CATEGORY_ID } from "@/lib/localPreviewWatches"
import { mergeStorefrontCatalogProducts } from "@/lib/catalogSync"

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"

type Product = {
  id: string
  name: string
  price: number
  image_url: string | null
}

export function SearchCommand() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [products, setProducts] = React.useState<Product[]>([])
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }

    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  React.useEffect(() => {
    if (open && products.length === 0) {
      const fetchProducts = async () => {
        setLoading(true)
        const { data } = await supabase
          .from("products")
          .select("id, name, price, image_url, status, stock, category_id, is_trending, compare_at_price")

        const merged = mergeStorefrontCatalogProducts(
          getLocalPreviewWatches(),
          data || [],
          WATCHES_CATEGORY_ID
        )
        setProducts(
          merged.map(({ id, name, price, image_url }) => ({
            id,
            name,
            price,
            image_url,
          }))
        )
        setLoading(false)
      }
      fetchProducts()
    }
  }, [open, products.length])

  const runCommand = React.useCallback((command: () => unknown) => {
    setOpen(false)
    command()
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="
          w-10 h-10
          flex items-center justify-center
          rounded-md
          text-white/80 hover:text-white
          hover:bg-white/10
          transition-colors cursor-pointer
        "
        aria-label="Search products"
      >
        <Search className="w-5 h-5" />
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search for watches, audio, gadgets..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>
            {loading ? "Loading products..." : "No results found."}
          </CommandEmpty>
          {query.trim() && (
            <CommandGroup heading="Catalog Search">
              <CommandItem
                value={`search-${query}`}
                onSelect={() =>
                  runCommand(() =>
                    router.push(`/products?q=${encodeURIComponent(query.trim())}`)
                  )
                }
                className="flex items-center justify-between py-2.5 cursor-pointer text-primary font-medium"
              >
                <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight className="w-4 h-4" />
              </CommandItem>
            </CommandGroup>
          )}
          <CommandGroup heading="Products">
            {products.map((product) => (
              <CommandItem
                key={product.id}
                value={product.name}
                onSelect={() =>
                  runCommand(() => router.push(`/products/detail/${product.id}`))
                }
                className="flex items-center gap-4 py-3 cursor-pointer"
              >
                <div className="relative w-10 h-10 rounded-md overflow-hidden bg-muted shrink-0 border border-border">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  ) : (
                    <Search className="w-4 h-4 m-auto text-muted-foreground mt-3" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="font-medium text-sm text-foreground">
                    {product.name}
                  </span>
                  <span className="text-xs text-muted-foreground font-medium">
                    {formatINR(product.price)}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
