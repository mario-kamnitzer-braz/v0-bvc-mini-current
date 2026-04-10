import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // Dynamic import to avoid build issues
    const PptxGenJS = (await import("pptxgenjs")).default

    // Create a new PowerPoint presentation
    const pptx = new PptxGenJS()

    // Set presentation properties with 16:9 aspect ratio
    pptx.defineLayout({ name: "LAYOUT_16x9", width: 13.33, height: 7.5 })
    pptx.layout = "LAYOUT_16x9"
    pptx.author = "Stripe Value Calculator"
    pptx.company = "Stripe"
    pptx.title = data.title || "Stripe Value Analysis"

    // Stripe brand colors from template guide
    const stripeBlurple = "635BFF"
    const stripeSlate = "0A2540"
    const stripeDarkGray = "425466"
    const stripeLightGray = "F6F9FC"
    const stripeWhite = "FFFFFF"
    const stripeCyan = "80E9FF"
    const stripePurple = "A855F7"

    // Slide dimensions for 16:9 aspect ratio
    const slideWidth = 13.33
    const slideHeight = 7.5
    const margin = 0.5
    const contentWidth = slideWidth - margin * 2
    const contentHeight = slideHeight - margin * 2

    // Layout constants for flexible two-column design
    const titleHeight = 1.0
    const titleMarginBottom = 0.2
    const contentStartY = margin + titleHeight + titleMarginBottom
    const availableContentHeight = contentHeight - titleHeight - titleMarginBottom - 0.8 // Reserve space for footer

    // Column layout
    const columnGap = 0.4
    const leftColumnWidth = contentWidth * 0.4 // 40% for left column
    const rightColumnWidth = contentWidth - leftColumnWidth - columnGap // Remaining width for right column
    const leftColumnX = margin
    const rightColumnX = margin + leftColumnWidth + columnGap

    // Helper function to create waterfall chart
    const createWaterfallChart = (
      slide: any,
      waterfallData: any[],
      x: number,
      y: number,
      width: number,
      height: number,
    ) => {
      const maxValue = Math.max(...waterfallData.map((d) => d.value))
      const barWidth = (width / waterfallData.length) * 0.6
      const spacing = (width / waterfallData.length) * 0.4

      waterfallData.forEach((item, index) => {
        const barX = x + index * (barWidth + spacing)
        const barHeight = (item.value / maxValue) * height * 0.8
        const barY = y + height - barHeight - 0.5

        // Get color based on type
        let barColor = stripeBlurple
        if (item.type === "efficiency") barColor = stripePurple
        if (item.type === "risk") barColor = stripeDarkGray
        if (item.type === "total") barColor = "9CA3AF"

        // Draw bar
        slide.addShape("rect", {
          x: barX,
          y: barY,
          w: barWidth,
          h: barHeight,
          fill: { color: barColor },
          line: { width: 0 },
        })

        // Add value label
        slide.addText(item.label, {
          x: barX,
          y: barY - 0.3,
          w: barWidth,
          h: 0.25,
          fontSize: 10,
          bold: true,
          color: barColor,
          align: "center",
          fontFace: "Segoe UI",
        })

        // Add category label
        slide.addText(item.category, {
          x: barX,
          y: y + height - 0.4,
          w: barWidth,
          h: 0.3,
          fontSize: 8,
          color: stripeDarkGray,
          align: "center",
          fontFace: "Segoe UI",
        })
      })
    }

    // Define slide-specific value propositions
    const getSlideValueProposition = (title: string) => {
      switch (title) {
        case "Checkout Conversion Optimization":
          return [
            "A frictionless checkout experience is critical for revenue growth, as any unnecessary step can lead to customer drop-off.",
            "Stripe offers a unified checkout suite designed to create a seamless and localized payment experience for every customer.",
            "This is achieved by intelligently adapting to user signals to dynamically surface preferred payment methods, present the local currency, and enable one-click payments.",
            "The Optimized Checkout Suite also drives significant cost efficiency by providing access to 100+ payment methods (wallets, BNPLs, etc.) through a single integration, eliminating the need for separate engineering work.",
          ]
        case "Authorization Rate Optimization":
          return [
            "Legitimate revenue is often lost when issuing banks incorrectly decline valid transactions due to generic or outdated systems.",
            "Stripe provides a suite of authorization optimization tools that work to maximize approval rates and recover revenue from network declines.",
            "This is powered by direct issuer integrations and machine learning models trained on network-wide data to retry payments with optimized messaging and proactively update card credentials.",
          ]
        case "Fraud Prevention & Dispute Management":
          return [
            "Effective fraud prevention requires blocking bad actors without impacting legitimate customers—a balance that generic systems often fail to achieve.",
            "Stripe's Radar excels at this by not only fighting fraud but also keeping false positive rates low, ensuring you don't block legitimate transactions unnecessarily.",
            "Unlike siloed solutions, Radar leverages a machine learning model that learns from transactions across our entire global network, providing a more holistic view to distinguish legitimate customers from fraudsters.",
          ]
        case "Billing & Subscription Revenue Recovery":
          return [
            "For recurring revenue businesses, involuntary churn caused by failed payments is a primary obstacle to sustainable growth.",
            "Stripe Billing is designed to automatically reduce this churn by recovering failed payments and making it easy for customers to manage their subscriptions.",
            "This is accomplished with Smart Retries, a system that uses machine learning and signals from the entire Stripe network to retry payments at the optimal moment, which is far more effective than inefficient, fixed-schedule retries.",
          ]
        case "3D Secure & SCA Optimization":
          return [
            "Adhering to regulatory mandates like Strong Customer Authentication (SCA) can introduce disruptive challenges that hurt conversion rates.",
            "Stripe's built-in SCA logic ensures compliance while preserving a smooth and secure checkout experience for your customers.",
            "This is achieved through an intelligent engine that dynamically applies 3D Secure only when required, maximizing the use of frictionless exemptions.",
          ]
        default:
          return []
      }
    }

    // Create slides for each tab
    data.tabs.forEach((tabData: any, index: number) => {
      const slide = pptx.addSlide()

      // Set slide background to Stripe white
      slide.background = { color: stripeWhite }

      // Add main title
      slide.addText(tabData.title, {
        x: margin,
        y: margin,
        w: contentWidth,
        h: titleHeight,
        fontSize: 36,
        bold: true,
        color: stripeSlate,
        align: "left",
        valign: "top",
        fontFace: "Segoe UI",
      })

      // Handle Summary page differently
      if (tabData.title.includes("Summary")) {
        // Left column - Key metrics
        slide.addText("Key Financial Impact", {
          x: leftColumnX,
          y: contentStartY,
          w: leftColumnWidth,
          h: 0.5,
          fontSize: 20,
          bold: true,
          color: stripeSlate,
          fontFace: "Segoe UI",
        })

        const leftBoxStartY = contentStartY + 0.6
        const leftBoxHeight = availableContentHeight - 0.6

        slide.addShape("rect", {
          x: leftColumnX,
          y: leftBoxStartY,
          w: leftColumnWidth,
          h: leftBoxHeight,
          fill: { color: stripeWhite },
          line: { color: stripeDarkGray, width: 1 },
        })

        // Show only key summary metrics
        const summaryMetrics = tabData.metrics.filter(
          (metric: any) =>
            metric.label.includes("Total Payment Volume") ||
            metric.label.includes("Total Annual Revenue") ||
            metric.label.includes("Total Annual Gross Profit"),
        )

        let yPos = leftBoxStartY + 0.2
        summaryMetrics.forEach((metric: any) => {
          slide.addText(metric.label, {
            x: leftColumnX + 0.2,
            y: yPos,
            w: leftColumnWidth - 0.4,
            h: 0.25,
            fontSize: 12,
            color: stripeDarkGray,
            fontFace: "Segoe UI",
            valign: "top",
          })

          slide.addText(metric.value, {
            x: leftColumnX + 0.2,
            y: yPos + 0.25,
            w: leftColumnWidth - 0.4,
            h: 0.3,
            fontSize: 16,
            bold: true,
            color: stripeBlurple,
            fontFace: "Segoe UI",
            valign: "top",
          })

          yPos += 0.7
        })

        // Right column - Waterfall chart
        slide.addText("Value Breakdown", {
          x: rightColumnX,
          y: contentStartY,
          w: rightColumnWidth,
          h: 0.5,
          fontSize: 20,
          bold: true,
          color: stripeSlate,
          fontFace: "Segoe UI",
        })

        const rightBoxStartY = contentStartY + 0.6
        const rightBoxHeight = availableContentHeight - 0.6

        slide.addShape("rect", {
          x: rightColumnX,
          y: rightBoxStartY,
          w: rightColumnWidth,
          h: rightBoxHeight,
          fill: { color: stripeWhite },
          line: { color: stripeDarkGray, width: 1 },
        })

        // Create simplified waterfall visualization
        if (tabData.waterfallData) {
          createWaterfallChart(
            slide,
            tabData.waterfallData,
            rightColumnX + 0.2,
            rightBoxStartY + 0.3,
            rightColumnWidth - 0.4,
            rightBoxHeight - 0.6,
          )
        }
      } else {
        // Regular slide layout for other tabs with flexible two-column design

        // Left column - Key Financial Impact
        slide.addText("Key Financial Impact", {
          x: leftColumnX,
          y: contentStartY,
          w: leftColumnWidth,
          h: 0.5,
          fontSize: 20,
          bold: true,
          color: stripeSlate,
          fontFace: "Segoe UI",
        })

        // Calculate dynamic height for left box based on number of metrics
        const maxMetrics = Math.min(tabData.metrics.length, 6)
        const metricHeight = 0.5 // Height per metric (label + value + spacing)
        const leftBoxMinHeight = Math.max(2.5, maxMetrics * metricHeight + 0.4) // Minimum height with padding
        const leftBoxHeight = Math.min(leftBoxMinHeight, availableContentHeight - 0.6)
        const leftBoxStartY = contentStartY + 0.6

        slide.addShape("rect", {
          x: leftColumnX,
          y: leftBoxStartY,
          w: leftColumnWidth,
          h: leftBoxHeight,
          fill: { color: stripeWhite },
          line: { color: stripeDarkGray, width: 1 },
        })

        // Add metrics
        let yPos = leftBoxStartY + 0.2
        tabData.metrics.slice(0, maxMetrics).forEach((metric: any) => {
          slide.addText(metric.label, {
            x: leftColumnX + 0.15,
            y: yPos,
            w: leftColumnWidth - 0.3,
            h: 0.2,
            fontSize: 11,
            color: stripeDarkGray,
            fontFace: "Segoe UI",
            valign: "top",
          })

          slide.addText(metric.value, {
            x: leftColumnX + 0.15,
            y: yPos + 0.2,
            w: leftColumnWidth - 0.3,
            h: 0.25,
            fontSize: 14,
            bold: true,
            color: stripeBlurple,
            fontFace: "Segoe UI",
            valign: "top",
          })

          yPos += 0.45
        })

        // Right column - Value proposition with bullet points
        slide.addText("How Stripe Drives This Value", {
          x: rightColumnX,
          y: contentStartY,
          w: rightColumnWidth,
          h: 0.5,
          fontSize: 20,
          bold: true,
          color: stripeSlate,
          fontFace: "Segoe UI",
        })

        // Calculate dynamic height for right box based on bullet points
        const bulletPoints = getSlideValueProposition(tabData.title)
        const bulletHeight = 0.45 // Height per bullet point
        const rightBoxMinHeight = Math.max(2.5, bulletPoints.length * bulletHeight + 0.4) // Minimum height with padding
        const rightBoxHeight = Math.min(rightBoxMinHeight, availableContentHeight - 0.6)
        const rightBoxStartY = contentStartY + 0.6

        slide.addShape("rect", {
          x: rightColumnX,
          y: rightBoxStartY,
          w: rightColumnWidth,
          h: rightBoxHeight,
          fill: { color: stripeWhite },
          line: { color: stripeDarkGray, width: 1 },
        })

        // Add bullet points
        let bulletYPos = rightBoxStartY + 0.2
        const bulletSpacing = 0.4
        const maxBullets = Math.floor((rightBoxHeight - 0.4) / bulletSpacing)

        bulletPoints.slice(0, maxBullets).forEach((bullet, bulletIndex) => {
          slide.addText(`• ${bullet}`, {
            x: rightColumnX + 0.15,
            y: bulletYPos,
            w: rightColumnWidth - 0.3,
            h: bulletSpacing - 0.05,
            fontSize: 10,
            color: stripeDarkGray,
            lineSpacing: 13,
            fontFace: "Segoe UI",
            valign: "top",
          })

          bulletYPos += bulletSpacing
        })
      }

      // Footer with Stripe logo
      const footerY = slideHeight - 0.7

      slide.addText("stripe", {
        x: margin,
        y: footerY,
        w: 2,
        h: 0.5,
        fontSize: 24,
        bold: true,
        color: stripeBlurple,
        fontFace: "Segoe UI",
        valign: "middle",
      })

      slide.addText(`${index + 1} of ${data.tabs.length}`, {
        x: slideWidth - 3,
        y: footerY,
        w: 1.5,
        h: 0.3,
        fontSize: 10,
        color: stripeDarkGray,
        align: "right",
        fontFace: "Segoe UI",
        valign: "middle",
      })

      const timestamp = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      slide.addText(`Generated: ${timestamp}`, {
        x: slideWidth - 3,
        y: footerY + 0.25,
        w: 2.5,
        h: 0.3,
        fontSize: 10,
        color: stripeDarkGray,
        align: "right",
        fontFace: "Segoe UI",
        valign: "middle",
      })

      // Add accent elements
      slide.addShape("rect", {
        x: margin,
        y: contentStartY - 0.05,
        w: contentWidth,
        h: 0.05,
        fill: { color: stripeBlurple },
        line: { width: 0 },
      })
    })

    // Generate the PowerPoint file as a buffer
    const buffer = await pptx.write("nodebuffer")

    const fileName = `Stripe_Value_Analysis_${new Date().toISOString().split("T")[0]}.pptx`

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    })
  } catch (error) {
    console.error("PowerPoint generation error:", error)

    return new NextResponse(
      JSON.stringify({
        error: "Failed to generate PowerPoint",
        details: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}
