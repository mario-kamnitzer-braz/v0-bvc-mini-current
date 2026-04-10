import { NextResponse } from "next/server"
import AnalyticsStore from "@/lib/analytics-store"

export async function GET() {
  try {
    const store = AnalyticsStore.getInstance()
    const analytics = store.getAnalytics()

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Analytics API error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch analytics",
      },
      { status: 500 },
    )
  }
}
