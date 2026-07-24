"use client"

import { useEffect } from "react"

const INTERNAL_DESTINATION = "https://go/valuehypo-mini"

export default function Home() {
  useEffect(() => {
    window.location.replace(INTERNAL_DESTINATION)
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <div className="flex max-w-lg flex-col items-center gap-4 text-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary"
          aria-hidden="true"
        />
        <h1 className="text-balance text-2xl font-semibold tracking-tight">
          Redirecting to internal website go/valuehypo-mini
        </h1>
        <p className="text-pretty text-sm leading-6 text-muted-foreground">
          If you are not redirected automatically, use the link below.
        </p>
        <a
          href={INTERNAL_DESTINATION}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Continue to go/valuehypo-mini
        </a>
      </div>
    </main>
  )
}
