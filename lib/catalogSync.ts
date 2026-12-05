import {
  getLocalPreviewWatches,
  WATCHES_CATEGORY_ID,
  type LocalWatchSummary,
} from "@/lib/localPreviewWatches"
import { getLocalPreviewWatchById } from "@/lib/localWatchDetails"
import { normalizeStock } from "@/lib/pricing"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Computes four salted 32-bit FNV-1a hashes to produce a deterministic,
 * collision-free RFC-4122-shaped UUID for any string catalog ID.
 */
function fnv1a32(input: string, seed: number): number {
  let hash = seed >>> 0
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function slugToDeterministicUuid(slugId: string): string {
  const normalized = slugId.trim()
  const h1 = fnv1a32(`a:${normalized}`, 0x811c9dc5)
  const h2 = fnv1a32(`b:${normalized}`, 0x9e3779b9)
  const h3 = fnv1a32(`c:${normalized}`, 0x85ebca6b)
  const h4 = fnv1a32(`d:${normalized}`, 0xc2b2ae35)

  const hex1 = h1.toString(16).padStart(8, "0")
  const hex2 = h2.toString(16).padStart(8, "0")
  const hex3 = h3.toString(16).padStart(8, "0")
  const hex4 = h4.toString(16).padStart(8, "0")

  const part1 = hex1
  const part2 = hex2.slice(0, 4)
  const part3 = `4${hex2.slice(5, 8)}`
  const variantNibble = ((parseInt(hex3[0], 16) & 0x3) | 0x8).toString(16)
  const part4 = `${variantNibble}${hex3.slice(1, 4)}`
  const part5 = `${hex3.slice(4, 8)}${hex4}`

  return `${part1}-${part2}-${part3}-${part4}-${part5}`.toLowerCase()
}

let cachedWatchIdToUuid: Map<string, string> | null = null
let cachedUuidToWatchId: Map<string, string> | null = null

function ensureMaps() {
  if (cachedWatchIdToUuid && cachedUuidToWatchId) return
  cachedWatchIdToUuid = new Map()
  cachedUuidToWatchId = new Map()
  for (const w of getLocalPreviewWatches()) {
    const uuid = slugToDeterministicUuid(w.id)
    cachedWatchIdToUuid.set(w.id, uuid)
    cachedUuidToWatchId.set(uuid, w.id)
  }
}

export function isUuidString(value: string): boolean {
  return UUID_RE.test(value.trim())
}

export function getLocalWatchUuid(localWatchId: string): string {
  if (isUuidString(localWatchId)) return localWatchId.trim().toLowerCase()
  ensureMaps()
  return cachedWatchIdToUuid?.get(localWatchId) || slugToDeterministicUuid(localWatchId)
}

export function getLocalWatchIdByUuid(uuidOrId: string): string | null {
  if (!uuidOrId) return null
  const trimmed = uuidOrId.trim()
  if (!isUuidString(trimmed)) {
    return getLocalPreviewWatchById(trimmed) ? trimmed : null
  }
  ensureMaps()
  return cachedUuidToWatchId?.get(trimmed.toLowerCase()) || null
}

export function resolveProductDbId(idOrSlug: string): string {
  const trimmed = idOrSlug.trim()
  if (isUuidString(trimmed)) return trimmed.toLowerCase()
  return getLocalWatchUuid(trimmed)
}

export function buildWatchUpsertPayload(
  localIdOrSummary: string | LocalWatchSummary,
  categoryId = WATCHES_CATEGORY_ID,
  overrides: Record<string, any> = {}
) {
  const localId =
    typeof localIdOrSummary === "string" ? localIdOrSummary : localIdOrSummary.id
  const full = getLocalPreviewWatchById(localId)
  const summary =
    typeof localIdOrSummary === "string"
      ? getLocalPreviewWatches().find((w) => w.id === localId)
      : localIdOrSummary

  const base = full || summary
  if (!base) return null

  const dbId = getLocalWatchUuid(base.id)
  const stockNum =
    typeof overrides.stock === "number" ? overrides.stock : Number(base.stock ?? 10)

  return {
    id: dbId,
    name: overrides.name ?? base.name,
    description: overrides.description ?? base.description ?? "",
    price: overrides.price ?? Number(base.price),
    compare_at_price:
      overrides.compare_at_price !== undefined
        ? overrides.compare_at_price
        : base.compare_at_price || null,
    stock: stockNum,
    stock_count: stockNum,
    status: overrides.status ?? "active",
    image_url: overrides.image_url !== undefined ? overrides.image_url : base.image_url,
    category_id: overrides.category_id !== undefined ? overrides.category_id : categoryId,
    category: "Watches",
    is_trending:
      overrides.is_trending !== undefined
        ? overrides.is_trending
        : Boolean(base.is_trending),
    homepageslot:
      overrides.homepageslot !== undefined ? overrides.homepageslot : null,
    variants:
      overrides.variants !== undefined
        ? overrides.variants
        : full?.variants && full.variants.length > 0
        ? full.variants
        : null,
  }
}

export function mergeAdminCatalogProducts<T extends { id: string }>(
  dbRows: T[],
  localWatches: LocalWatchSummary[] = getLocalPreviewWatches()
) {
  const dbById = new Map<string, any>()
  for (const row of dbRows) {
    dbById.set(String(row.id).toLowerCase(), row)
  }

  const matchedDbIds = new Set<string>()
  const merged: any[] = []
  const unsyncedLocalWatches: LocalWatchSummary[] = []

  // First include all DB products cleanly (enforcing Watches category label if DB row maps to local watch)
  for (const row of dbRows as any[]) {
    const dbIdLower = String(row.id).toLowerCase()
    const mappedLocalId = getLocalWatchIdByUuid(dbIdLower)
    if (mappedLocalId) matchedDbIds.add(dbIdLower)

    const hasCategories =
      row.categories &&
      ((Array.isArray(row.categories) && row.categories.length > 0) ||
        (!Array.isArray(row.categories) && row.categories?.name))

    merged.push({
      ...row,
      categories: hasCategories
        ? row.categories
        : mappedLocalId || row.category_id === WATCHES_CATEGORY_ID
        ? { name: "Watches" }
        : row.categories,
      isSynced: true,
    })
  }

  // Then merge remaining unsynced watches from local catalog
  for (const w of localWatches) {
    const uuidLower = getLocalWatchUuid(w.id).toLowerCase()
    if (dbById.has(uuidLower) || matchedDbIds.has(uuidLower)) continue

    unsyncedLocalWatches.push(w)
    merged.push({
      id: w.id,
      created_at: w.created_at,
      name: w.name,
      price: w.price,
      compare_at_price: w.compare_at_price,
      stock: w.stock,
      status: "active",
      image_url: w.image_url,
      category_id: WATCHES_CATEGORY_ID,
      categories: { name: "Watches" },
      homepageslot: null,
      is_trending: w.is_trending,
      isSynced: false,
    })
  }

  return { merged, unsyncedLocalWatches }
}

export function mergeStorefrontCatalogProducts(
  localWatches: LocalWatchSummary[],
  dbProducts: any[],
  watchesCategoryId = WATCHES_CATEGORY_ID,
  pcMap: Record<string, string[]> = {}
) {
  const dbById = new Map<string, any>()
  for (const row of dbProducts || []) {
    dbById.set(String(row.id).toLowerCase(), row)
  }

  const consumedDbIds = new Set<string>()
  const mergedWatches: any[] = []

  for (const w of localWatches) {
    const uuidLower = getLocalWatchUuid(w.id).toLowerCase()
    const dbRow = dbById.get(uuidLower)
    if (dbRow) {
      consumedDbIds.add(uuidLower)
      if (dbRow.status !== "active") {
        continue
      }
      const cIds =
        pcMap[dbRow.id] ||
        (dbRow.category_id ? [dbRow.category_id] : [watchesCategoryId])
      mergedWatches.push({
        ...w,
        name: dbRow.name ?? w.name,
        description: dbRow.description ?? w.description,
        price: dbRow.price !== undefined && dbRow.price !== null ? Number(dbRow.price) : w.price,
        compare_at_price:
          dbRow.compare_at_price !== undefined
            ? dbRow.compare_at_price
            : w.compare_at_price,
        stock: normalizeStock(dbRow.stock !== undefined && dbRow.stock !== null ? dbRow.stock : w.stock),
        image_url: dbRow.image_url || w.image_url,
        is_trending:
          dbRow.is_trending !== undefined && dbRow.is_trending !== null
            ? Boolean(dbRow.is_trending)
            : w.is_trending,
        variants: dbRow.variants ?? undefined,
        category_id: dbRow.category_id || watchesCategoryId,
        categoryIds: cIds,
      })
    } else {
      mergedWatches.push(w)
    }
  }

  const extraActiveDbProducts = (dbProducts || [])
    .filter((p) => p.status === "active" && !consumedDbIds.has(String(p.id).toLowerCase()))
    .map((p) => ({
      ...p,
      categoryIds: pcMap[p.id] || (p.category_id ? [p.category_id] : []),
      is_trending: Boolean(p.is_trending),
      stock: normalizeStock(p.stock),
    }))

  return [...mergedWatches, ...extraActiveDbProducts]
}
