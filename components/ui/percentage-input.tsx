"use client"

import type React from "react"

interface PercentageInputProps {
  label: string
  value: number
  onChange: (value: number) => void
  tooltip?: string
  className?: string
}

export function PercentageInput({ label, value, onChange, tooltip, className = "" }: PercentageInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let inputValue = e.target.value.replace(/[^\d.]/g, "")

    // Handle decimal places
    const parts = inputValue.split(".")
    if (parts.length > 2) {
      inputValue = parts[0] + "." + parts[1]
    }
    if (parts[1] && parts[1].length > 2) {
      inputValue = parts[0] + "." + parts[1].substring(0, 2)
    }

    let numericValue = Number.parseFloat(inputValue) || 0
    if (numericValue > 100) numericValue = 100
    if (numericValue < 0) numericValue = 0

    // Convert percentage to decimal for the parent component
    onChange(numericValue / 100)
  }

  const displayValue =
    ((value || 0) * 100) % 1 === 0 ? ((value || 0) * 100).toString() : ((value || 0) * 100).toFixed(2)

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-center mb-1">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        {tooltip && (
          <div className="ml-2 group relative">
            <div className="w-4 h-4 text-gray-400 cursor-help hover:text-indigo-500 transition-colors duration-200 flex items-center justify-center">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div className="absolute bottom-full mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 shadow-xl">
              {tooltip}
            </div>
          </div>
        )}
      </div>
      <div className="relative">
        <input
          type="text"
          value={displayValue}
          onChange={handleChange}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 bg-white hover:border-gray-300 pr-8"
          placeholder="0.00"
        />
        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">%</span>
      </div>
    </div>
  )
}
