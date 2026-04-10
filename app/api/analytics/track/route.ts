import { type NextRequest, NextResponse } from "next/server"
import AnalyticsStore from "@/lib/analytics-store"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { event, properties = {} } = body

    if (!event) {
      return NextResponse.json({ error: "Event name is required" }, { status: 400 })
    }

    const store = AnalyticsStore.getInstance()
    const analyticsEvent = store.addEvent(event, properties)

    return NextResponse.json({
      success: true,
      event: analyticsEvent,
    })
  } catch (error) {
    console.error("Analytics tracking error:", error)
    return NextResponse.json(
      {
        error: "Failed to track event",
      },
      { status: 500 },
    )
  }
}
