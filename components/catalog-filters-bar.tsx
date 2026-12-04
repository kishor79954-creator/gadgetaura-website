"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { SlidersHorizontal, ArrowUpDown, Search, X, ChevronDown } from "lucide-react"
import type { BudgetRange, GenderFilter, MovementFilter } from "@/lib/catalogFilters"

export type { BudgetRange, GenderFilter, MovementFilter }

export const BUDGET_OPTIONS: { id: BudgetRange; label: string }[] = [
  { id: "all", label: "Any Budget" },
  { id: "under-2500", label: "Under ₹2,500" },
  { id: "2500-3000", label: "₹2,500 – ₹3,000" },
  { id: "3000-4000", label: "₹3,000 – ₹4,000" },
  { id: "above-4000", label: "₹4,000+" },
]

export const GENDER_OPTIONS: { id: GenderFilter; label: string }[] = [
  { id: "all", label: "All Genders" },
  { id: "Men", label: "Men" },
  { id: "Women", label: "Women" },
  { id: "Unisex", label: "Unisex" },
]

export const COLOR_SWATCH: Record<string, string> = {
  Black: "#111827",
  Silver: "#D1D5DB",
  Brown: "#78350F",
  "Rose Gold": "#E1A794",
  Gold: "#D4AF37",
  Blue: "#1D4ED8",
  Green: "#065F46",
  White: "#FFFFFF",
  "Two-Tone": "linear-gradient(135deg, #D4AF37 50%, #D1D5DB 50%)",
  "Multi-Color": "conic-gradient(#EF4444, #F59E0B, #10B981, #3B82F6, #EC4899, #EF4444)",
  Grey: "#6B7280",
}

type CategoryOption = {
  id: string
  name: string
  slug: string
}

type CatalogFiltersBarProps = {
  totalResults: number
  searchQuery?: string
  onSearchChange?: (val: string) => void
  onSearchClear?: () => void
  categories?: CategoryOption[]
  activeCategory?: string
  onCategoryChange?: (slug: string) => void
  budgetRange: BudgetRange
  onBudgetChange: (val: BudgetRange) => void
  genderFilter: GenderFilter
  onGenderChange: (val: GenderFilter) => void
  colorFilter: string
  onColorChange: (val: string) => void
  availableColors: string[]
  movementFilter: MovementFilter
  onMovementChange: (val: MovementFilter) => void
  brandFilter: string
  onBrandChange: (val: string) => void
  watchBrands: string[]
  inStockOnly?: boolean
  onInStockChange?: (val: boolean) => void
  sortMethod?: string
  onSortChange?: (val: string) => void
  onResetAll: () => void
  showMovementAndBrand?: boolean
}

