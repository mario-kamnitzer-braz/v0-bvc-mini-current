export interface MetricData {
  label: string
  value: string
}

export interface TabData {
  title: string
  metrics: Array<{
    label: string
    value: string
  }>
  valueProposition: string
  waterfallData?: Array<{
    label: string
    value: number
    type: string
    category: string
  }>
}

export const formatCurrency = (amount: number, currency = "USD"): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export const formatPercentage = (value: number): string => {
  return `${(value * 100).toFixed(2)}%`
}

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(value)
}

export const formatMillions = (value: number, currency = "USD"): string => {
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

  if (Math.abs(value) >= 1000000) {
    return `${getCurrencySymbol(currency)}${(value / 1000000).toFixed(1)}M`
  }
  return formatCurrency(value, currency)
}

export const generateSlideTitle = (tabName: string): string => {
  const titleMap: { [key: string]: string } = {
    Summary: "Stripe Value Analysis - Executive Summary",
    "Checkout Conversion": "Checkout Conversion Optimization",
    "Authorization Uplift": "Authorization Rate Optimization",
    "Fraud & Disputes": "Fraud Prevention & Dispute Management",
    "Billing Revenue Recovery": "Billing & Subscription Revenue Recovery",
    "3DS Conversion": "3D Secure & SCA Optimization",
  }

  return titleMap[tabName] || tabName
}

