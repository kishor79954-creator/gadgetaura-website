import type { Metadata } from "next"
import React from "react"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"

import { Navbar } from "@/components/navbar"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "./context/AuthContext"
import { CartProvider } from "./context/Cart-Context"
import { WishlistProvider } from "./context/WishlistContext"

import { CartDrawer } from "@/components/cart-drawer"
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { PageTransitionLoader } from "@/components/ui/page-transition-loader"
import { CookieConsent } from "@/components/cookie-consent"
import { VisitorTracker } from "@/components/visitor-tracker"
import { STORE_DOMAIN, STORE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@/lib/constants"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  metadataBase: new URL(STORE_DOMAIN),
  title: {
    default: `${STORE_NAME} | Premium Gadgets Store`,
    template: `%s | ${STORE_NAME}`,
  },
  description:
    "Discover the latest premium watches, audio gear, smart gadgets, and accessories at GadgetAura. Pan-India delivery with Cash on Delivery available.",
  keywords: [
    "gadgets",
    "electronics",
    "premium tech",
    "tech accessories",
    "GadgetAura",
    "watches",
    "headphones",
    "smartwatches",
  ],
  authors: [{ name: STORE_NAME }],
  creator: STORE_NAME,
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    apple: [{ url: "/logo.png", type: "image/png" }],
    shortcut: "/logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: STORE_DOMAIN,
    title: `${STORE_NAME} | Premium Gadgets Store`,
    description:
      "Discover the latest premium gadgets, watches, audio gear, and accessories at GadgetAura.",
    siteName: STORE_NAME,
    images: [
      {
        url: `${STORE_DOMAIN}/logo.png`,
        width: 512,
        height: 512,
        alt: `${STORE_NAME} Logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${STORE_NAME} | Premium Gadgets Store`,
    description:
      "Discover the latest premium gadgets, watches, audio gear, and accessories at GadgetAura.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/landing/vid1-poster.jpg"
          fetchPriority="high"
        />
      </head>
      <body className="font-sans bg-background text-foreground antialiased relative">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AuthProvider>
            <WishlistProvider>
              <CartProvider>
                {/* NAVBAR — isolated & clickable */}
                <div className="fixed top-0 left-0 right-0 z-50 pointer-events-auto">
                  <Navbar />
                </div>

                {/* PAGE CONTENT — single main landmark with consistent offset for fixed navbar */}
                <main className="min-h-screen pt-24 md:pt-28 pointer-events-auto relative z-0">
                  {children}
                </main>

                <CartDrawer />
                <Toaster />
                <SonnerToaster richColors position="bottom-right" />
                <CookieConsent />
                <PageTransitionLoader />
                <VisitorTracker />
              </CartProvider>
            </WishlistProvider>
          </AuthProvider>
        </ThemeProvider>

        {/* SEO: Organization & WebSite Schema for Google Logo + Sitelinks */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: STORE_NAME,
                url: STORE_DOMAIN,
                logo: {
                  "@type": "ImageObject",
                  url: `${STORE_DOMAIN}/logo.png`,
                  width: 512,
                  height: 512,
                },
                email: SUPPORT_EMAIL,
                telephone: SUPPORT_PHONE,
                address: {
                  "@type": "PostalAddress",
                  addressLocality: "Hyderabad",
                  addressRegion: "Telangana",
                  addressCountry: "IN",
                },
                areaServed: "IN",
                contactPoint: {
                  "@type": "ContactPoint",
                  telephone: SUPPORT_PHONE,
                  email: SUPPORT_EMAIL,
                  contactType: "customer support",
                  areaServed: "IN",
                  availableLanguage: ["English", "Hindi", "Telugu"],
                  hoursAvailable: {
                    "@type": "OpeningHoursSpecification",
                    dayOfWeek: [
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                    ],
                    opens: "10:00",
                    closes: "19:00",
                  },
                },
                sameAs: [
                  "https://www.instagram.com/gadgetaura.in_",
                  "https://www.youtube.com/@gadgetaura-in",
                ],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: STORE_NAME,
                url: STORE_DOMAIN,
                potentialAction: {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${STORE_DOMAIN}/products?q={search_term_string}`,
                  },
                  "query-input": "required name=search_term_string",
                },
              },
            ]),
          }}
        />
      </body>
    </html>
  )
}
