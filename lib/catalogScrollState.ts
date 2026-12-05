export type CatalogScrollSnapshot = {
  visibleCount: number
  scrollY: number
  productId: string | null
  pendingRestore: boolean
  filters?: {
    budgetRange?: string
    genderFilter?: string
    colorFilter?: string
    movementFilter?: string
    brandFilter?: string
    inStockOnly?: boolean
    sortMethod?: string
  }
}

const STORAGE_PREFIX = "ga_catalog_scroll:"

export function buildCatalogSnapshotKey(pathname: string, search?: string): string {
  const cleanSearch = (search || "").replace(/^\?/, "")
  return `${STORAGE_PREFIX}${pathname}${cleanSearch ? `?${cleanSearch}` : ""}`
}

export function saveCatalogScrollSnapshot(
  key: string,
  snapshot: CatalogScrollSnapshot
) {
  if (typeof window === "undefined") return
  try {
    sessionStorage.setItem(key, JSON.stringify(snapshot))
  } catch {}
}

export function readCatalogScrollSnapshot(key: string): CatalogScrollSnapshot | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CatalogScrollSnapshot
    if (typeof parsed !== "object" || parsed === null) return null
    return parsed
  } catch {
    return null
  }
}

export function markCatalogSnapshotConsumed(key: string) {
  if (typeof window === "undefined") return
  try {
    const existing = readCatalogScrollSnapshot(key)
    if (!existing) return
    sessionStorage.setItem(
      key,
      JSON.stringify({ ...existing, pendingRestore: false })
    )
  } catch {}
}

export function clearCatalogScrollSnapshot(key: string) {
  if (typeof window === "undefined") return
  try {
    sessionStorage.removeItem(key)
  } catch {}
}
