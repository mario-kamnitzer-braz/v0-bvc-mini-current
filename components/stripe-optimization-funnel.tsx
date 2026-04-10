"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { DollarSign } from "lucide-react"

interface FunnelProps {
  results: {
    checkout: { revenue: number; profit: number }
    auth: { revenue: number; profit: number }
    fraud: { revenue: number; profit: number; fraudBlockRevenueRecovered: number }
    billing: {
      revenue: number
      profit: number
      authAttribution: number
      recoveryAttribution: number
      costSavings: number
    }
    threeDS: { revenue: number; profit: number }
    total: { revenue: number; profit: number }
  }
  chartMetric: string
  tabsEnabled: {
    conversion: boolean
    auth: boolean
    fraud: boolean
    billing: boolean
    threeDS: boolean
  }
  currency: string // Add this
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

export function StripeOptimizationFunnel({ results, chartMetric, tabsEnabled, currency }: FunnelProps) {
  const [hoveredStage, setHoveredStage] = useState<string | null>(null)

  const dataKey = chartMetric === "Gross Profit" ? "profit" : "revenue"
  const grossMargin = 0.6 // You might want to pass this as a prop

  const funnelStages = [
    {
      id: "purchase",
      title: "Optimize purchase experience",
      description: "Boost conversion with optimized checkout flows and payment methods",
      metrics: [
        { label: "Checkout Conversion", value: tabsEnabled.conversion ? results.checkout[dataKey] : 0 },
        { label: "3DS Conversion", value: tabsEnabled.threeDS ? results.threeDS[dataKey] : 0 },
      ],
      totalValue:
        (tabsEnabled.conversion ? results.checkout[dataKey] : 0) + (tabsEnabled.threeDS ? results.threeDS[dataKey] : 0),
      colors: {
        primary: "#ef4444",
        secondary: "#dc2626",
        highlight: "#fca5a5",
      },
      width: 100,
    },
    {
      id: "acceptance",
      title: "Maximize payment acceptance",
      description: "Increase authorization rates for all payment types",
      metrics: [
        {
          label: "Auth Uplift (One-Time and Recurring)",
          value:
            (tabsEnabled.auth ? results.auth[dataKey] : 0) +
            (tabsEnabled.billing ? results.billing.authAttribution * (dataKey === "profit" ? grossMargin : 1) : 0),
        },
      ],
      totalValue:
        (tabsEnabled.auth ? results.auth[dataKey] : 0) +
        (tabsEnabled.billing ? results.billing.authAttribution * (dataKey === "profit" ? grossMargin : 1) : 0),
      colors: {
        primary: "#f97316",
        secondary: "#ea580c",
        highlight: "#fed7aa",
      },
      width: 85,
    },
    {
      id: "fraud",
      title: "Minimize fraud & dispute costs",
      description: "Reduce fraud losses and dispute management costs",
      metrics: [
        {
          label: "Fraud & Disputes",
          value: tabsEnabled.fraud
            ? chartMetric === "Gross Profit"
              ? results.fraud.profit
              : results.fraud.fraudBlockRevenueRecovered
            : 0,
        },
      ],
      totalValue: tabsEnabled.fraud
        ? chartMetric === "Gross Profit"
          ? results.fraud.profit
          : results.fraud.fraudBlockRevenueRecovered
        : 0,
      colors: {
        primary: "#8b5cf6",
        secondary: "#7c3aed",
        highlight: "#ddd6fe",
      },
      width: 70,
    },
    {
      id: "recovery",
      title: "Improve recurring revenue recovery",
      description: "Reduce involuntary churn with intelligent billing recovery",
      metrics: [
        {
          label: "Billing Recovery",
          value: tabsEnabled.billing
            ? chartMetric === "Gross Profit"
              ? results.billing.recoveryAttribution * grossMargin + results.billing.costSavings
              : results.billing.recoveryAttribution
            : 0,
        },
      ],
      totalValue: tabsEnabled.billing
        ? chartMetric === "Gross Profit"
          ? results.billing.recoveryAttribution * grossMargin + results.billing.costSavings
          : results.billing.recoveryAttribution
        : 0,
      colors: {
        primary: "#84cc16",
        secondary: "#65a30d",
        highlight: "#d9f99d",
      },
      width: 55,
    },
  ]

  // Filter out stages with zero value
  const visibleStages = funnelStages.filter((stage) => stage.totalValue > 0)

  return (
    <Card className="p-8 bg-white overflow-hidden">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Stripe Optimizes Payments at Each Stage</h3>
        <p className="text-gray-600">Comprehensive value delivery across the entire payments funnel</p>
        <p className="text-sm text-indigo-600 font-medium mt-2">Showing: {chartMetric}</p>
      </div>

      {visibleStages.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No enabled stages with positive values to display</p>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-0 max-w-2xl mx-auto relative">
          <style jsx>{`
            .funnel-stage {
              position: relative;
              transition: all 0.3s ease;
              cursor: pointer;
              margin-bottom: 4px;
            }
            
            .funnel-stage:hover {
              transform: translateY(-3px);
              z-index: 10;
            }
            
            .funnel-segment {
              position: relative;
              height: 80px;
              border-radius: 8px;
              display: flex;
              align-items: center;
              justify-content: center;
              text-align: center;
              color: white;
              font-weight: 600;
              font-size: 14px;
              box-shadow: 
                0 6px 12px rgba(0, 0, 0, 0.15),
                inset 0 2px 4px rgba(255, 255, 255, 0.2),
                inset 0 -2px 4px rgba(0, 0, 0, 0.1);
              border: 1px solid rgba(0, 0, 0, 0.1);
              overflow: hidden;
              transition: all 0.3s ease;
            }
            
            .funnel-stage:hover .funnel-segment {
              box-shadow: 
                0 8px 16px rgba(0, 0, 0, 0.2),
                inset 0 2px 4px rgba(255, 255, 255, 0.3),
                inset 0 -2px 4px rgba(0, 0, 0, 0.1);
            }
            
            .funnel-segment::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              height: 50%;
              background: linear-gradient(180deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.1) 100%);
              pointer-events: none;
            }
            
            .funnel-segment::after {
              content: '';
              position: absolute;
              bottom: 0;
              left: 0;
              right: 0;
              height: 2px;
              background: rgba(0, 0, 0, 0.2);
              pointer-events: none;
            }
            
            .funnel-content {
              position: relative;
              z-index: 2;
              padding: 0 16px;
            }
            
            .hover-details {
              position: absolute;
              left: 100%;
              top: 50%;
              transform: translateY(-50%);
              margin-left: 24px;
              width: 340px;
              background: white;
              border-radius: 12px;
              box-shadow: 0 12px 28px rgba(0, 0, 0, 0.15);
              border: 1px solid #e5e7eb;
              padding: 24px;
              z-index: 20;
              opacity: 0;
              visibility: hidden;
              transition: all 0.3s ease;
              pointer-events: none;
            }
            
            .funnel-stage:hover .hover-details {
              opacity: 1;
              visibility: visible;
              pointer-events: auto;
            }
            
            .component-breakdown {
              background: #f8fafc;
              border-radius: 8px;
              padding: 16px;
              margin: 16px 0;
            }
            
            .component-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 8px 0;
              border-bottom: 1px solid #e2e8f0;
            }
            
            .component-item:last-child {
              border-bottom: none;
            }
            
            .component-label {
              font-size: 14px;
              color: #475569;
              font-weight: 500;
            }
            
            .component-value {
              font-size: 14px;
              font-weight: 600;
              color: #1e40af;
            }
            
            .disabled-component {
              opacity: 0.5;
            }
            
            .disabled-text {
              color: #ef4444;
              font-size: 12px;
              font-weight: 500;
            }
            
            @media (max-width: 768px) {
              .hover-details {
                position: fixed;
                left: 50%;
                top: 50%;
                transform: translate(-50%, -50%);
                margin-left: 0;
                width: 90vw;
                max-width: 340px;
              }
            }
          `}</style>

          {visibleStages.map((stage, index) => (
            <div key={stage.id} className="funnel-stage w-full flex justify-center">
              <div
                style={{
                  width: `${stage.width}%`,
                  background: `linear-gradient(135deg, ${stage.colors.primary} 0%, ${stage.colors.secondary} 100%)`,
                }}
                className="funnel-segment"
                onMouseEnter={() => setHoveredStage(stage.id)}
                onMouseLeave={() => setHoveredStage(null)}
              >
                <div className="funnel-content">
                  <div className="font-bold text-sm leading-tight">{stage.title}</div>
                  {stage.totalValue > 0 && (
                    <div className="text-xs opacity-90 mt-1">{formatCurrency(stage.totalValue, currency)}</div>
                  )}
                </div>

                {/* Enhanced Hover Details */}
                <div className="hover-details">
                  <h4 className="font-bold text-gray-900 mb-2 text-lg">{stage.title}</h4>
                  <p className="text-sm text-gray-600 mb-3">{stage.description}</p>

                  <div className="component-breakdown">
                    <h5 className="font-semibold text-gray-800 mb-3 text-sm">Component Breakdown:</h5>
                    {stage.metrics.map((metric, idx) => {
                      const isDisabled =
                        metric.value === 0 &&
                        ((metric.label === "Checkout Conversion" && !tabsEnabled.conversion) ||
                          (metric.label === "3DS Conversion" && !tabsEnabled.threeDS) ||
                          (metric.label === "Auth Uplift (One-Time and Recurring)" &&
                            !tabsEnabled.auth &&
                            !tabsEnabled.billing) ||
                          (metric.label === "Fraud & Disputes" && !tabsEnabled.fraud) ||
                          (metric.label === "Billing Recovery" && !tabsEnabled.billing))

                      return (
                        <div key={idx} className={`component-item ${isDisabled ? "disabled-component" : ""}`}>
                          <span className="component-label">
                            {metric.label}
                            {isDisabled && <span className="disabled-text ml-2">(Disabled)</span>}
                          </span>
                          <span className="component-value">{formatCurrency(metric.value, currency)}</span>
                        </div>
                      )
                    })}
                  </div>

                  {stage.totalValue > 0 && (
                    <div className="border-t-2 border-green-200 pt-3 mt-4">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-gray-900">Total Stage Impact</span>
                        <span className="font-bold text-lg text-green-600">
                          {formatCurrency(stage.totalValue, currency)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Total Value Display */}
          <div className="mt-8 flex flex-col items-center">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center shadow-lg relative">
              <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-full"></div>
              <DollarSign className="h-8 w-8 text-white relative z-10" />
            </div>
            <div className="mt-4 text-center">
              <div className="font-bold text-2xl text-green-600">
                {formatCurrency(results.total[dataKey], currency)}
              </div>
              <div className="text-sm text-gray-600">Total Annual {chartMetric}</div>
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-8 text-center">
        <p className="text-xs text-gray-600">
          Hover over each stage to see detailed breakdown of individual components and their calculated impact
        </p>
      </div>
    </Card>
  )
}
