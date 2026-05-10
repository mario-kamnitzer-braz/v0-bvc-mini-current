"use client"

import { HelpCircle } from "lucide-react"

export function ConversionDistributionChart() {
  return (
    <div className="mt-3">
      <a
        href="https://stripe.highspot.com/items/69cc569eba5437a8b31ef1e0?lfrm=srp.0"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-indigo-600 transition-colors"
      >
        <HelpCircle size={14} />
        <span className="font-medium">Customer Value Metrics Data</span>
      </a>
    </div>
  )
}
