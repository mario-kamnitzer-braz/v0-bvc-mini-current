"use client"

import { useState, useEffect, Suspense } from "react"
import { Sidebar } from "@/components/sidebar"
import { ValueNarrativeBuilder } from "@/components/value-narrative-builder"
import { StripeQualifier } from "@/components/stripe-qualifier"
import { ROIMiniApp } from "@/components/roi-mini-app"

function HomeContent() {
  const [activeApp, setActiveApp] = useState(() => {
    if (typeof window !== "undefined") {
      const savedActiveApp = localStorage.getItem("stripe-tools-active-app")
      if (savedActiveApp) {
        return savedActiveApp
      }
    }
    return "roi-mini"
  })

  // Save active app to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("stripe-tools-active-app", activeApp)
    }
  }, [activeApp])

  // Add minimal analytics tracking - fails silently to not affect user experience
  useEffect(() => {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "page_view", properties: { page: "home" } }),
    }).catch(() => {}) // Fail silently
  }, [])

  useEffect(() => {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "app_change", properties: { app: activeApp } }),
    }).catch(() => {}) // Fail silently
  }, [activeApp])

  const renderActiveApp = () => {
    switch (activeApp) {
      case "roi-mini":
        return <ROIMiniApp />
      case "value-narrative":
        return <ValueNarrativeBuilder />
      case "caseStudy":
        return <ROIMiniApp initialSection="caseStudy" />
      case "stripe-qualifier":
        return <StripeQualifier />
      default:
        return <ROIMiniApp />
    }
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Sidebar activeApp={activeApp} onAppChange={setActiveApp} />
      <div className="flex-1 ml-72 transition-all duration-300">{renderActiveApp()}</div>
    </div>
  )
}

function LoadingFallback() {
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <HomeContent />
    </Suspense>
  )
}
