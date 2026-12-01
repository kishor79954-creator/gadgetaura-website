"use client"

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react"

export type CartItem = {
  id: string // Cart unique ID (product.id + variant)
  product_id: string // Actual DB UUID
  selectedVariant?: string
  name: string
  price: number
  image_url: string
  quantity: number
}

type CartContextType = {
  items: CartItem[]
  addToCart: (product: any) => void
  removeFromCart: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  buyNow: (product: any) => void
  clearCart: () => void
  promoCode: string
  setPromoCode: (code: string) => void
  isCartOpen: boolean
  setCartOpen: (open: boolean) => void
  openCart: () => void
  closeCart: () => void
  totalPrice: number
  cartCount: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

function buildCartItem(product: any): CartItem {
  const imageUrl =
    product.image_url ||
    (product.allImages && product.allImages[0]) ||
    (product.images && product.images[0]) ||
    ""

  const cartItemId = product.selectedVariant
    ? `${product.id}-${product.selectedVariant}`
    : product.id

  return {
    id: cartItemId,
    product_id: product.product_id || product.id,
    selectedVariant: product.selectedVariant,
    name: product.selectedVariant
      ? `${product.name} (${product.selectedVariant})`
      : product.name,
    price: Number(product.price),
    image_url: imageUrl,
    quantity: 1,
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [promoCode, setPromoCode] = useState("")
  const [isCartOpen, setCartOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  // Load cart and saved promo code from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("cart")
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed)) setItems(parsed)
        }
        const savedPromo = window.localStorage.getItem("gadgetaura-promo")
        if (savedPromo) setPromoCode(savedPromo)
      } catch (error) {
        console.warn("Unable to read cart from localStorage", error)
      } finally {
        setHydrated(true)
      }
    }
  }, [])

  // Persist to localStorage only after initial hydration
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return
    try {
      window.localStorage.setItem("cart", JSON.stringify(items))
    } catch (error) {
      console.warn("Unable to persist cart to localStorage", error)
    }
  }, [items, hydrated])

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return
    try {
      if (promoCode) window.localStorage.setItem("gadgetaura-promo", promoCode)
      else window.localStorage.removeItem("gadgetaura-promo")
    } catch {
      // Ignore
    }
  }, [promoCode, hydrated])

  const addToCart = useCallback((product: any) => {
    const built = buildCartItem(product)
    setItems((prev) => {
      const existing = prev.find((item) => item.id === built.id)
      if (existing) {
        return prev.map((item) =>
          item.id === built.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...prev, built]
    })
  }, [])

  const removeFromCart = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.id !== id)
      }
      return prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.min(25, quantity) } : item
      )
    })
  }, [])

  const buyNow = useCallback((product: any) => {
    const newItem = buildCartItem(product)
    const next = [newItem]
    setItems(next)
    // Synchronously flush to localStorage in case caller navigates immediately
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("cart", JSON.stringify(next))
      } catch {
        // Ignore
      }
    }
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setPromoCode("")
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("cart")
        window.localStorage.removeItem("gadgetaura-promo")
      } catch {
        // Ignore
      }
    }
  }, [])

  const openCart = useCallback(() => setCartOpen(true), [])
  const closeCart = useCallback(() => setCartOpen(false), [])

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    [items]
  )
  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const value = useMemo(
    () => ({
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      buyNow,
      clearCart,
      promoCode,
      setPromoCode,
      isCartOpen,
      setCartOpen,
      openCart,
      closeCart,
      totalPrice,
      cartCount,
    }),
    [
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      buyNow,
      clearCart,
      promoCode,
      isCartOpen,
      openCart,
      closeCart,
      totalPrice,
      cartCount,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within a CartProvider")
  return context
}
