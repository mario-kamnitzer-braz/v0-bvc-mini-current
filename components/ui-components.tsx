"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { HelpCircle, ToggleLeft, ToggleRight } from "lucide-react"

// Toggle Switch Component
export const ToggleSwitch = ({ enabled, onToggle, label }) => (
  <Button
    onClick={onToggle}
    variant="outline"
    size="sm"
    className={`flex items-center gap-2 transition-all duration-300 border-2 font-medium ${
      enabled
        ? "bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200 hover:bg-gradient-to-r hover:from-green-100 hover:to-emerald-100 shadow-sm"
        : "bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200 hover:bg-gradient-to-r hover:from-red-100 hover:to-rose-100 shadow-sm"
    }`}
  >
    {enabled ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
    {enabled ? "Enabled" : "Disabled"}
  </Button>
)

// Card Components
export const Card = ({ children, className = "" }) => (
  <div
    className={`bg-white rounded-2xl shadow-lg border border-gray-100 p-8 hover:shadow-xl transition-all duration-300 ${className}`}
  >
    {children}
  </div>
)

export const CardHeader = ({ children, className = "" }) => <div className={`mb-6 ${className}`}>{children}</div>

export const CardContent = ({ children, className = "" }) => <div className={className}>{children}</div>

export const CardTitle = ({ children, icon: Icon }) => (
  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
    {Icon && (
      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mr-4 shadow-md">
        <Icon className="text-white" size={24} />
      </div>
    )}
    {children}
  </h2>
)

// Input Components
export const InputGroup = ({
  label,
  value,
  onChange,
  type = "number",
  step = "0.01",
  isPercentage = false,
  tooltip,
  disabled = false,
  placeholder,
}: {
  label: any
  value: any
  onChange: any
  type?: string
  step?: string
  isPercentage?: boolean
  tooltip: any
  disabled?: boolean
  placeholder?: string
}) => (
  <div className="mb-6">
    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
      {label}
      {tooltip && (
        <div className="relative group ml-2">
          <HelpCircle
            size={16}
            className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
          />
          <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
            {tooltip}
          </div>
        </div>
      )}
    </label>
    <div className="relative">
      <input
        type={type}
        step={step}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 ${disabled ? "bg-gray-50 text-gray-500" : "bg-white hover:border-gray-300"}`}
      />
      {isPercentage && (
        <span className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 font-medium">%</span>
      )}
    </div>
  </div>
)

export const TextInputGroup = ({ label, value, onChange, tooltip, placeholder }) => (
  <div className="mb-6">
    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
      {label}
      {tooltip && (
        <div className="relative group ml-2">
          <HelpCircle
            size={16}
            className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
          />
          <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
            {tooltip}
          </div>
        </div>
      )}
    </label>
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 bg-white hover:border-gray-300"
    />
  </div>
)

export const FormattedNumberInput = ({ label, value, onChange, tooltip, currency = "USD" }) => {
  const [displayValue, setDisplayValue] = useState("")
  const [isFocused, setIsFocused] = useState(false)

  const getCurrencySymbol = (curr) => {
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

  useEffect(() => {
    if (!isFocused) {
      const formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
      setDisplayValue(formatter.format(value || 0))
    }
  }, [value, isFocused, currency])

  const handleOnChange = (e) => {
    const rawValue = e.target.value
    setDisplayValue(rawValue)
    const numericValue = Number.parseFloat(rawValue.replace(/,/g, ""))
    if (!isNaN(numericValue)) {
      onChange(numericValue)
    } else if (rawValue === "") {
      onChange(0)
    }
  }

  const handleOnBlur = () => {
    setIsFocused(false)
    setDisplayValue(new Intl.NumberFormat("en-US").format(value || 0))
  }

  const handleOnFocus = () => {
    setIsFocused(true)
    setDisplayValue(String(value))
  }

  return (
    <div className="mb-6">
      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
        {label}
        {tooltip && (
          <div className="relative group ml-2">
            <HelpCircle
              size={16}
              className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
            />
            <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
              {tooltip}
            </div>
          </div>
        )}
      </label>
      <div className="relative">
        <input
          type="text"
          value={displayValue}
          onChange={handleOnChange}
          onBlur={handleOnBlur}
          onFocus={handleOnFocus}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 bg-white hover:border-gray-300"
        />
      </div>
    </div>
  )
}

export const DropdownGroup = ({ label, value, onChange, options, tooltip }) => (
  <div className="mb-6">
    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
      {label}
      {tooltip && (
        <div className="relative group ml-2">
          <HelpCircle
            size={16}
            className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
          />
          <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
            {tooltip}
          </div>
        </div>
      )}
    </label>
    <select
      value={value}
      onChange={onChange}
      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 bg-white hover:border-gray-300"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
)

export const Gauge = ({ label, value, onChange, min = 0, max = 6, step = 0.1, tooltip, colorStops }) => {
  const percentageValue = value * 100
  const range = max - min
  const stop1 = range > 0 ? (100 * (colorStops[0].threshold - min)) / range : 0
  const stop2 = range > 0 ? (100 * (colorStops[1].threshold - min)) / range : 0
  const gradient = `linear-gradient(to right, ${colorStops[0].trackColor} 0%, ${colorStops[0].trackColor} ${stop1}%, ${colorStops[1].trackColor} ${stop1}%, ${colorStops[1].trackColor} ${stop2}%, ${colorStops[2].trackColor} ${stop2}%, ${colorStops[2].trackColor} 100%)`

  return (
    <div className="mb-6">
      <style>{`
                .gauge-slider {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 100%;
                    height: 12px;
                    border-radius: 6px;
                    outline: none;
                    opacity: 0.9;
                    transition: opacity .3s;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }
                .gauge-slider:hover {
                    opacity: 1;
                    box-shadow: 0 4px 8px rgba(0,0,0,0.15);
                }
                .gauge-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #635BFF 0%, #7C3AED 100%);
                    cursor: pointer;
                    border: 4px solid white;
                    box-shadow: 0 4px 12px rgba(99, 91, 255, 0.4);
                    transition: all 0.2s ease;
                }
                .gauge-slider::-webkit-slider-thumb:hover {
                    transform: scale(1.1);
                    box-shadow: 0 6px 16px rgba(99, 91, 255, 0.6);
                }
                .gauge-slider::-moz-range-thumb {
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #635BFF 0%, #7C3AED 100%);
                    cursor: pointer;
                    border: 4px solid white;
                    box-shadow: 0 4px 12px rgba(99, 91, 255, 0.4);
                    transition: all 0.2s ease;
                }
            `}</style>
      <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
        {label}
        {tooltip && (
          <div className="relative group ml-2">
            <HelpCircle
              size={16}
              className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
            />
            <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
              {tooltip}
            </div>
          </div>
        )}
        <span className="ml-auto font-bold text-xl text-indigo-600 bg-gradient-to-r from-indigo-100 to-purple-100 px-3 py-1 rounded-lg">
          {percentageValue.toFixed(2)}%
        </span>
      </label>
      <div className="px-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={percentageValue}
          onChange={onChange}
          className="gauge-slider"
          style={{ background: gradient }}
        />
        <div className="flex text-xs text-gray-500 mt-2 px-1">
          <span className="w-1/6 text-left font-medium">{min}%</span>
          <span className="w-2/6 text-left text-blue-600 font-semibold">Conservative</span>
          <span className="w-2/6 text-right text-red-600 font-semibold">Aggressive</span>
          <span className="w-1/6 text-right font-medium">{max}%</span>
        </div>
      </div>
    </div>
  )
}

export const ResultDisplay = ({ label, value, tooltip, isSubItem = false, currency = "USD" }) => {
  // If value is already formatted (contains currency symbol), use as-is
  // Otherwise, format it with the specified currency
  const formattedValue =
    typeof value === "string" &&
    (value.includes("$") || value.includes("€") || value.includes("£") || value.includes("¥"))
      ? value
      : value

  return (
    <div
      className={`flex justify-between items-center py-4 ${isSubItem ? "pl-6 bg-gray-50 rounded-lg mx-2" : ""} border-b border-gray-100 last:border-b-0`}
    >
      <div className={`flex items-center ${isSubItem ? "text-sm text-gray-600" : "text-gray-700"}`}>
        <span className="font-medium">{label}</span>
        {tooltip && (
          <div className="relative group ml-2">
            <HelpCircle
              size={14}
              className="text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200"
            />
            <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
              {tooltip}
            </div>
          </div>
        )}
      </div>
      <p suppressHydrationWarning className={`font-bold ${isSubItem ? "text-lg text-gray-800" : "text-xl text-indigo-600"}`}>{formattedValue}</p>
    </div>
  )
}

export const Section = ({ children }) => <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">{children}</div>

export const TabButton = ({ children, onClick, isActive, enabled = true }) => (
  <button
    onClick={onClick}
    className={`px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 border-2 whitespace-nowrap ${
      isActive ? "shadow-lg transform scale-105" : "hover:shadow-md"
    }`}
    style={{
      backgroundColor: isActive ? "#4f46e5" : "white",
      backgroundImage: isActive ? "linear-gradient(to right, #4f46e5, #9333ea)" : "none",
      color: isActive ? "white" : "#374151",
      borderColor: enabled ? (isActive ? "#4f46e5" : "#10b981") : "#ef4444",
    }}
  >
    {children}
  </button>
)
