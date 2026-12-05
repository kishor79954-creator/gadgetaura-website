import { NextResponse } from "next/server"
import Razorpay from "razorpay"
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabaseServer"
import { calculatePaymentAmounts, evaluatePromoCode, normalizeStock } from "@/lib/pricing"
import { signOrderToken } from "@/lib/orderTokens"
import { getLocalPreviewWatchById } from "@/lib/localWatchDetails"
import { resolveProductDbId } from "@/lib/catalogSync"

export const dynamic = "force-dynamic"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type IncomingItem = {
  productId: string
  variantName?: string | null
  quantity: number
}

type IncomingAddress = {
  firstName: string
  lastName: string
  email: string
  phone: string
  hno: string
  area: string
  landmark?: string | null
  city: string
  state: string
  pincode: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\d{10}$/
const PINCODE_RE = /^\d{6}$/

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const rawItems: IncomingItem[] = Array.isArray(body?.items) ? body.items : []
    const address: IncomingAddress = body?.address || {}
    const paymentMethod: "UPI" | "COD" = body?.paymentMethod === "COD" ? "COD" : "UPI"
    const promoCodeInput: string = typeof body?.promoCode === "string" ? body.promoCode : ""

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 })
    }

    const firstName = (address.firstName || "").trim()
    const lastName = (address.lastName || "").trim()
    const email = (address.email || "").trim().toLowerCase()
    const phoneDigits = (address.phone || "").replace(/\D/g, "").slice(-10)
    const hno = (address.hno || "").trim()
    const area = (address.area || "").trim()
    const landmark = (address.landmark || "").trim() || null
    const city = (address.city || "").trim()
    const state = (address.state || "").trim()
    const pincode = (address.pincode || "").trim()

    if (!firstName || !lastName || !hno || !area || !city || !state) {
      return NextResponse.json(
        { error: "Please complete all required contact and delivery address fields" },
        { status: 400 }
      )
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 })
    }
    if (!PHONE_RE.test(phoneDigits)) {
      return NextResponse.json({ error: "Mobile number must be 10 digits" }, { status: 400 })
    }
    if (!PINCODE_RE.test(pincode)) {
      return NextResponse.json({ error: "Pincode must be exactly 6 digits" }, { status: 400 })
    }

    const ssrClient = await createSupabaseServerClient()
    const dbClient = createSupabaseAdminClient() || ssrClient

    const {
      data: { user },
    } = await ssrClient.auth.getUser()

    const productIds = Array.from(new Set(rawItems.map((i) => String(i.productId || "").trim()).filter(Boolean)))
    if (productIds.length === 0) {
      return NextResponse.json({ error: "No valid products provided" }, { status: 400 })
    }

    const resolvedPairs = productIds.map((id) => ({
      requestedId: id,
      dbId: resolveProductDbId(id),
    }))
    const dbProductIds = Array.from(new Set(resolvedPairs.map((pair) => pair.dbId)))

    let dbProducts: any[] = []
    if (dbProductIds.length > 0) {
      const { data: products, error: prodError } = await dbClient
        .from("products")
        .select("id, name, price, stock, status, variants, image_url, category_id")
        .in("id", dbProductIds)

      if (prodError || !products) {
        return NextResponse.json(
          { error: "Unable to verify catalog prices right now" },
          { status: 500 }
        )
      }
      dbProducts = products
    }

    const dbByLowerId = new Map(dbProducts.map((p: any) => [String(p.id).toLowerCase(), p]))
    const productMap = new Map<string, any>()
    for (const pair of resolvedPairs) {
      const dbRow = dbByLowerId.get(pair.dbId.toLowerCase())
      if (dbRow) {
        productMap.set(pair.requestedId, dbRow)
      } else if (!UUID_RE.test(pair.requestedId)) {
        const catalogWatch = getLocalPreviewWatchById(pair.requestedId)
        if (catalogWatch) productMap.set(pair.requestedId, catalogWatch)
      }
    }

    const verifiedItems: {
      product_id: string
      product_name: string
      variant_name: string | null
      quantity: number
      price: number
      image_url: string | null
    }[] = []

    let subtotal = 0

    for (const item of rawItems) {
      const pid = String(item.productId || "").trim()
      const qty = Math.floor(Number(item.quantity || 0))
      if (!pid || qty <= 0 || qty > 25) {
        return NextResponse.json({ error: "Invalid item quantity" }, { status: 400 })
      }

      const product: any = productMap.get(pid)
      if (!product || product.status !== "active") {
        return NextResponse.json(
          { error: "One or more items in your cart are no longer available" },
          { status: 400 }
        )
      }

      const variantName = item.variantName ? String(item.variantName).trim() : null
      let unitPrice = Number(product.price)
      let availableStock = normalizeStock(product.stock)
      let itemImage = product.image_url || null

      if (variantName && Array.isArray(product.variants)) {
        const matchedVariant = product.variants.find(
          (v: any) => String(v.name).toLowerCase() === variantName.toLowerCase()
        )
        if (!matchedVariant) {
          return NextResponse.json(
            { error: `Variant "${variantName}" is unavailable for ${product.name}` },
            { status: 400 }
          )
        }
        if (matchedVariant.price !== null && matchedVariant.price !== undefined && Number(matchedVariant.price) > 0) {
          unitPrice = Number(matchedVariant.price)
        }
        if (matchedVariant.stock !== null && matchedVariant.stock !== undefined) {
          availableStock = normalizeStock(matchedVariant.stock)
        }
        if (matchedVariant.image_url) {
          itemImage = matchedVariant.image_url
        }
      }

      if (availableStock < qty) {
        return NextResponse.json(
          {
            error:
              availableStock === 0
                ? `${product.name}${variantName ? ` (${variantName})` : ""} is currently out of stock`
                : `Only ${availableStock} left for ${product.name}${variantName ? ` (${variantName})` : ""}`,
          },
          { status: 400 }
        )
      }

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return NextResponse.json({ error: `Invalid price for ${product.name}` }, { status: 400 })
      }

      subtotal += unitPrice * qty
      verifiedItems.push({
        product_id: pid,
        product_name: variantName ? `${product.name} (${variantName})` : product.name,
        variant_name: variantName,
        quantity: qty,
        price: unitPrice,
        image_url: itemImage,
      })
    }

    const promo = promoCodeInput
      ? evaluatePromoCode(
          promoCodeInput,
          subtotal,
          verifiedItems.map((it) => {
            const p: any = productMap.get(it.product_id)
            return {
              id: it.product_id,
              product_id: it.product_id,
              name: it.product_name,
              price: it.price,
              quantity: it.quantity,
              category_id: p?.category_id ?? null,
              categoryIds: p?.categoryIds ?? null,
            }
          })
        )
      : null
    if (promoCodeInput.trim() && promo && !promo.valid) {
      return NextResponse.json({ error: promo.error || "Invalid promo code" }, { status: 400 })
    }

    const discount = promo?.valid ? promo.discount : 0
    const totalAmount = Math.max(1, Math.round(subtotal - discount))
    const { payNow, payOnDelivery } = calculatePaymentAmounts(totalAmount, paymentMethod)

    const formattedAddress = `${hno}, ${area}${landmark ? `, ${landmark}` : ""}, ${city}, ${state} - ${pincode}`
    const addressPayload = {
      first_name: firstName,
      last_name: lastName,
      email,
      phone: phoneDigits,
      hno,
      area,
      landmark,
      city,
      state,
      pincode,
      formatted: formattedAddress,
      promo_code: promo?.valid ? promo.code : null,
      discount_amount: discount,
    }

    const { data: orderData, error: orderError } = await dbClient
      .from("orders")
      .insert([
        {
          user_id: user?.id || null,
          customer_email: email,
          total_amount: totalAmount,
          status: "pending",
          payment_method: paymentMethod,
          Address: addressPayload,
        },
      ])
      .select("id")
      .single()

    if (orderError || !orderData) {
      throw new Error(orderError?.message || "Failed to create order")
    }

    const orderItemsPayload = verifiedItems.map((it) => {
      const resolvedProd = productMap.get(it.product_id)
      const resolvedId = resolvedProd?.id ? String(resolvedProd.id) : it.product_id
      return {
        order_id: orderData.id,
        product_id: UUID_RE.test(resolvedId) ? resolvedId : null,
        product_name: it.product_name,
        quantity: it.quantity,
        price: it.price,
      }
    })

    const { error: itemsError } = await dbClient.from("order_items").insert(orderItemsPayload)
    if (itemsError) {
      throw new Error("Failed to save order items: " + itemsError.message)
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials are not configured")
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret })
    const payNowPaise = Math.round(payNow * 100)

    const rzpOrder = await razorpay.orders.create({
      amount: payNowPaise,
      currency: "INR",
      receipt: orderData.id,
      notes: {
        supabase_order_id: orderData.id,
        payment_method: paymentMethod,
        total_amount: String(totalAmount),
      },
    })

    const summary = {
      orderId: orderData.id,
      razorpayOrderId: rzpOrder.id,
      expectedPaise: payNowPaise,
      totalAmount,
      subtotal,
      discount,
      promoCode: promo?.valid ? promo.code : null,
      paymentMethod,
      customerEmail: email,
      customerName: `${firstName} ${lastName}`,
      addressText: formattedAddress,
      items: verifiedItems,
    }

    const orderToken = signOrderToken(summary)

    return NextResponse.json(
      {
        orderId: orderData.id,
        razorpayOrderId: rzpOrder.id,
        amount: payNowPaise,
        payNow,
        payOnDelivery,
        totalAmount,
        subtotal,
        discount,
        items: verifiedItems,
        orderToken,
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error("Server order creation failed:", error)
    return NextResponse.json(
      { error: error?.message || "Failed to create order" },
      { status: 500 }
    )
  }
}
