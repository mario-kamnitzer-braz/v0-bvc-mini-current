"use client"

import React from "react"

import { useState } from "react"
import { HelpCircle, X } from "lucide-react"

// Normal distribution PDF
function normalPDF(x: number, mean: number, stdDev: number): number {
  const exponent = -((x - mean) ** 2) / (2 * stdDev ** 2)
  return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent)
}

export function ConversionDistributionChart() {
  const [isOpen, setIsOpen] = useState(false)
  const [hoveredMarker, setHoveredMarker] = useState<string | null>(null)

  // Survey stats (in percentage points)
  const p25 = 5
  const median = 15
  const p75 = 22
  const mean = 14

  // Estimate stdDev from IQR
  const stdDev = (p75 - p25) / 1.35

  // Use a tighter x-range so the markers are more spread across the chart
  const xSpread = 2.8

  // Chart dimensions
  const width = 560
  const height = 220
  const paddingLeft = 40
  const paddingRight = 40
  const paddingTop = 15
  const paddingBottom = 30
  const chartWidth = width - paddingLeft - paddingRight
  const chartHeight = height - paddingTop - paddingBottom

  // X range: center the mean in the middle of the chart
  const halfRange = xSpread * stdDev
  const xMin = mean - halfRange
  const xMax = mean + halfRange

  // Generate curve points
  const points: { x: number; y: number }[] = []
  const steps = 150
  let yMax = 0
  for (let i = 0; i <= steps; i++) {
    const xVal = xMin + (i / steps) * (xMax - xMin)
    const yVal = normalPDF(xVal, mean, stdDev)
    if (yVal > yMax) yMax = yVal
    points.push({ x: xVal, y: yVal })
  }

  // Slight flatten so the peak doesn't clip
  const displayYMax = yMax * 1.15

  const toScreenX = (val: number) => paddingLeft + ((val - xMin) / (xMax - xMin)) * chartWidth
  const toScreenY = (val: number) => paddingTop + chartHeight - (val / displayYMax) * chartHeight
  const baselineY = paddingTop + chartHeight

  // Build filled area clip path up to a given x value
  const buildFilledPathUpTo = (xCutoff: number) => {
    const filteredPoints = points.filter((p) => p.x <= xCutoff)
    if (filteredPoints.length === 0) return ""
    const pathParts = filteredPoints.map(
      (p, i) => `${i === 0 ? "M" : "L"} ${toScreenX(p.x).toFixed(1)} ${toScreenY(p.y).toFixed(1)}`
    )
    // Close the path: line down to baseline, back to start
    const lastX = toScreenX(filteredPoints[filteredPoints.length - 1].x).toFixed(1)
    const firstX = toScreenX(filteredPoints[0].x).toFixed(1)
    return `${pathParts.join(" ")} L ${lastX} ${baselineY.toFixed(1)} L ${firstX} ${baselineY.toFixed(1)} Z`
  }

  // Build curve path
  const curvePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toScreenX(p.x).toFixed(1)} ${toScreenY(p.y).toFixed(1)}`)
    .join(" ")

  // Full filled area
  const fullFilledPath = `${curvePath} L ${toScreenX(points[points.length - 1].x).toFixed(1)} ${baselineY.toFixed(1)} L ${toScreenX(points[0].x).toFixed(1)} ${baselineY.toFixed(1)} Z`

  // Markers - equidistant display positions centered on the median
  // The actual percentile values are 5%, 15%, 22% but we space them evenly on the chart
  const markerSpacing = 12 // percentage points of spacing on each side of median
  const markers = [
    { value: p25, displayX: median - markerSpacing, label: "25th Percentile (Low)", shortLabel: "P25", displayValue: "5%" },
    { value: median, displayX: median, label: "50th Percentile (Median)", shortLabel: "P50", displayValue: "15%" },
    { value: p75, displayX: median + markerSpacing, label: "75th Percentile (High)", shortLabel: "P75", displayValue: "22%" },
  ]

  // Get the hover shaded area path
  const getHoverPath = () => {
    if (!hoveredMarker) return null
    const marker = markers.find((m) => m.shortLabel === hoveredMarker)
    if (!marker) return null
    return buildFilledPathUpTo(marker.displayX)
  }

  const hoverPath = getHoverPath()
  const hoveredMarkerData = markers.find((m) => m.shortLabel === hoveredMarker)

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-indigo-600 transition-colors"
      >
        <HelpCircle size={14} />
        <span className="font-medium">User Research Data</span>
      </button>

      {isOpen && (
        <div className="mt-3 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-lg font-semibold text-gray-900">
                Conversion Uplift Distribution
              </p>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                Statistical distribution of reported checkout conversion uplift across surveyed Stripe users.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-gray-600 ml-3 flex-shrink-0 p-1 rounded-md hover:bg-gray-100 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Average callout box */}
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0" />
            <span className="text-sm font-semibold text-emerald-800">Average: 14%</span>
          </div>

          <div className="flex justify-center -mt-1">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full"
              style={{ maxWidth: width }}
            >
              {/* Default gradient fill */}
              <defs>
                <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#635bff" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#635bff" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              {/* Base filled area (light) */}
              <path d={fullFilledPath} fill="url(#curveGradient)" />

              {/* Hover shaded area (solid purple) */}
              {hoverPath && (
                <path d={hoverPath} fill="#635bff" opacity={0.3} className="transition-opacity duration-200" />
              )}

              {/* Curve line */}
              <path d={curvePath} fill="none" stroke="#635bff" strokeWidth={2.5} />

              {/* Baseline */}
              <line
                x1={paddingLeft}
                y1={baselineY}
                x2={paddingLeft + chartWidth}
                y2={baselineY}
                stroke="#e3e8ee"
                strokeWidth={1}
              />

              {/* Markers */}
              {markers.map((m) => {
                const sx = toScreenX(m.displayX)
                const sy = toScreenY(normalPDF(m.displayX, mean, stdDev))
                const isHovered = hoveredMarker === m.shortLabel
                return (
                  <g
                    key={m.shortLabel}
                    onMouseEnter={() => setHoveredMarker(m.shortLabel)}
                    onMouseLeave={() => setHoveredMarker(null)}
                    style={{ cursor: "pointer" }}
                  >
                    {/* Invisible wider hit area for easier hover */}
                    <rect
                      x={sx - 25}
                      y={sy - 25}
                      width={50}
                      height={baselineY - sy + 25}
                      fill="transparent"
                    />
                    {/* Dashed vertical line */}
                    <line
                      x1={sx}
                      y1={sy}
                      x2={sx}
                      y2={baselineY}
                      stroke="#635bff"
                      strokeWidth={isHovered ? 2 : 1.5}
                      strokeDasharray="5,4"
                      opacity={isHovered ? 0.8 : 0.35}
                    />
                    {/* Dot on curve */}
                    <circle
                      cx={sx}
                      cy={sy}
                      r={isHovered ? 7 : 5}
                      fill={isHovered ? "#635bff" : "white"}
                      stroke="#635bff"
                      strokeWidth={2.5}
                      className="transition-all duration-150"
                    />
                    {/* Hover: show percentage value above dot */}
                    {isHovered && (
                      <>
                        <rect
                          x={sx - 22}
                          y={sy - 36}
                          width={44}
                          height={22}
                          rx={6}
                          fill="#635bff"
                        />
                        <text
                          x={sx}
                          y={sy - 21}
                          textAnchor="middle"
                          fontSize={13}
                          fontWeight={700}
                          fill="white"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          {m.displayValue}
                        </text>
                      </>
                    )}
                    {/* Label below baseline */}
                    <text
                      x={sx}
                      y={baselineY + 16}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={isHovered ? 700 : 500}
                      fill={isHovered ? "#635bff" : "#697386"}
                      fontFamily="system-ui, -apple-system, sans-serif"
                      className="transition-all duration-150"
                    >
                      {m.shortLabel}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Legend - single row */}
          <div className="flex items-center justify-center gap-x-4 mt-2 pt-2 border-t border-gray-100">
            {markers.map((m, i) => (
              <React.Fragment key={m.shortLabel}>
                {i > 0 && <span className="text-gray-300">|</span>}
                <div
                  className={`flex items-center gap-1.5 cursor-pointer rounded-md px-1.5 py-0.5 transition-colors ${
                    hoveredMarker === m.shortLabel ? "bg-indigo-50" : "hover:bg-gray-50"
                  }`}
                  onMouseEnter={() => setHoveredMarker(m.shortLabel)}
                  onMouseLeave={() => setHoveredMarker(null)}
                >
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 bg-[#635bff]" />
                  <span className="text-xs text-gray-600 font-medium whitespace-nowrap">
                    {m.shortLabel}: <span className="font-bold text-gray-800">{m.displayValue}</span>
                  </span>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
