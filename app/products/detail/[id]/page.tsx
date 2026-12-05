import type { Metadata } from "next"
import { notFound } from "next/navigation"
import ProductDetailClient from "@/components/product-detail-client"
import { createSupabasePublicClient } from "@/lib/supabaseServer"
import { STORE_DOMAIN, STORE_NAME } from "@/lib/constants"
import { isInStock } from "@/lib/pricing"
import { getLocalPreviewWatchById, getRelatedLocalWatches } from "@/lib/localWatchDetails"
import { getLocalWatchIdByUuid, resolveProductDbId } from "@/lib/catalogSync"

export const revalidate = 60

async function fetchProductData(id: string) {
  const mappedLocalId = getLocalWatchIdByUuid(id)
  const localWatch = getLocalPreviewWatchById(id) || (mappedLocalId ? getLocalPreviewWatchById(mappedLocalId) : null)
  const dbLookupId = resolveProductDbId(id)

  let dbProduct: any = null
  try {
    const supabase = createSupabasePublicClient()
    const { data } = await supabase
      .from("products")
      .select(`*, product_images ( image_url, sort_order )`)
      .eq("id", dbLookupId)
      .maybeSingle()
    dbProduct = data
  } catch {}

  if (dbProduct && dbProduct.status !== "active") {
    return null
  }

  if (localWatch) {
    const sortedExtra = (dbProduct?.product_images || [])
      .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
      .map((img: any) => img.image_url)

    const mergedImages = Array.from(
      new Set([
        ...(dbProduct?.image_url ? [dbProduct.image_url] : []),
        ...sortedExtra,
        ...(localWatch.allImages || []),
      ])
    ).filter(Boolean)

    const mergedProduct = {
      ...localWatch,
      ...(dbProduct
        ? {
            name: dbProduct.name ?? localWatch.name,
            description: dbProduct.description ?? localWatch.description,
            price: dbProduct.price !== undefined && dbProduct.price !== null ? Number(dbProduct.price) : localWatch.price,
            compare_at_price:
              dbProduct.compare_at_price !== undefined
                ? dbProduct.compare_at_price
                : localWatch.compare_at_price,
            stock: dbProduct.stock !== undefined && dbProduct.stock !== null ? Number(dbProduct.stock) : localWatch.stock,
            image_url: dbProduct.image_url || localWatch.image_url,
            is_trending:
              dbProduct.is_trending !== undefined && dbProduct.is_trending !== null
                ? Boolean(dbProduct.is_trending)
                : localWatch.is_trending,
            variants: dbProduct.variants?.length ? dbProduct.variants : localWatch.variants,
          }
        : {}),
      id: localWatch.id,
      allImages: mergedImages,
    }

    const relatedProducts = getRelatedLocalWatches(localWatch, 4)
    return {
      product: mergedProduct,
      category: { name: "Watches", slug: "watches" },
      relatedProducts,
    }
  }

  const product = dbProduct
  if (!product || product.status === "archived") {
    return null
  }

  const supabase = createSupabasePublicClient()
  const sortedExtra = (product.product_images || [])
    .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((img: any) => img.image_url)

  const primary = product.image_url || sortedExtra[0]
  const rawImages = primary ? [primary, ...sortedExtra] : sortedExtra
  const allImages = Array.from(new Set(rawImages)).filter(Boolean)

  let category: { name: string; slug: string } | null = null
  if (product.category_id) {
    const { data: cat } = await supabase
      .from("categories")
      .select("name, slug")
      .eq("id", product.category_id)
      .maybeSingle()
    if (cat) category = cat
  }

  const { data: related } = await supabase
    .from("products")
    .select("id, name, price, compare_at_price, image_url, stock")
    .eq("status", "active")
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(4)

  return {
    product: { ...product, allImages },
    category,
    relatedProducts: related || [],
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const data = await fetchProductData(id)

  if (!data) {
    return {
      title: "Product Not Found",
    }
  }

  const { product } = data
  const description =
    product.description?.slice(0, 155) ||
    `Shop ${product.name} at ${STORE_NAME}. Free Pan-India delivery & Cash on Delivery available.`
  const ogImage = product.allImages?.[0] || `${STORE_DOMAIN}/logo.png`

  return {
    title: product.name,
    description,
    openGraph: {
      title: `${product.name} | ${STORE_NAME}`,
      description,
      url: `${STORE_DOMAIN}/products/detail/${product.id}`,
      images: [{ url: ogImage, alt: product.name }],
    },
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const data = await fetchProductData(id)

  if (!data) {
    notFound()
  }

  const { product, category, relatedProducts } = data
  const firstVariantPrice =
    Array.isArray(product.variants) && product.variants[0]?.price
      ? Number(product.variants[0].price)
      : Number(product.price)

  return (
    <>
      <ProductDetailClient
        product={product}
        category={category}
        relatedProducts={relatedProducts}
      />

      {/* Server-rendered JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org/",
            "@type": "Product",
            name: product.name,
            image:
              product.allImages?.length > 0
                ? product.allImages
                : [product.image_url].filter(Boolean),
            description: product.description || `Premium gadget from ${STORE_NAME}`,
            sku: product.id,
            mpn: product.id,
            brand: {
              "@type": "Brand",
              name: STORE_NAME,
            },
            offers: {
              "@type": "Offer",
              url: `${STORE_DOMAIN}/products/detail/${product.id}`,
              priceCurrency: "INR",
              price: firstVariantPrice,
              priceValidUntil: new Date(
                new Date().setFullYear(new Date().getFullYear() + 1)
              )
                .toISOString()
                .split("T")[0],
              availability: isInStock(product.stock)
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
              itemCondition: "https://schema.org/NewCondition",
              seller: {
                "@type": "Organization",
                name: STORE_NAME,
                url: STORE_DOMAIN,
              },
              shippingDetails: {
                "@type": "OfferShippingDetails",
                shippingRate: {
                  "@type": "MonetaryAmount",
                  value: "0",
                  currency: "INR",
                },
                deliveryTime: {
                  "@type": "ShippingDeliveryTime",
                  handlingTime: {
                    "@type": "QuantitativeValue",
                    minValue: 0,
                    maxValue: 2,
                    unitCode: "DAY",
                  },
                  transitTime: {
                    "@type": "QuantitativeValue",
                    minValue: 3,
                    maxValue: 5,
                    unitCode: "DAY",
                  },
                },
                shippingDestination: {
                  "@type": "DefinedRegion",
                  addressCountry: "IN",
                },
              },
              hasMerchantReturnPolicy: {
                "@type": "MerchantReturnPolicy",
                returnPolicyCategory:
                  "https://schema.org/MerchantReturnFiniteReturnWindow",
                merchantReturnDays: 7,
                returnMethod: "https://schema.org/ReturnByMail",
                returnFees: "https://schema.org/FreeReturn",
              },
            },
          }),
        }}
      />
    </>
  )
}
