"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Settings,
  Menu,
  ShieldAlert,
  BarChart3,
} from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { isAdminEmail } from "@/lib/constants"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authState, setAuthState] = useState<"checking" | "authorized" | "denied">("checking")

  useEffect(() => {
    let active = true

    const verifyAdminAccess = async () => {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser()

        if (!active) return
        if (error || !user) {
          setAuthState("denied")
          router.replace(`/auth?redirectedFrom=${encodeURIComponent(pathname || "/admin")}`)
          return
        }

        const res = await fetch("/api/admin/session", { cache: "no-store" })
        const data = await res.json().catch(() => ({ isAdmin: false }))

        if (!active) return
        if (!res.ok || !data?.isAdmin || !isAdminEmail(user.email)) {
          setAuthState("denied")
          router.replace("/")
          return
        }

        setAuthState("authorized")
      } catch {
        if (!active) return
        setAuthState("denied")
        router.replace("/")
      }
    }

    verifyAdminAccess()
    return () => {
      active = false
    }
  }, [pathname, router])

  if (authState !== "authorized") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-6 text-center gap-3">
        <ShieldAlert className="w-7 h-7 text-muted-foreground animate-pulse" />
        <p className="text-sm font-medium text-muted-foreground">
          {authState === "checking"
            ? "Verifying admin credentials..."
            : "Access restricted to registered admin emails."}
        </p>
      </div>
    )
  }

  const navItems = [
    { icon: LayoutDashboard, label: "Overview", href: "/admin" },
    { icon: BarChart3, label: "Analytics", href: "/admin/analytics" },
    { icon: Package, label: "Catalog", href: "/admin/products" },
    { icon: ShoppingCart, label: "Orders", href: "/admin/orders" },
    { icon: Users, label: "Customers", href: "/admin/customers" },
    { icon: Settings, label: "Settings", href: "/admin/settings" },
  ]

  const renderLinks = (onNavigate?: () => void) =>
    navItems.map((item) => {
      const isActive =
        item.href === "/admin"
          ? pathname === "/admin"
          : pathname === item.href || pathname.startsWith(item.href + "/")

      return (
        <Link
          href={item.href}
          key={item.href}
          onClick={onNavigate}
          className="block"
        >
          <button
            type="button"
            className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              isActive
                ? "bg-primary/10 text-primary border border-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
            }`}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        </Link>
      )
    })

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* DESKTOP SIDEBAR */}
      <aside className="w-72 border-r border-border bg-sidebar text-sidebar-foreground backdrop-blur-3xl p-8 hidden lg:flex flex-col fixed h-[calc(100vh-7rem)] top-28 left-0 z-40">
        <div className="mb-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center font-bold text-primary-foreground shadow-lg shadow-primary/20">
              GA
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-foreground">
                Admin Console
              </p>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                GadgetAura
              </p>
            </div>
          </Link>
        </div>

        <nav className="space-y-2.5 flex-1">{renderLinks()}</nav>

        <div className="pt-6 border-t border-border">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Theme
            </span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* PAGE CONTENT WRAPPER */}
      <div className="flex-1 lg:ml-72 bg-background min-h-screen w-full min-w-0">
        {/* MOBILE / TABLET ADMIN HEADER */}
        <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm sticky top-24 z-30">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center font-bold text-xs text-primary-foreground">
              GA
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">
              Admin Console
            </span>
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Menu className="w-4 h-4" /> Menu
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-6 flex flex-col">
              <SheetHeader className="pb-6 border-b border-border text-left">
                <SheetTitle className="text-sm uppercase tracking-widest">
                  GadgetAura Admin
                </SheetTitle>
              </SheetHeader>
              <nav className="space-y-2 py-6 flex-1">
                {renderLinks(() => setMobileOpen(false))}
              </nav>
              <div className="pt-4 border-t border-border flex items-center justify-between">
                <span className="text-xs font-bold text-muted-foreground uppercase">
                  Theme
                </span>
                <ThemeToggle />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {children}
      </div>
    </div>
  )
}
