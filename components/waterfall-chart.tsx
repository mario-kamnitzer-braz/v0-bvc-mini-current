"use client"

import { Card } from "@/components/ui/card"

interface WaterfallChartProps {
  results: {
    checkout: { profit: number; revenue: number }
    auth: { profit: number; revenue: number; networkCostSavings: number }
    fraud: { profit: number; revenue: number }
    billing: { profit: number; authAttribution: number; recoveryAttribution: number; costSavings: number }
    threeDS: { profit: number; revenue: number }
    total: { profit: number; revenue: number }
  }
  tabsEnabled: {
    conversion: boolean
    auth: boolean
    fraud: boolean
    billing: boolean
    threeDS: boolean
  }
  grossMargin: number
  currency: string
  chartMetric: string
}

const getCurrencySymbol = (curr: string) => {
  const symbols = {
    AUD: "A$",
    BRL: "R$",
    CAD: "C$",
    CHF: "CHF",
    EUR: "€",
    GBP: "£",
    HKD: "HK$",
    JPY: "¥",
    MXN: "$",
    NOK: "kr",
    NZD: "NZ$",
    SEK: "kr",
    SGD: "S$",
    USD: "$",
  }
  return symbols[curr] || "$"
}

const formatCurrency = (value: number, currency: string) => {
  if (isNaN(value) || value === null) return getCurrencySymbol(currency) + "0"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

const formatMillions = (value: number, currency: string) => {
  if (Math.abs(value) >= 1000000) {
    return `${getCurrencySymbol(currency)}${(value / 1000000).toFixed(1)}M`
  }
  return formatCurrency(value, currency)
}

export function WaterfallChart({ results, tabsEnabled, grossMargin, currency, chartMetric }: WaterfallChartProps) {
  // Calculate waterfall data points
  const waterfallData = []
  let runningTotal = 0

  const dataKey = chartMetric === "Gross Profit" ? "profit" : "revenue"

  // Checkout Conversion
  if (tabsEnabled.conversion && results.checkout[dataKey] > 0) {
    waterfallData.push({
      label: "Checkout\nConversion",
      value: results.checkout[dataKey],
      type: "growth",
      startValue: runningTotal,
    })
    runningTotal += results.checkout[dataKey]
  }

  // 3DS Conversion (moved to be next to checkout conversion)
  if (tabsEnabled.threeDS && results.threeDS[dataKey] > 0) {
    waterfallData.push({
      label: "3DS\nConversion",
      value: results.threeDS[dataKey],
      type: "growth",
      startValue: runningTotal,
    })
    runningTotal += results.threeDS[dataKey]
  }

  // Authorization (combined one-time and recurring, including network cost savings)
  // For Gross Profit: results.auth.profit already includes networkCostSavings
  // For Revenue: add networkCostSavings separately since it's a cost saving, not revenue
  const combinedAuthValue =
    (tabsEnabled.auth
      ? chartMetric === "Gross Profit"
        ? results.auth.profit
        : results.auth.revenue + results.auth.networkCostSavings
      : 0) +
    (tabsEnabled.billing ? results.billing.authAttribution * (chartMetric === "Gross Profit" ? grossMargin : 1) : 0)

  if (combinedAuthValue > 0) {
    waterfallData.push({
      label: "Authorization\nOptimization",
      value: combinedAuthValue,
      type: "growth",
      startValue: runningTotal,
    })
    runningTotal += combinedAuthValue
  }

  // Fraud & Disputes - Use consistent calculation with Summary tab
  const fraudValue = tabsEnabled.fraud
    ? chartMetric === "Gross Profit"
      ? results.fraud.profit
      : results.fraud.revenue // Use results.fraud.revenue instead of fraudBlockRevenueRecovered for consistency
    : 0

  if (fraudValue > 0) {
    waterfallData.push({
      label: "Fraud &\nDisputes",
      value: fraudValue,
      type: "risk",
      startValue: runningTotal,
    })
    runningTotal += fraudValue
  }

  // Billing Recovery (separate from auth) - Exclude cost savings for Revenue metric
  const billingRecoveryValue = tabsEnabled.billing
    ? chartMetric === "Gross Profit"
      ? results.billing.recoveryAttribution * grossMargin + results.billing.costSavings
      : results.billing.recoveryAttribution
    : 0

  if (billingRecoveryValue > 0) {
    waterfallData.push({
      label: "Billing\nRecovery",
      value: billingRecoveryValue,
      type: "growth",
      startValue: runningTotal,
    })
    runningTotal += billingRecoveryValue
  }

  // Total - Use dynamic total based on chartMetric
  const totalValue = chartMetric === "Gross Profit" ? results.total.profit : results.total.revenue
  waterfallData.push({
    label: "Total\nBenefits",
    value: totalValue,
    type: "total",
    startValue: 0,
  })

  // Safety check - ensure we have data
  if (waterfallData.length === 0) {
    return (
      <Card className="p-6">
        <div className="text-center text-gray-500">
          <p>No data available for waterfall chart</p>
        </div>
      </Card>
    )
  }

  const maxValue = Math.max(1, totalValue || 1, ...waterfallData.map((d) => (d.startValue || 0) + (d.value || 0)))
  const chartHeight = 300
  const chartWidth = 600
  const safeDataLength = Math.max(1, waterfallData.length)
  const barWidth = Math.min(80, Math.max(20, (chartWidth - 100) / safeDataLength - 20))
  const spacing =
    safeDataLength > 1 ? Math.max(0, (chartWidth - 100 - safeDataLength * barWidth) / (safeDataLength - 1)) : 0

  const getColor = (type: string) => {
    switch (type) {
      case "growth":
        return "#635BFF" // Stripe Blurple
      case "efficiency":
        return "#A855F7" // Purple
      case "risk":
        return "#374151" // Dark Gray
      case "total":
        return "#9CA3AF" // Light Gray
      default:
        return "#635BFF"
    }
  }

  const getTextColor = (type: string) => {
    switch (type) {
      case "growth":
        return "#1e40af" // Dark blue for good contrast
      case "efficiency":
        return "#7c2d12" // Dark purple/brown for good contrast
      case "risk":
        return "#374151" // Dark gray text (label is above bar, not inside)
      case "total":
        return "#374151" // Dark gray for light gray background
      default:
        return "#1e40af"
    }
  }

  return (
    <Card className="p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Stripe Value Waterfall</h3>
        <div className="flex items-center gap-4 text-sm text-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-600 rounded"></div>
            <span>Growth</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-500 rounded"></div>
            <span>Efficiency</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gray-600 rounded"></div>
            <span>Risk Mitigation</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gray-400 rounded"></div>
            <span>Total</span>
          </div>
        </div>
      </div>

      <div className="relative" style={{ height: chartHeight + 80 }}>
        <svg width={chartWidth} height={chartHeight + 80} className="overflow-visible">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <g key={ratio}>
              <line
                x1={50}
                y1={chartHeight - ratio * chartHeight + 40}
                x2={chartWidth - 20}
                y2={chartHeight - ratio * chartHeight + 40}
                stroke="#E5E7EB"
                strokeWidth={1}
              />
              <text
                x={40}
                y={chartHeight - ratio * chartHeight + 45}
                textAnchor="end"
                className="text-xs fill-gray-500"
              >
                {formatMillions(maxValue * ratio, currency)}
              </text>
            </g>
          ))}

          {/* Waterfall bars */}
          {waterfallData.map((item, index) => {
            if (!item || typeof item.value !== "number" || typeof item.startValue !== "number") {
              return null
            }

            const safeValue = isNaN(item.value) ? 0 : item.value
            const safeStartValue = isNaN(item.startValue) ? 0 : item.startValue

            const x = 60 + index * (barWidth + spacing)
            const barHeight =
              item.type === "total"
                ? Math.max(1, (safeValue / maxValue) * chartHeight)
                : Math.max(1, (safeValue / maxValue) * chartHeight)
            const y =
              item.type === "total"
                ? chartHeight - barHeight + 40
                : chartHeight - ((safeStartValue + safeValue) / maxValue) * chartHeight + 40

            const showConnectionLine = index > 0 && item.type !== "total" && waterfallData[index - 1]
            const prevItem = showConnectionLine ? waterfallData[index - 1] : null
            const prevX = prevItem ? 60 + (index - 1) * (barWidth + spacing) : 0
            const prevEndY =
              prevItem && !isNaN(prevItem.startValue) && !isNaN(prevItem.value)
                ? chartHeight - (((prevItem.startValue || 0) + (prevItem.value || 0)) / maxValue) * chartHeight + 40
                : 0

            return (
              <g key={`${item.type}-${index}`}>
                {/* Connection line */}
                {showConnectionLine && prevItem && !isNaN(prevEndY) && !isNaN(y) && (
                  <line
                    x1={prevX + barWidth}
                    y1={prevEndY}
                    x2={x}
                    y2={y}
                    stroke="#D1D5DB"
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                )}

                {/* Bar */}
                <rect x={x} y={y} width={barWidth} height={barHeight} fill={getColor(item.type)} rx={4} />

                {/* Value label on bar */}
                <text
                  x={x + barWidth / 2}
                  y={y - 8}
                  textAnchor="middle"
                  className="text-sm font-semibold"
                  fill={getTextColor(item.type)}
                >
                  {formatMillions(safeValue, currency)}
                </text>

                {/* Category label */}
                <text x={x + barWidth / 2} y={chartHeight + 60} textAnchor="middle" className="text-xs fill-gray-800">
                  {item.label &&
                    item.label.split("\n").map((line, lineIndex) => (
                      <tspan key={lineIndex} x={x + barWidth / 2} dy={lineIndex === 0 ? 0 : 12}>
                        {line}
                      </tspan>
                    ))}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </Card>
  )
}
