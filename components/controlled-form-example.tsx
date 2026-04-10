"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Helper function to get currency symbol
const getCurrencySymbol = (currency: string) => {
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

// Helper function to format currency
const formatCurrency = (value: number, currency: string) => {
  if (isNaN(value) || value === null || value === undefined) {
    return getCurrencySymbol(currency) + "0"
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// Helper function to format percentage
const formatPercentage = (value: number) => {
  if (isNaN(value) || value === null || value === undefined) return "0.00%"
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function ControlledFormExample() {
  // Proper state initialization with defined default values
  const [inputs, setInputs] = useState({
    userName: "",
    annualRevenue: 1000000000,
    grossMargin: 0.6,
    currency: "USD",
  })

  // Currency options
  const currencyOptions = [
    { value: "AUD", label: "AUD - Australian Dollar" },
    { value: "BRL", label: "BRL - Brazilian Real" },
    { value: "CAD", label: "CAD - Canadian Dollar" },
    { value: "CHF", label: "CHF - Swiss Franc" },
    { value: "EUR", label: "EUR - Euro" },
    { value: "GBP", label: "GBP - British Pound" },
    { value: "HKD", label: "HKD - Hong Kong Dollar" },
    { value: "JPY", label: "JPY - Japanese Yen" },
    { value: "MXN", label: "MXN - Mexican Peso" },
    { value: "NOK", label: "NOK - Norwegian Krone" },
    { value: "NZD", label: "NZD - New Zealand Dollar" },
    { value: "SEK", label: "SEK - Swedish Krona" },
    { value: "SGD", label: "SGD - Singapore Dollar" },
    { value: "USD", label: "USD - US Dollar" },
  ]

  // Safe text input handler - always ensures string value
  const handleTextInputChange = (e: React.ChangeEvent<HTMLInputElement>, key: string) => {
    const value = e.target.value || "" // Never allow undefined
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  // Safe number input handler - always ensures numeric value
  const handleNumberInputChange = (e: React.ChangeEvent<HTMLInputElement>, key: string) => {
    const value = e.target.value || "0"
    const numericValue = Number.parseFloat(value)
    setInputs((prev) => ({
      ...prev,
      [key]: isNaN(numericValue) ? 0 : numericValue,
    }))
  }

  // Safe percentage input handler - stores as decimal, displays as percentage
  const handlePercentageInputChange = (e: React.ChangeEvent<HTMLInputElement>, key: string) => {
    let value = e.target.value || "0"

    // Remove any non-numeric characters except decimal point
    value = value.replace(/[^\d.]/g, "")

    let numericValue = Number.parseFloat(value) || 0

    // Cap at 100%
    if (numericValue > 100) {
      numericValue = 100
    }

    // Ensure it's not negative
    if (numericValue < 0) {
      numericValue = 0
    }

    // Convert to decimal for storage (percentage / 100)
    const decimalValue = numericValue / 100

    setInputs((prev) => ({ ...prev, [key]: decimalValue }))
  }

  // Safe dropdown handler - always ensures string value
  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>, key: string) => {
    const value = e.target.value || "USD" // Default fallback
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  // Form submission handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log("Form submitted with values:", inputs)
    alert(
      `Form submitted!\nCompany: ${inputs.userName}\nRevenue: ${formatCurrency(inputs.annualRevenue, inputs.currency)}\nMargin: ${formatPercentage(inputs.grossMargin)}\nCurrency: ${inputs.currency}`,
    )
  }

  // Reset form handler
  const handleReset = () => {
    setInputs({
      userName: "",
      annualRevenue: 1000000000,
      grossMargin: 0.6,
      currency: "USD",
    })
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card className="p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Controlled Form Example</h2>
          <p className="text-gray-600">
            This form demonstrates proper controlled input handling without React warnings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Company Name - Text Input */}
          <div className="space-y-2">
            <Label htmlFor="userName" className="text-sm font-medium text-gray-700">
              Company Name
            </Label>
            <Input
              id="userName"
              type="text"
              value={inputs.userName || ""} // Always defined - never undefined
              onChange={(e) => handleTextInputChange(e, "userName")}
              placeholder="Enter your company name"
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              Current value: "{inputs.userName || ""}" (length: {(inputs.userName || "").length})
            </p>
          </div>

          {/* Annual Revenue - Number Input */}
          <div className="space-y-2">
            <Label htmlFor="annualRevenue" className="text-sm font-medium text-gray-700">
              Annual Revenue ({inputs.currency || "USD"})
            </Label>
            <Input
              id="annualRevenue"
              type="number"
              value={inputs.annualRevenue || 0} // Always defined - never undefined
              onChange={(e) => handleNumberInputChange(e, "annualRevenue")}
              min="0"
              step="1000000"
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              Formatted: {formatCurrency(inputs.annualRevenue || 0, inputs.currency || "USD")}
            </p>
          </div>

          {/* Gross Margin - Percentage Input */}
          <div className="space-y-2">
            <Label htmlFor="grossMargin" className="text-sm font-medium text-gray-700">
              Gross Margin (%)
            </Label>
            <Input
              id="grossMargin"
              type="number"
              value={(inputs.grossMargin || 0) * 100} // Convert decimal to percentage for display
              onChange={(e) => handlePercentageInputChange(e, "grossMargin")}
              min="0"
              max="100"
              step="0.1"
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              Stored as decimal: {inputs.grossMargin || 0} | Displayed as: {formatPercentage(inputs.grossMargin || 0)}
            </p>
          </div>

          {/* Currency - Select Dropdown */}
          <div className="space-y-2">
            <Label htmlFor="currency" className="text-sm font-medium text-gray-700">
              Currency
            </Label>
            <select
              id="currency"
              value={inputs.currency || "USD"} // Always defined - never undefined
              onChange={(e) => handleDropdownChange(e, "currency")}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {currencyOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500">Symbol: {getCurrencySymbol(inputs.currency || "USD")}</p>
          </div>

          {/* Form Actions */}
          <div className="flex gap-4 pt-4">
            <Button type="submit" className="flex-1">
              Submit Form
            </Button>
            <Button type="button" variant="outline" onClick={handleReset} className="flex-1 bg-transparent">
              Reset Form
            </Button>
          </div>
        </form>

        {/* Debug Information */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Debug Information</h3>
          <pre className="text-xs text-gray-600 overflow-x-auto">{JSON.stringify(inputs, null, 2)}</pre>
          <div className="mt-2 text-xs text-gray-500">
            <p>• All input values are always defined (never undefined)</p>
            <p>• Text inputs use: value={`{inputs.field || ""}`}</p>
            <p>• Number inputs use: value={`{inputs.field || 0}`}</p>
            <p>• Percentage inputs use: value={`{(inputs.field || 0) * 100}`}</p>
            <p>• Dropdown inputs use: value={`{inputs.field || "defaultValue"}`}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
