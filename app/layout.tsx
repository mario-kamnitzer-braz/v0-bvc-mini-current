import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Script from "next/script"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "v0 App",
  description: "Created with v0",
  generator: "v0.dev",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <style>{`
html {
font-family: ${inter.style.fontFamily};
--font-sans: ${inter.style.fontFamily};
}
      `}</style>
        {/* Google Analytics (GA4) */}
        <Script src={"https://www.googletagmanager.com/gtag/js?id=G-F1R60MXJCP"} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', 'G-F1R60MXJCP', { anonymize_ip: true });
        `}
        </Script>

        {/* Official Plausible snippet */}
        <Script
          defer
          data-domain="bvc-mini.vercel.app"
          src="https://plausible.io/js/script.outbound-links.pageview-props.tagged-events.js"
          strategy="afterInteractive"
        />

        <Script id="plausible-init" strategy="afterInteractive">
          {`
          window.plausible = window.plausible || function() { 
            (window.plausible.q = window.plausible.q || []).push(arguments) 
          }
        `}
        </Script>
      </head>
      <body>{children}</body>
    </html>
  )
}