export const prepareTabDataForExport = (
  tabName: string,
  calculations: any,
  valueProposition: string,
  inputs?: any,
  tabsEnabled?: any,
): TabData => {
  const currency = inputs?.currency || "USD"
  const metrics: Array<{ label: string; value: string }> = []

  // Add metrics based on tab type with updated requirements
  switch (tabName.toLowerCase()) {
    case "summary":
      // First metric should be Total Payment Volume
      if (inputs?.annualRevenue) {
        metrics.push({
          label: "Total Payment Volume Assumption",
          value: formatCurrency(inputs.annualRevenue, currency),
        })
      }
      if (calculations.total?.revenue) {
        metrics.push({
          label: "Total Annual Revenue Uplift",
          value: formatCurrency(calculations.total.revenue, currency),
        })
      }
      if (calculations.total?.profit) {
        metrics.push({
          label: "Total Annual Gross Profit Impact",
          value: formatCurrency(calculations.total.profit, currency),
        })
      }

      // Create waterfall data for Summary
      const waterfallData = []
      if (tabsEnabled?.conversion && calculations.checkout?.profit > 0) {
        waterfallData.push({
          label: formatMillions(calculations.checkout.profit, currency),
          value: calculations.checkout.profit,
          type: "growth",
          category: "Checkout\nConversion",
        })
      }

      const combinedAuthRevenue =
        (tabsEnabled?.auth
          ? (calculations.auth?.revenue || 0) + (calculations.auth?.networkCostSavings || 0)
          : 0) +
        (tabsEnabled?.billing ? calculations.billing?.authAttribution || 0 : 0)

      if (combinedAuthRevenue > 0) {
        waterfallData.push({
          label: formatMillions(combinedAuthRevenue, currency),
          value: combinedAuthRevenue,
          type: "growth",
          category: "Authorization\nOptimization",
        })
      }

      if (tabsEnabled?.threeDS && calculations.threeDS?.revenue > 0) {
        waterfallData.push({
          label: formatMillions(calculations.threeDS.revenue, currency),
          value: calculations.threeDS.revenue,
          type: "growth",
          category: "3DS\nConversion",
        })
      }

      if (tabsEnabled?.fraud && calculations.fraud?.profit > 0) {
        waterfallData.push({
          label: formatMillions(calculations.fraud.profit, currency),
          value: calculations.fraud.profit,
          type: "risk",
          category: "Fraud &\nDisputes",
        })
      }

      const billingRecoveryRevenue = tabsEnabled?.billing
        ? (calculations.billing?.recoveryAttribution || 0) + (calculations.billing?.costSavings || 0)
        : 0
      if (billingRecoveryRevenue > 0) {
        waterfallData.push({
          label: formatMillions(billingRecoveryRevenue, currency),
          value: billingRecoveryRevenue,
          type: "efficiency",
          category: "Billing\nRecovery",
        })
      }

      waterfallData.push({
        label: formatMillions(calculations.total?.profit || 0, currency),
        value: calculations.total?.profit || 0,
        type: "total",
        category: "Total\nBenefits",
      })

      return {
        title: generateSlideTitle(tabName),
        metrics,
        valueProposition,
        waterfallData,
      }

    case "checkout conversion":
      if (calculations.checkout?.revenue) {
        metrics.push({
          label: "Incremental Annual Revenue",
          value: formatCurrency(calculations.checkout.revenue, currency),
        })
      }
      if (calculations.checkout?.profit) {
        metrics.push({
          label: "Gross Profit Impact",
          value: formatCurrency(calculations.checkout.profit, currency),
        })
      }
      if (inputs?.checkoutConversionUplift) {
        metrics.push({
          label: "Conversion Rate Uplift",
          value: formatPercentage(inputs.checkoutConversionUplift),
        })
      }
      break

    case "authorization uplift":
      if (calculations.auth?.revenue) {
        metrics.push({
          label: "Incremental Annual Revenue",
          value: formatCurrency(calculations.auth.revenue, currency),
        })
      }
      if (calculations.auth?.profit) {
        metrics.push({
          label: "Gross Profit Impact",
          value: formatCurrency(calculations.auth.profit, currency),
        })
      }
      if (inputs?.currentAuthRate) {
        metrics.push({
          label: "Current Authorization Rate",
          value: formatPercentage(inputs.currentAuthRate),
        })
      }
      if (inputs?.authRateUplift) {
        metrics.push({
          label: "Projected Authorization Uplift",
          value: formatPercentage(inputs.authRateUplift),
        })
      }
      if (inputs?.nonRecurringPaymentVolume) {
        metrics.push({
          label: "% of Payment Volume is Non-Recurring",
          value: formatPercentage(inputs.nonRecurringPaymentVolume),
        })
      }
      break

    case "fraud & disputes":
      if (calculations.fraud?.disputeCostSavings) {
        metrics.push({
          label: "Annual Dispute Cost Savings",
          value: formatCurrency(calculations.fraud.disputeCostSavings, currency),
        })
      }
      if (calculations.fraud?.fraudLossPrevented) {
        metrics.push({
          label: "Fraud Loss Prevention",
          value: formatCurrency(calculations.fraud.fraudLossPrevented, currency),
        })
      }
      if (calculations.fraud?.fraudBlockRevenueRecovered) {
        metrics.push({
          label: "Revenue Recovered (Fewer Fraud Blocks)",
          value: formatCurrency(calculations.fraud.fraudBlockRevenueRecovered, currency),
        })
      }
      if (calculations.fraud?.profit) {
        metrics.push({
          label: "Total Gross Profit Impact",
          value: formatCurrency(calculations.fraud.profit, currency),
        })
      }
      if (inputs?.fraudBlockReduction) {
        metrics.push({
          label: "% Reduction in Fraud Block Rate",
          value: formatPercentage(inputs.fraudBlockReduction),
        })
      }
      break

    case "billing revenue recovery":
      if (calculations.billing?.revenue) {
        metrics.push({
          label: "Incremental Annual Revenue",
          value: formatCurrency(calculations.billing.revenue, currency),
        })
      }
      if (calculations.billing?.authAttribution) {
        metrics.push({
          label: "Attributed to Auth Rate Increase",
          value: formatCurrency(calculations.billing.authAttribution, currency),
        })
      }
      if (calculations.billing?.recoveryAttribution) {
        metrics.push({
          label: "Attributed to Billing Recovery",
          value: formatCurrency(calculations.billing.recoveryAttribution, currency),
        })
      }
      if (calculations.billing?.profit) {
        metrics.push({
          label: "Gross Profit Impact",
          value: formatCurrency(calculations.billing.profit, currency),
        })
      }
      if (inputs?.subscriptionFrequency) {
        metrics.push({
          label: "Subscription Frequency",
          value: inputs.subscriptionFrequency,
        })
      }
      break

    case "3ds conversion":
      if (calculations.threeDS?.calc?.total3DSConversionUplift) {
        metrics.push({
          label: "Total 3DS Conversion Uplift",
          value: formatPercentage(calculations.threeDS.calc.total3DSConversionUplift),
        })
      }
      if (calculations.threeDS?.revenue) {
        metrics.push({
          label: "Incremental Annual Revenue",
          value: formatCurrency(calculations.threeDS.revenue, currency),
        })
      }
      if (calculations.threeDS?.profit) {
        metrics.push({
          label: "Gross Profit Impact",
          value: formatCurrency(calculations.threeDS.profit, currency),
        })
      }
      if (inputs?.threeDSCurrentAuthRate) {
        metrics.push({
          label: "Current Authorization Rate",
          value: formatPercentage(inputs.threeDSCurrentAuthRate),
        })
      }
      if (inputs?.threeDSStripeAuthRate) {
        metrics.push({
          label: "Stripe Authorization Rate",
          value: formatPercentage(inputs.threeDSStripeAuthRate),
        })
      }
      break

    default:
      // Generic metrics handling
      Object.entries(calculations).forEach(([key, value]) => {
        if (typeof value === "number" && value > 0) {
          let formattedValue: string
          if (key.toLowerCase().includes("rate") || key.toLowerCase().includes("percentage")) {
            formattedValue = formatPercentage(value)
          } else if (
            key.toLowerCase().includes("revenue") ||
            key.toLowerCase().includes("cost") ||
            key.toLowerCase().includes("savings")
          ) {
            formattedValue = formatCurrency(value, currency)
          } else {
            formattedValue = formatNumber(value)
          }

          metrics.push({
            label: key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase()),
            value: formattedValue,
          })
        }
      })
  }

  return {
    title: generateSlideTitle(tabName),
    metrics,
    valueProposition,
  }
}

// Simple JSON export utility
export const exportToJSON = (data, fileName = "export") => {
  try {
    const dataStr = JSON.stringify(data, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)

    const exportFileDefaultName = `${fileName}_${new Date().toISOString().split("T")[0]}.json`

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()

    return true
  } catch (error) {
    console.error("Error creating JSON export:", error)
    throw error
  }
}
