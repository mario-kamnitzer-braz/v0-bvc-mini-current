import type { ROIInputs } from "./constants"

export const getCurrencySymbol = (currency: string) => {
  const symbols: Record<string, string> = {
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
  return symbols[currency] || "$"
}

export const getCurrencyName = (currency: string) => {
  const names: Record<string, string> = {
    AUD: "Australian Dollar",
    BRL: "Brazilian Real",
    CAD: "Canadian Dollar",
    CHF: "Swiss Franc",
    EUR: "€",
    GBP: "£",
    HKD: "Hong Kong Dollar",
    JPY: "Japanese Yen",
    MXN: "Mexican Peso",
    NOK: "Norwegian Krone",
    NZD: "NZ$",
    SEK: "kr",
    SGD: "S$",
    USD: "$",
  }
  return names[currency] || currency
}

export const formatCurrency = (value: number, inputs: Partial<ROIInputs>, useMillions: boolean = false) => {
  if (isNaN(value) || value === null || value === undefined) return getCurrencySymbol(inputs?.currency || "USD") + "0"

  // If millions format is enabled, format as X.XM
  if (useMillions) {
    const symbol = getCurrencySymbol(inputs?.currency || "USD")
    const millions = value / 1000000
    return `${symbol}${millions.toFixed(1)}M`
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: inputs?.currency || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// Format currency that should always show actuals (not millions) - for costs like Cost per Dispute, FTE cost, etc.
export const formatCurrencyActuals = (value: number, inputs: Partial<ROIInputs>) => {
  if (isNaN(value) || value === null || value === undefined) return getCurrencySymbol(inputs?.currency || "USD") + "0"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: inputs?.currency || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// Format currency for display - respects the millions toggle for large values
export const formatCurrencyDisplay = (
  value: number,
  inputs: Partial<ROIInputs>,
  displayFormat: "actuals" | "millions"
) => {
  return formatCurrency(value, inputs, displayFormat === "millions")
}

export const formatPercentage = (value: number) => {
  if (isNaN(value) || value === null || value === undefined) return "0.00%"
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}
