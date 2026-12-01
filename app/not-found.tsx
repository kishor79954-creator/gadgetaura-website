import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Compass, ShoppingBag } from "lucide-react"

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 py-16 text-center bg-background text-foreground">
      <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
        <Compass className="w-10 h-10 text-primary" />
      </div>

      <p className="text-xs uppercase tracking-[0.35em] font-bold text-primary mb-2">
        Error 404
      </p>
      <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
        Page Not Found
      </h1>
      <p className="text-muted-foreground max-w-md mb-8">
        The page or product you’re looking for may have moved or is no longer available.
      </p>

      <div className="flex flex-col sm:flex-row gap-4">
        <Button asChild size="lg" className="rounded-xl px-8 font-bold">
          <Link href="/products">
            <ShoppingBag className="w-4 h-4 mr-2" />
            Browse Catalog
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="rounded-xl px-8">
          <Link href="/">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </Button>
      </div>
    </div>
  )
}