export function CatalogFiltersBar({
  totalResults,
  searchQuery,
  onSearchChange,
  onSearchClear,
  categories,
  activeCategory,
  onCategoryChange,
  budgetRange,
  onBudgetChange,
  genderFilter,
  onGenderChange,
  colorFilter,
  onColorChange,
  availableColors,
  movementFilter,
  onMovementChange,
  brandFilter,
  onBrandChange,
  watchBrands,
  inStockOnly,
  onInStockChange,
  sortMethod,
  onSortChange,
  onResetAll,
  showMovementAndBrand = true,
}: CatalogFiltersBarProps) {
  // Collapsed by default so watches appear IMMEDIATELY above the fold on mobile!
  const [filtersOpen, setFiltersOpen] = useState(false)

  const activeFilterCount =
    (budgetRange !== "all" ? 1 : 0) +
    (genderFilter !== "all" ? 1 : 0) +
    (colorFilter !== "all" ? 1 : 0) +
    (movementFilter !== "all" ? 1 : 0) +
    (brandFilter !== "all" ? 1 : 0) +
    (inStockOnly ? 1 : 0)

  const hasSearch = typeof searchQuery === "string" && typeof onSearchChange === "function"

  return (
    <div className="mb-4 sm:mb-6 space-y-2.5">
      {/* Compact Top Control Row: Search (if catalog) + Filter Button + Sort By */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {hasSearch && (
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search brand, model, color..."
              className="pl-9 pr-9 h-9 sm:h-10 rounded-full bg-card text-xs sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={onSearchClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-between sm:justify-end">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className={`inline-flex items-center gap-1.5 h-9 sm:h-10 px-3.5 sm:px-4 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
              filtersOpen || activeFilterCount > 0
                ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                : "bg-card text-foreground border-border hover:border-primary/50"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                filtersOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {onSortChange && sortMethod && (
            <div className="relative">
              <ArrowUpDown className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <select
                aria-label="Sort products"
                value={sortMethod}
                onChange={(e) => onSortChange(e.target.value)}
                className="appearance-none h-9 sm:h-10 bg-card text-foreground border border-border rounded-full pl-8 pr-7 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount_desc">Biggest Discount</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          )}

          <span className="text-[11px] font-bold uppercase tracking-wider text-primary whitespace-nowrap ml-auto sm:ml-1">
            {totalResults} Items
          </span>
        </div>
      </div>

      {/* Active Filter Summary Chips (only shown when user picked filters while panel is closed) */}
      {!filtersOpen && activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {genderFilter !== "all" && (
            <button
              type="button"
              onClick={() => onGenderChange("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold cursor-pointer"
            >
              {genderFilter} <X className="w-3 h-3" />
            </button>
          )}
          {colorFilter !== "all" && (
            <button
              type="button"
              onClick={() => onColorChange("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold cursor-pointer"
            >
              Color: {colorFilter} <X className="w-3 h-3" />
            </button>
          )}
          {budgetRange !== "all" && (
            <button
              type="button"
              onClick={() => onBudgetChange("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold cursor-pointer"
            >
              {BUDGET_OPTIONS.find((b) => b.id === budgetRange)?.label} <X className="w-3 h-3" />
            </button>
          )}
          {movementFilter !== "all" && (
            <button
              type="button"
              onClick={() => onMovementChange("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold cursor-pointer"
            >
              {movementFilter === "automatic" ? "Automatic" : "Quartz & Digital"} <X className="w-3 h-3" />
            </button>
          )}
          {brandFilter !== "all" && (
            <button
              type="button"
              onClick={() => onBrandChange("all")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold cursor-pointer"
            >
              {brandFilter} <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetAll}
            className="text-[11px] font-bold text-primary hover:underline px-2 cursor-pointer"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Expandable Filter Panel — Shown ONLY when user clicks Filters! */}
      {filtersOpen && (
        <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-md space-y-4">
          {categories && onCategoryChange && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Category
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onCategoryChange("all")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                    activeCategory === "all"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => onCategoryChange(cat.slug)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                      activeCategory?.toLowerCase() === cat.slug.toLowerCase()
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Budget Options */}
          <div className="space-y-1.5 pt-2 border-t border-border/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Budget
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => onBudgetChange(b.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    budgetRange === b.id
                      ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gender */}
          {showMovementAndBrand && (
            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Gender
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => onGenderChange(g.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      genderFilter === g.id
                        ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {showMovementAndBrand && availableColors.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Watch Color
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onColorChange("all")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    colorFilter === "all"
                      ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All Colors
                </button>
                {availableColors.map((c) => {
                  const swatch = COLOR_SWATCH[c] || "#9CA3AF"
                  const active = colorFilter === c
                  return (
                    <button
                      type="button"
                      key={c}
                      onClick={() => onColorChange(active ? "all" : c)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                        active
                          ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-3 h-3 rounded-full border border-black/20 dark:border-white/30 shrink-0"
                        style={{ background: swatch }}
                      />
                      <span>{c}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Movement, Brand & In-Stock */}
          {showMovementAndBrand && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                  Movement:
                </span>
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "automatic", label: "Automatic" },
                    { id: "quartz", label: "Quartz & Digital" },
                  ] as const
                ).map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => onMovementChange(m.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      movementFilter === m.id
                        ? "bg-[#064E3B] text-[#F5DC8B] border-[#064E3B]"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {watchBrands.length > 0 && (
                  <select
                    aria-label="Filter by brand"
                    value={brandFilter}
                    onChange={(e) => onBrandChange(e.target.value)}
                    className="bg-background text-foreground border border-border rounded-full px-3.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Brands ({watchBrands.length})</option>
                    {watchBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                )}

                {onInStockChange && typeof inStockOnly === "boolean" && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none px-3 py-1.5 rounded-full border border-border bg-background">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => onInStockChange(e.target.checked)}
                      className="rounded border-input accent-primary"
                    />
                    In Stock Only
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Footer Apply / Close & Reset Actions */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/60">
            <button
              type="button"
              onClick={onResetAll}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground underline cursor-pointer"
            >
              Reset All Filters
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="px-5 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Show {totalResults} Results
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
