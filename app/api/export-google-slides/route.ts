import { type NextRequest, NextResponse } from "next/server"

// Two identical Zapier webhooks are used as a backup mechanism.
// If one Zapier automation breaks or has issues, the other serves as a fallback
// to ensure data is still captured and processed.
// Both webhooks always receive the data.
const ZAPIER_WEBHOOKS = [
  "https://hooks.zapier.com/hooks/catch/23907896/u4gqy9x/",
  "https://hooks.zapier.com/hooks/catch/23907896/ul443ga/",
]

export async function POST(request: NextRequest) {
  try {
    const exportData = await request.json()

    // Always push to both webhooks
    await Promise.all(
      ZAPIER_WEBHOOKS.map((webhookUrl) =>
        fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(exportData),
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Export API error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
