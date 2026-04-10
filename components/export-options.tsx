"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Presentation, Loader2, Download, FileText, AlertCircle, ExternalLink, MessageSquare } from "lucide-react"
import { exportToPowerPoint } from "@/utils/powerpoint-export"
import type { TabData } from "@/utils/export-utils"

interface ExportOptionsProps {
  allTabsData: TabData[]
  companyName?: string
  onExport: () => Promise<void>
  isLoading: boolean
  tabName?: string
  showToggle?: boolean
  toggleEnabled?: boolean
  onToggle?: () => void
  toggleLabel?: string
}

export function ExportOptions({
  allTabsData,
  companyName,
  onExport,
  isLoading,
  tabName = "Analysis",
  showToggle = false,
  toggleEnabled = false,
  onToggle,
  toggleLabel = "Include in totals",
}: ExportOptionsProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportSuccess, setExportSuccess] = useState(false)

  const handlePowerPointExport = async () => {
    // Validate data before export
    if (!allTabsData || allTabsData.length === 0) {
      setExportError("No data available to export")
      setTimeout(() => setExportError(null), 3000)
      return
    }

    // Check if any tab data is missing required fields
    const invalidTabs = allTabsData.filter(
      (tab) => !tab || !tab.title || !tab.metrics || !Array.isArray(tab.metrics) || !tab.valueProposition,
    )

    if (invalidTabs.length > 0) {
      setExportError("Some tab data is incomplete. Please refresh and try again.")
      setTimeout(() => setExportError(null), 5000)
      return
    }

    setIsExporting(true)
    setExportError(null)
    setExportSuccess(false)

    try {
      const presentationName = companyName ? `${companyName}_Stripe_Value_Analysis` : "Stripe_Value_Analysis"

      await exportToPowerPoint(allTabsData, presentationName)

      // Show success message
      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 3000)
    } catch (error) {
      console.error("Export failed:", error)

      // Provide more specific error messages
      let errorMessage = "Export failed"
      if (error instanceof Error) {
        if (error.message.includes("HTTP")) {
          errorMessage = "Network error - please check your connection and try again"
        } else if (error.message.includes("empty")) {
          errorMessage = "Generated file is empty - please try again"
        } else {
          errorMessage = error.message
        }
      }

      setExportError(errorMessage)
      setTimeout(() => setExportError(null), 5000)
    } finally {
      setIsExporting(false)
    }
  }

  const handleGoogleSheetsBackup = () => {
    window.open(
      "https://docs.google.com/spreadsheets/d/1um6EL4Nur6wkwA6VMHCABbuBaNR_nn2vssR2YoGj6jg/edit?gid=499414645#gid=499414645",
      "_blank",
      "noopener,noreferrer",
    )
  }

  const handleProvideFeedback = () => {
    window.open(
      "https://docs.google.com/forms/d/e/1FAIpQLSeYbXYAZr8lev-HlddjzID2oCYB7hO_yvqWo2430r9tZ7cnGA/viewform?usp=header",
      "_blank",
      "noopener,noreferrer",
    )
  }

  const hasValidData =
    allTabsData &&
    allTabsData.length > 0 &&
    allTabsData.every((tab) => tab && tab.title && tab.metrics && tab.valueProposition)

  return (
    <div className="flex justify-between items-center w-full relative">
      {/* Toggle Switch on the left */}
      {showToggle && (
        <Button
          onClick={onToggle}
          variant="outline"
          size="sm"
          className={`flex items-center gap-2 transition-all duration-300 border-2 font-medium ${
            toggleEnabled
              ? "bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200 hover:bg-gradient-to-r hover:from-green-100 hover:to-emerald-100 shadow-sm"
              : "bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200 hover:bg-gradient-to-r hover:from-red-100 hover:to-rose-100 shadow-sm"
          }`}
        >
          {toggleEnabled ? "Enabled" : "Disabled"}
        </Button>
      )}

      {/* Export buttons on the right */}
      <div className="flex gap-3">
        <Button
          onClick={handlePowerPointExport}
          disabled={isExporting || !hasValidData}
          className="flex items-center gap-2 bg-transparent hover:bg-gray-50 transition-all duration-200"
          variant="outline"
          size="sm"
          title={!hasValidData ? "No data available to export" : "Export to PowerPoint slides"}
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : exportSuccess ? (
            <>
              <Download className="h-4 w-4 text-green-600" />
              <span className="text-green-600">Downloaded!</span>
            </>
          ) : (
            <>
              <Presentation className="h-4 w-4" />
              Export to Slides
            </>
          )}
        </Button>

        <Button
          onClick={handleGoogleSheetsBackup}
          className="flex items-center gap-2 bg-transparent hover:bg-gray-50 transition-all duration-200"
          variant="outline"
          size="sm"
          title="Open Google Sheets backup"
        >
          <ExternalLink className="h-4 w-4" />
          Google Sheets Backup
        </Button>

        <Button
          onClick={handleProvideFeedback}
          className="flex items-center gap-2 bg-transparent hover:bg-gray-50 transition-all duration-200"
          variant="outline"
          size="sm"
          title="Provide feedback"
        >
          <MessageSquare className="h-4 w-4" />
          Provide Feedback
        </Button>
      </div>

      {/* Success Message */}
      {exportSuccess && (
        <div className="absolute top-12 right-0 p-3 bg-green-50 border border-green-200 rounded-md shadow-lg z-10 min-w-[200px]">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-green-600" />
            <p className="text-sm text-green-700 font-medium">PowerPoint exported successfully!</p>
          </div>
          <p className="text-xs text-green-600 mt-1">High-resolution 16:9 format</p>
        </div>
      )}

      {/* Error Message */}
      {exportError && (
        <div className="absolute top-12 right-0 p-3 bg-red-50 border border-red-200 rounded-md shadow-lg z-10 max-w-[300px]">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <p className="text-sm text-red-600 font-medium">Export Error</p>
          </div>
          <p className="text-xs text-red-500">{exportError}</p>
          <p className="text-xs text-gray-500 mt-2">Please try again or contact support if the issue persists.</p>
        </div>
      )}

      {/* Data validation warning */}
      {!hasValidData && (
        <div className="absolute top-12 right-0 p-3 bg-yellow-50 border border-yellow-200 rounded-md shadow-lg z-10 max-w-[250px]">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <p className="text-sm text-yellow-700 font-medium">No Data Available</p>
          </div>
          <p className="text-xs text-yellow-600">Please ensure all calculations are complete before exporting.</p>
        </div>
      )}
    </div>
  )
}
