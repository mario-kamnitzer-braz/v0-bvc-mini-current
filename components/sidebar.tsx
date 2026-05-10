"use client"

import { useState } from "react"
import { Calculator, FileText, CheckCircle, ChevronLeft, ChevronRight, Search, Layers, ExternalLink } from "lucide-react"

interface SidebarProps {
  activeApp: string
  onAppChange: (app: string) => void
}

export function Sidebar({ activeApp, onAppChange }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const menuItems = [
    {
      id: "roi-mini",
      label: "Direct Users",
      icon: Calculator,
      description: "Value calculator",
    },
    {
      id: "platforms",
      label: "Platforms",
      icon: Layers,
      description: "Value calculator",
      externalLink: "https://platforms-mini.vercel.app/",
    },
    {
      id: "value-narrative",
      label: "Value Narrative Builder",
      icon: FileText,
      description: "Generate compelling value narratives",
    },
    {
      id: "caseStudy",
      label: "Case Study Search",
      icon: Search,
      description: "Find relevant case studies",
    },
    {
      id: "stripe-qualifier",
      label: "Product Qualifier",
      icon: CheckCircle,
      description: "Assess product fit and qualification",
    },
  ]

  return (
    <div
      className={`fixed left-0 top-0 h-full shadow-2xl transition-all duration-300 z-50 ${
        isCollapsed ? "w-16" : "w-72"
      }`}
      style={{
        backgroundColor: "#0f172a",
        backgroundImage: "linear-gradient(to bottom, #0f172a, #1e293b)",
        color: "white",
      }}
    >
      {/* Header */}
      <div
        className="p-6 border-b"
        style={{
          borderColor: "#475569",
          backgroundColor: "transparent",
        }}
      >
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div>
              <h1 className="text-xl font-bold" style={{ color: "white" }}>
                BVC Tools
              </h1>
              <p className="text-sm mt-1" style={{ color: "#cbd5e1" }}>
                Business Value Suite
              </p>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 rounded-lg transition-colors duration-200"
            style={{
              color: "white",
              backgroundColor: "transparent",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#475569"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent"
            }}
          >
            {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="p-4 space-y-2" style={{ backgroundColor: "transparent" }}>
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeApp === item.id
          const hasExternalLink = "externalLink" in item && item.externalLink

          const handleClick = () => {
            if (hasExternalLink) {
              window.open(item.externalLink, "_blank", "noopener,noreferrer")
            } else {
              onAppChange(item.id)
            }
          }

          return (
            <button
              key={item.id}
              onClick={handleClick}
              className="w-full flex items-center gap-4 p-4 rounded-xl transition-all duration-200 group"
              style={{
                backgroundColor: isActive ? "#4f46e5" : "transparent",
                backgroundImage: isActive ? "linear-gradient(to right, #4f46e5, #9333ea)" : "none",
                color: "white",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = "#475569"
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = "transparent"
                }
              }}
              title={isCollapsed ? item.label : ""}
            >
              <div
                className="flex-shrink-0 p-2 rounded-lg"
                style={{
                  backgroundColor: isActive ? "rgba(255, 255, 255, 0.2)" : "#475569",
                }}
              >
                <Icon size={20} style={{ color: "white" }} />
              </div>

              {!isCollapsed && (
                <div className="flex-1 text-left">
                  <div className="font-semibold flex items-center gap-2" style={{ color: "white" }}>
                    {item.label}
                    {hasExternalLink && <ExternalLink size={14} style={{ color: "#94a3b8" }} />}
                  </div>
                  <div
                    className="text-sm"
                    style={{
                      color: isActive ? "rgba(255, 255, 255, 0.8)" : "#94a3b8",
                    }}
                  >
                    {item.description}
                  </div>
                </div>
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div
        className="absolute bottom-0 left-0 right-0 p-4 border-t"
        style={{
          borderColor: "#475569",
          backgroundColor: "transparent",
        }}
      >
        {!isCollapsed && (
          <div className="flex justify-center">
            <img
              src="/images/screenshot-202025-09-03-20at-207.png"
              alt="Stripe Value Selling"
              className="h-8 w-auto"
            />
          </div>
        )}
      </div>
    </div>
  )
}
