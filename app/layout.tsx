import type { Metadata } from "next"
import { Cormorant_Garamond, Josefin_Sans, Montserrat } from "next/font/google"
import { copy } from "@/lib/copy"
import { siteUrl } from "@/lib/site"
import "./globals.css"

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
})

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-montserrat",
  display: "swap",
})

const josefin = Josefin_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-josefin",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${copy.meta.titleDefault} · ${copy.meta.siteName}`,
    template: `%s · ${copy.meta.siteName}`,
  },
  description: copy.meta.description,
  openGraph: {
    locale: "pt_PT",
    siteName: copy.meta.siteName,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-PT"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${montserrat.variable} ${josefin.variable} h-full`}
    >
      <body className="flex min-h-full flex-col antialiased">
        <a className="skip-link" href="#conteudo">
          {copy.nav.skip}
        </a>
        {children}
      </body>
    </html>
  )
}
