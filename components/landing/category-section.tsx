"use client"

import Link from "next/link"
import Image from "next/image"

const categories = [
  {
    name: "Watches",
    image: "/images/real-watches.png",
    href: "/products?category=watches",
  },
  {
    name: "Audio",
    image: "/images/final-audio.png",
    href: "/products?category=audio",
  },
  {
    name: "Gadgets",
    image: "/images/real-gadgets.png",
    href: "/products?category=gadgets",
  },
  {
    name: "Accessories",
    image: "/images/final-accessories.png",
    href: "/products?category=accessories",
  },
]

export function CategorySection() {
  return (
    <section className="w-full py-20 md:py-24 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {/* HEADER SECTION */}
        <div className="flex flex-col items-center justify-center mb-14 space-y-5 text-center">
          <div className="w-28 h-[2px] bg-gradient-to-r from-transparent via-foreground/50 to-transparent" />
          <h2 className="text-4xl md:text-6xl font-serif font-medium tracking-tight text-foreground">
            Shop by Category
          </h2>
        </div>

        {/* CARDS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              href={cat.href}
              className="group flex flex-col aspect-[4/5] rounded-[2rem] overflow-hidden bg-black dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 transition-all duration-300 md:hover:-translate-y-2 hover:shadow-2xl hover:border-black/30 dark:hover:border-white/30"
            >
              {/* Image Half */}
              <div className="flex-1 w-full relative flex items-center justify-center p-4 xl:p-8">
                <div className="w-full h-full relative md:group-hover:scale-105 transition-transform duration-500">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 44vw, 22vw"
                    className="object-contain"
                  />
                </div>
              </div>

              {/* Text Half */}
              <div className="h-16 md:h-24 w-full flex items-center justify-center bg-black dark:bg-[#0a0a0a]">
                <span className="uppercase tracking-[0.2em] md:tracking-[0.4em] text-[10px] md:text-xs font-bold text-white/75 group-hover:text-white transition-colors">
                  {cat.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
