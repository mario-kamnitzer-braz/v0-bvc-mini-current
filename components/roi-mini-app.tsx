"use client"

import { useState, useMemo, useEffect } from "react"
import {
  Calculator,
  Target,
  BarChart3,
  Zap,
  CheckCircle,
  Shield,
  DollarSign,
  TrendingUp,
  Presentation,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Search,
  FileText,
  HelpCircle,
  Play,
  Share2,
} from "lucide-react"
import { WaterfallChart } from "@/components/waterfall-chart"
import { ConversionDistributionChart } from "@/components/conversion-distribution-chart"
import { CaseStudySearch } from "@/components/case-study-search"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardTitle,
  InputGroup,
  FormattedNumberInput,
  DropdownGroup,
  Gauge,
  ResultDisplay,
  Section,
  TabButton,
  CardHeader,
  CardContent,
} from "@/components/ui-components"
import { PercentageInput } from "@/components/ui/percentage-input"
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { useSearchParams } from "next/navigation"

// Import from modular utilities
import {
  DEFAULT_INPUTS,
  generateRandomProjectName,
  SUBSCRIPTION_OPTIONS,
  CURRENCY_OPTIONS,
  type ROIInputs,
} from "@/lib/roi-calculator/constants"
import {
  formatCurrency,
  formatCurrencyDisplay,
  getCurrencySymbol,
  formatPercentage,
  getCurrencyName,
} from "@/lib/roi-calculator/formatters"
import {
  encodeProjectToURL,
  loadProjectFromURL,
  copyProjectURL,
  type TabsEnabled,
} from "@/lib/roi-calculator/url-utils"
import {
  calculateROIResults,
  gaugeColorStops,
  fraudGaugeColorStops,
  billingGaugeColorStops,
  networkCostSavingsGaugeColorStops,
} from "@/lib/roi-calculator/calculations"
import { buildExportData, submitExportToZapier, showExportSuccessDialog } from "@/lib/roi-calculator/export-data"

declare global {
  interface Window {
    gtag?: (...args: any[]) => void
    plausible?: (event: string, options?: { props?: Record<string, any> }) => void
  }
}

// Helper Functions
// Format currency that should always show actuals (not millions) - for costs like Cost per Dispute, FTE cost, etc.
const formatCurrencyActuals = (value: number, inputs: any) => {
  if (isNaN(value) || value === null || value === undefined) return getCurrencySymbol(inputs?.currency || "USD") + "0"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: inputs?.currency || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// Standalone component for email capture + export
function HeaderWithActions({
  userEmail,
  setUserEmail,
  onExport,
  loading,
}: {
  userEmail: string
  setUserEmail: (v: string) => void
  onExport: () => void
  loading: boolean
}) {
  const isAllowed = !!userEmail && /@stripe\.com$/i.test(userEmail.trim())
  const showError = !!userEmail && !isAllowed

  return (
    <div className="flex justify-between items-start mb-6">
      <div className="flex items-start gap-3">
        <div className="flex flex-col">
          <label htmlFor="userEmail" className="text-sm font-medium text-gray-700 mb-1">
            Your Email Address
          </label>
          <input
            id="userEmail"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.currentTarget.value)}
            placeholder="you@stripe.com"
            aria-invalid={showError}
            className={`w-48 px-3 py-2 border rounded-lg bg-transparent focus:outline-none focus:ring-2 ${
              showError
                ? "border-red-400 focus:ring-red-400 focus:border-red-400"
                : "border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
            }`}
          />
          {showError && (
            <span className="mt-1 text-xs text-red-600" role="alert">
              E-mail address not allowed
            </span>
          )}
        </div>
        <Button
          onClick={onExport}
          disabled={loading || !isAllowed}
          className="bg-gray-700 hover:bg-gray-800 text-white font-semibold px-6 py-2 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-2 mt-6 w-48"
        >
          <Presentation size={18} />
          {loading ? "Exporting..." : "📊 Export to Google Slides"}
        </Button>
      </div>
    </div>
  )
}



export function ROIMiniApp({ initialSection = "roiMini" }: { initialSection?: string }) {
  const searchParams = useSearchParams()
  const [userEmail, setUserEmail] = useState("")
  const [activeSection, setActiveSection] = useState(initialSection)
  const [activeTab, setActiveTab] = useState("summary") // kept for ROI Mini internal tabs only
  const [showBillingCalculations, setShowBillingCalculations] = useState(false)
  const [chartMetric, setChartMetric] = useState("Gross Profit")
  const [zapierExportLoading, setZapierExportLoading] = useState(false)
  // const [userEmail, setUserEmail] = useState("") // Removed this line as it's now handled above
  const [caseStudyUserName, setCaseStudyUserName] = useState("")
  const [caseStudyMetric, setCaseStudyMetric] = useState("conversion")
  const [caseStudyGeography, setCaseStudyGeography] = useState("Global")
  const [caseStudyIndustry, setCaseStudyIndustry] = useState("")

  const [showManualRecoveryField, setShowManualRecoveryField] = useState(false)
  const [showAuthBreakdown, setShowAuthBreakdown] = useState(false)
  const [showCheckoutRevBreakdown, setShowCheckoutRevBreakdown] = useState(false)
  const [showCheckoutGPBreakdown, setShowCheckoutGPBreakdown] = useState(false)
  const [showRevBreakdown, setShowRevBreakdown] = useState(false)
  const [showNCSBreakdown, setShowNCSBreakdown] = useState(false)
  const [showGPBreakdown, setShowGPBreakdown] = useState(false)
  const [showFraudDCSBreakdown, setShowFraudDCSBreakdown] = useState(false)
  const [showFraudFLPBreakdown, setShowFraudFLPBreakdown] = useState(false)
  const [showFraudRRBreakdown, setShowFraudRRBreakdown] = useState(false)
  const [showFraudGPBreakdown, setShowFraudGPBreakdown] = useState(false)
  const [showBillingRevBreakdown, setShowBillingRevBreakdown] = useState(false)
  const [showBillingCSBreakdown, setShowBillingCSBreakdown] = useState(false)
  const [showBillingGPBreakdown, setShowBillingGPBreakdown] = useState(false)
  const [showSCAUpliftBreakdown, setShowSCAUpliftBreakdown] = useState(false)
  const [showSCARevBreakdown, setShowSCARevBreakdown] = useState(false)
  const [showSCAGPBreakdown, setShowSCAGPBreakdown] = useState(false)
  const [displayFormat, setDisplayFormat] = useState<"actuals" | "millions">("actuals")

  // Helper to format currency for UI display - respects the displayFormat toggle
  // Use this for all UI currency displays; use formatCurrency directly for exports
  const fc = (value: number, inputsObj: any) => formatCurrencyDisplay(value, inputsObj, displayFormat)

  // Tab Enable/Disable State with proper defaults
  const [tabsEnabled, setTabsEnabled] = useState(() => {
    const defaultTabs = {
      conversion: true,
      auth: true,
      fraud: true,
      billing: true,
      threeDS: true, // keep key for compatibility; UI will show SCA
    }

    if (typeof window !== "undefined") {
      const savedTabsEnabled = localStorage.getItem("stripe-calculator-tabs-enabled")
      if (savedTabsEnabled) {
        try {
          const parsed = JSON.parse(savedTabsEnabled)
          return { ...defaultTabs, ...parsed }
        } catch {
          // ignore
        }
      }
    }
    return defaultTabs
  })

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("stripe-calculator-tabs-enabled", JSON.stringify(tabsEnabled))
    }
  }, [tabsEnabled])

  const toggleTab = (tab: string) => {
    if (typeof window !== "undefined" && window.plausible) {
      const isCurrentlyEnabled = tabsEnabled[tab as keyof typeof tabsEnabled]
      if (isCurrentlyEnabled) {
        // Only track when disabling (going from enabled to disabled)
        const propMap: Record<string, string> = {
          conversion: "conversion_disable",
          auth: "auth_disable",
          billing: "billing_disable",
          fraud: "fraud_disable",
          threeDS: "sca_disable",
        }

        const propName = propMap[tab]
        if (propName) {
          window.plausible("Custom Event", { props: { [propName]: "clicked" } })
        }
      }
    }

    setTabsEnabled((prev) => ({
      ...prev,
      [tab]: !prev[tab as keyof typeof prev],
    }))
  }

  // All Inputs
  const [inputs, setInputs] = useState(() => {
    const initialInputs = { ...DEFAULT_INPUTS }
    if (typeof window !== "undefined") {
      const savedInputs = localStorage.getItem("stripe-calculator-inputs")
      if (savedInputs) {
        try {
          const parsed = JSON.parse(savedInputs) as any
          // Merge typed values
          Object.keys(DEFAULT_INPUTS).forEach((key) => {
            const savedValue = parsed[key]
            const defaultValue = (DEFAULT_INPUTS as any)[key]
            if (savedValue !== undefined && savedValue !== null) {
              if (typeof defaultValue === "string") {
                initialInputs[key] = typeof savedValue === "string" ? savedValue : defaultValue
              } else if (typeof defaultValue === "number") {
                const numValue = Number(savedValue)
                initialInputs[key] = !isNaN(numValue) ? numValue : defaultValue
              } else {
                initialInputs[key] = savedValue
              }
            }
          })
          // Backward-compatibility mapping from old threeDS keys to SCA keys
          if (
            parsed.threeDSPIVSubjectToSCA !== undefined &&
            initialInputs.SCAPIVSubjectToSCA === DEFAULT_INPUTS.SCAPIVSubjectToSCA
          ) {
            const v = Number(parsed.threeDSPIVSubjectToSCA)
            if (!isNaN(v)) initialInputs.SCAPIVSubjectToSCA = v
          }
          if (
            parsed.threeDSCurrentExemptRate !== undefined &&
            initialInputs.SCACurrentAuthentication === DEFAULT_INPUTS.SCACurrentAuthentication
          ) {
            const v = Number(parsed.threeDSCurrentExemptRate)
            if (!isNaN(v)) initialInputs.SCACurrentAuthentication = Math.max(0, Math.min(1, 1 - v))
          }
          if (
            parsed.threeDSStripeExemptRate !== undefined &&
            initialInputs.SCAStripeAuthentication === DEFAULT_INPUTS.SCAStripeAuthentication
          ) {
            const v = Number(parsed.threeDSStripeExemptRate)
            if (!isNaN(v)) initialInputs.SCAStripeAuthentication = Math.max(0, Math.min(1, 1 - v))
          }
          if (
            parsed.threeDSCurrentSuccessRate !== undefined &&
            initialInputs.SCACurrentSuccess === DEFAULT_INPUTS.SCACurrentSuccess
          ) {
            const v = Number(parsed.threeDSCurrentSuccessRate)
            if (!isNaN(v)) initialInputs.SCACurrentSuccess = v
          }
          if (
            parsed.threeDSStripeSuccessRate !== undefined &&
            initialInputs.SCAStripeSuccess === DEFAULT_INPUTS.SCAStripeSuccess
          ) {
            const v = Number(parsed.threeDSStripeSuccessRate)
            if (!isNaN(v)) initialInputs.SCAStripeSuccess = v
          }
          if (
            parsed.threeDSCurrentAuthRate !== undefined &&
            initialInputs.SCACurrentAuth === DEFAULT_INPUTS.SCACurrentAuth
          ) {
            const v = Number(parsed.threeDSCurrentAuthRate)
            if (!isNaN(v)) initialInputs.SCACurrentAuth = v
          }
          if (
            parsed.threeDSStripeAuthRate !== undefined &&
            initialInputs.SCAStripeAuth === DEFAULT_INPUTS.SCAStripeAuth
          ) {
            const v = Number(parsed.threeDSStripeAuthRate)
            if (!isNaN(v)) initialInputs.SCAStripeAuth = v
          }
        } catch {
          // ignore
        }
      }
    }
    return initialInputs
  })

  // Per-session Project Name: generate once per new browser session
  useEffect(() => {
    if (typeof window !== "undefined") {
      const key = "bvc-session-project-name"
      let sessionName = sessionStorage.getItem(key)
      if (!sessionName) {
        sessionName = generateRandomProjectName()
        sessionStorage.setItem(key, sessionName)
      }
      setInputs((prev: any) => ({ ...prev, userName: sessionName }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("stripe-calculator-inputs", JSON.stringify(inputs))
    }
  }, [inputs])

  // Load/save email locally
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedEmail = localStorage.getItem("stripe-calculator-user-email")
      if (savedEmail) setUserEmail(savedEmail)
    }
  }, [])
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("stripe-calculator-user-email", userEmail)
    }
  }, [userEmail])

  useEffect(() => {
    const loaded = loadProjectFromURL(setInputs, setTabsEnabled, setChartMetric, setActiveTab)
  }, [setInputs, setTabsEnabled, setChartMetric, setActiveTab])

  // Handlers
  const handleInputChange = (e: any, key: string, isPercentage = false) => {
    const { value, type } = e.target
    let numericValue
    if (type === "range" || isPercentage) {
      numericValue = Number.parseFloat(value || "0") / 100
    } else {
      numericValue = Number.parseFloat(value || "0")
    }
    setInputs((prev: any) => ({
      ...prev,
      [key]: isNaN(numericValue) ? 0 : numericValue,
    }))
  }
  const handlePercentageInputChange = (e: any, key: string) => {
    let value = e.target.value ?? "0"
    value = value.replace(/[^\d.]/g, "")
    let numericValue = Math.floor(Number.parseFloat(value) || 0)
    if (numericValue > 100) numericValue = 100
    if (numericValue < 0) numericValue = 0
    const decimalValue = numericValue / 100
    setInputs((prev: any) => ({ ...prev, [key]: decimalValue }))
  }
  const handleFraudPercentageInputChange = (e: any, key: string) => {
    let value = e.target.value ?? "0"
    value = value.replace(/[^\d.]/g, "")
    const parts = value.split(".")
    if (parts.length > 2) value = parts[0] + "." + parts[1]
    if (parts[1] && parts[1].length > 2) value = parts[0] + "." + parts[1].substring(0, 2)
    let numericValue = Number.parseFloat(value) || 0
    if (numericValue > 100) numericValue = 100
    if (numericValue < 0) numericValue = 0
    const decimalValue = numericValue / 100
    setInputs((prev: any) => ({ ...prev, [key]: decimalValue }))
  }
  const handleOneDecimalPercentageInputChange = (e: any, key: string) => {
    let value = e.target.value ?? "0"
    value = value.replace(/[^\d.]/g, "")
    const parts = value.split(".")
    if (parts.length > 2) value = parts[0] + "." + parts[1]
    if (parts[1] && parts[1].length > 1) value = parts[0] + "." + parts[1].substring(0, 1)
    let numericValue = Number.parseFloat(value) || 0
    if (numericValue > 100) numericValue = 100
    if (numericValue < 0) numericValue = 0
    const decimalValue = numericValue / 100
    setInputs((prev: any) => ({ ...prev, [key]: decimalValue }))
  }
  const handleTextInputChange = (e: any, key: string) => {
    const value = e.target.value
    setInputs((prev: any) => ({ ...prev, [key]: value ?? "" }))
  }
  const handleValueChange = (key: string, numericValue: number) => {
    setInputs((prev: any) => ({
      ...prev,
      [key]: isNaN(numericValue) || numericValue === null || numericValue === undefined ? 0 : numericValue,
    }))
  }
  const handleDropdownChange = (e: any, key: string) => {
    const value = e.target.value
    setInputs((prev: any) => ({ ...prev, [key]: value ?? "" }))
  }
  const getInputValue = (key: string, isPercentage = false, decimalPlaces = 0) => {
    const value = (inputs as any)[key]
    if (isPercentage) {
      const numValue = typeof value === "number" && !isNaN(value) ? value : 0
      const percentage = numValue * 100
      return decimalPlaces === 0 ? Math.floor(percentage).toString() : percentage.toFixed(decimalPlaces)
    }
    if (value === undefined || value === null) return "0"
    if (typeof value === "string") return value
    if (typeof value === "number" && !isNaN(value)) return value.toString()
    return "0"
  }

  // Calculations - use imported function
  const results = useMemo(() => calculateROIResults(inputs, tabsEnabled), [inputs, tabsEnabled])

  // Gauge color stops are now imported from calculations module
  const localGaugeColorStops = [
    { threshold: 56, trackColor: "#3b82f6" },
    { threshold: 65, trackColor: "#facc15" },
    { threshold: 80, trackColor: "#ef4444" },
  ]

  const subscriptionOptions = [
    { value: "Monthly", label: "Monthly" },
    { value: "Quarterly", label: "Quarterly" },
    { value: "Semi-Annual", label: "Semi-Annual" },
    { value: "Annual", label: "Annual" },
  ]
  const currencyOptions = [
    { value: "AUD", label: "AUD" },
    { value: "BRL", label: "BRL" },
    { value: "CAD", label: "CAD" },
    { value: "CHF", label: "CHF" },
    { value: "EUR", label: "€" },
    { value: "GBP", label: "£" },
    { value: "HKD", label: "HK$" },
    { value: "JPY", label: "¥" },
    { value: "MXN", label: "$" },
    { value: "NOK", label: "kr" },
    { value: "NZD", label: "NZ$" },
    { value: "SEK", label: "kr" },
    { value: "SGD", label: "S$" },
    { value: "USD", label: "$" },
  ]

  // Export with validation for @stripe.com email only
  const handleZapierExport = async () => {
    if (!userEmail.trim() || !/@stripe\.com$/i.test(userEmail.trim())) {
      alert("E-mail address not allowed")
      return
    }

    // Build export data using imported utility, passing chartMetric for dynamic summary fields
    const exportData = buildExportData(inputs, results, tabsEnabled, userEmail, chartMetric)

    setZapierExportLoading(true)
    try {
      const result = await submitExportToZapier(exportData)

      if (result.success) {
        window.plausible?.("Custom Event", { props: { slides_export: "clicked" } })
        showExportSuccessDialog()

        window.gtag?.("event", "export_to_google_slides", {
          method: "zapier",
          project_name: inputs.userName || "",
          currency: inputs.currency || "USD",
        })
      } else {
        throw new Error(result.error || "Export failed")
      }
    } catch (error) {
      console.error("Google Slides export failed:", error)
      alert("Export failed. Please try again.")
    } finally {
      setZapierExportLoading(false)
    }
  }

  const handleProvideFeedback = () => {
    window.open(
      "https://docs.google.com/forms/d/e/1FAIpQLSeYbXYAZr8lev-HlddjzID2oCYB7hO_yvqWo2430r9tZ7cnGA/viewform?usp=header",
      "_blank",
    )
  }

  const ProvideFeedbackButton = () => (
    <div className="flex justify-end mt-8">
      <Button
        onClick={handleProvideFeedback}
        variant="outline"
        className="bg-white hover:bg-gray-50 text-gray-700 border-gray-300 hover:border-gray-400 font-medium px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 flex items-center gap-2"
      >
        <MessageCircle size={16} />
        Provide Feedback
      </Button>
    </div>
  )

  const CardTitleWithToggle = ({
    icon: Icon,
    children,
    tabKey,
    enabled,
    onToggle,
  }: {
    icon: any
    children: any
    tabKey: string
    enabled: boolean
    onToggle: (tab: string) => void
  }) => (
    <div className="flex justify-between items-center mb-6">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mr-3">
          <Icon size={20} className="text-white" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900">{children}</h3>
      </div>
    </div>
  )

  const renderContent = () => {
    switch (activeTab) {
      case "caseStudy":
        return (
          <Section>
            <Card>
              <CardTitle icon={Search}>Case Study Search</CardTitle>
              <div className="space-y-6">
                <InputGroup
                  label="User Name"
                  value={caseStudyUserName}
                  onChange={(e) => setCaseStudyUserName(e.target.value)}
                  tooltip="Enter your name for the case study search."
                />

                <div className="flex flex-col">
                  <label className="text-sm font-medium text-gray-700 mb-2">
                    Relevant Value Driver for Case Study Search
                  </label>
                  <select
                    value={caseStudyMetric}
                    onChange={(e) => setCaseStudyMetric(e.target.value)}
                    className="px-4 py-2 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium"
                  >
                    <option value="conversion">Checkout Conversion</option>
                    <option value="auth">Auth Uplift</option>
                    <option value="fraud">Fraud & Disputes</option>
                    <option value="billing">Billing</option>
                    <option value="threeDS">SCA/3DS Conversion</option>
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="text-sm font-medium text-gray-700 mb-2">Relevant Country/Region</label>
                  <select
                    value={caseStudyGeography}
                    onChange={(e) => setCaseStudyGeography(e.target.value)}
                    className="px-4 py-2 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium"
                  >
                    <option value="Global">Global</option>
                    <option value="US/Canada">US/Canada</option>
                    <option value="LATAM">LATAM</option>
                    <option value="UK/Ireland">UK/Ireland</option>
                    <option value="EU">EU</option>
                    <option value="EMEA">EMEA</option>
                    <option value="APAC">APAC</option>
                    <option value="Australia/New Zealand">Australia/New Zealand</option>
                    <option value="Japan">Japan</option>
                  </select>
                </div>

                <InputGroup
                  label="Industry Description"
                  value={caseStudyIndustry}
                  onChange={(e) => setCaseStudyIndustry(e.target.value)}
                  type="text"
                  tooltip="Describe the industry or vertical for more relevant case study results."
                  placeholder="e.g., SaaS, E-commerce, Fintech, Healthcare"
                />

                <CaseStudySearch
                  userName={caseStudyUserName}
                  metric={caseStudyMetric}
                  geography={caseStudyGeography}
                  industry={caseStudyIndustry}
                />
              </div>
            </Card>
          </Section>
        )

      case "summary":
        return (
          <>
            <Card>
              <div className="flex justify-between items-center mb-6">
                <CardTitle icon={BarChart3}>Benefit Summary</CardTitle>
                <div className="flex items-center gap-4">
                  <div className="flex items-center">
                    <span className="text-sm font-semibold text-gray-700 mr-3">Chart Metric:</span>
                    <select
                      value={chartMetric}
                      onChange={(e) => setChartMetric(e.target.value || "Gross Profit")}
                      className="px-4 py-2 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium"
                    >
                      <option value="Gross Profit">Gross Profit</option>
                      <option value="Revenue">Revenue</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-center">
                <div className="space-y-2">
                  <ResultDisplay
                    label="Total Annual Revenue Uplift"
                    value={fc(results.total.revenue, inputs)}
                    tooltip="The total estimated increase in top-line revenue from all enabled value drivers."
                    currency={inputs.currency}
                  />
                  <ResultDisplay
                    label="Total Cost Savings"
                    value={fc(
                      results.billing.costSavings +
                        (tabsEnabled.fraud ? results.fraud.disputeCostSavings : 0) +
                        (tabsEnabled.fraud ? results.fraud.fraudLossPrevented : 0) +
                        (tabsEnabled.auth ? results.auth.networkCostSavings : 0),
                      inputs,
                    )}
                    tooltip="Total cost savings from reduced manual recovery attempts, dispute cost savings, fraud loss prevention, and network cost savings from Auth Boost."
                    currency={inputs.currency}
                  />
                  <ResultDisplay
                    label="Total Annual Gross Profit Impact"
                    value={fc(results.total.profit, inputs)}
                    tooltip="The total estimated increase in gross profit from all enabled value drivers."
                    currency={inputs.currency}
                  />
                  <div className="mt-8 p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100">
                    <h3 className="font-bold text-xl text-indigo-900 mb-4 flex items-center">
                      <Target className="mr-2" size={20} />
                      Financial impact ({chartMetric === "Gross Profit" ? "Gross Profit + Cost Savings" : "Revenue + Cost Savings"}):
                    </h3>
                    <ul className="space-y-3 text-sm">
                      <li
                        className={`flex justify-between items-center p-2 rounded-lg ${
                          !tabsEnabled.conversion ? "opacity-50 line-through bg-red-50" : "bg-white"
                        }`}
                      >
                        <span className={`font-medium ${!tabsEnabled.conversion ? "text-red-600" : "text-gray-900"}`}>
                          Conversion:
                        </span>
                        <span suppressHydrationWarning className="font-bold text-indigo-600">
                          {fc(
                            chartMetric === "Gross Profit" ? results.checkout.profit : results.checkout.revenue,
                            inputs,
                          )}
                        </span>
                        {!tabsEnabled.conversion && <span className="text-red-500 ml-2 text-xs">(Disabled)</span>}
                      </li>
                      <li
                        className={`flex justify-between items-center p-2 rounded-lg ${
                          !tabsEnabled.threeDS ? "opacity-50 line-through bg-red-50" : "bg-white"
                        }`}
                      >
                        <span className={`font-medium ${!tabsEnabled.threeDS ? "text-red-600" : "text-gray-900"}`}>
                          SCA Conversion:
                        </span>
                        <span suppressHydrationWarning className="font-bold text-indigo-600">
                          {fc(
                            chartMetric === "Gross Profit" ? results.threeDS.profit : results.threeDS.revenue,
                            inputs,
                          )}
                        </span>
                        {!tabsEnabled.threeDS && <span className="text-red-500 ml-2 text-xs">(Disabled)</span>}
                      </li>
                      <li
                        className={`${
                          !tabsEnabled.auth && !tabsEnabled.billing ? "opacity-50 line-through bg-red-50" : "bg-white"
                        }`}
                      >
                        <div className="p-2 rounded-lg">
                          <div
                            className="flex justify-between items-center cursor-pointer"
                            onClick={() => setShowAuthBreakdown(!showAuthBreakdown)}
                          >
                            <span
                              className={`font-medium flex items-center ${!tabsEnabled.auth && !tabsEnabled.billing ? "text-red-600" : "text-gray-900"}`}
                            >
                              Authorization Uplift:
                              <ChevronDown
                                size={16}
                                className={`ml-1 text-gray-400 transition-transform ${showAuthBreakdown ? "rotate-180" : ""}`}
                              />
                            </span>
                            <span suppressHydrationWarning className="font-bold text-indigo-600">
                              {fc(
                                (tabsEnabled.auth
                                  ? chartMetric === "Gross Profit"
                                    ? results.auth.profit
                                    : results.auth.revenue + results.auth.networkCostSavings
                                  : 0) +
                                  (tabsEnabled.billing
                                    ? results.billing.authAttribution *
                                      (chartMetric === "Gross Profit" ? inputs.grossMargin || 0 : 1)
                                    : 0),
                                inputs,
                              )}
                            </span>
                            {!tabsEnabled.auth && !tabsEnabled.billing && (
                              <span className="text-red-500 ml-2 text-xs">(Disabled)</span>
                            )}
                          </div>
                          {showAuthBreakdown && (
                            <div className="mt-2 ml-4 space-y-1 text-xs text-gray-600">
                              <div className="flex justify-between">
                                <span>• Non-Recurring {chartMetric === "Gross Profit" ? "Profit" : "Revenue"}:</span>
                                <span className="font-medium">
                                  {fc(
                                    tabsEnabled.auth
                                      ? chartMetric === "Gross Profit"
                                        ? results.auth.profit - results.auth.networkCostSavings
                                        : results.auth.revenue
                                      : 0,
                                    inputs,
                                  )}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>• Recurring {chartMetric === "Gross Profit" ? "Profit" : "Revenue"}:</span>
                                <span className="font-medium">
                                  {fc(
                                    tabsEnabled.billing
                                      ? results.billing.authAttribution *
                                          (chartMetric === "Gross Profit" ? inputs.grossMargin || 0 : 1)
                                      : 0,
                                    inputs,
                                  )}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>• Network Cost Savings:</span>
                                <span className="font-medium">
                                  {fc(tabsEnabled.auth ? results.auth.networkCostSavings : 0, inputs)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </li>
                      <li
                        className={`flex justify-between items-center p-2 rounded-lg ${
                          !tabsEnabled.fraud ? "opacity-50 line-through bg-red-50" : "bg-white"
                        }`}
                      >
                        <span className={`font-medium ${!tabsEnabled.fraud ? "text-red-600" : "text-gray-900"}`}>
                          Fraud & Disputes:
                        </span>
                        <span suppressHydrationWarning className="font-bold text-indigo-600">
                          {fc(
                            chartMetric === "Gross Profit" ? results.fraud.profit : results.fraud.revenue,
                            inputs,
                          )}
                        </span>
                        {!tabsEnabled.fraud && <span className="text-red-500 ml-2 text-xs">(Disabled)</span>}
                      </li>
                      <li
                        className={`flex justify-between items-center p-2 rounded-lg ${
                          !tabsEnabled.billing ? "opacity-50 line-through bg-red-50" : "bg-white"
                        }`}
                      >
                        <span className={`font-medium ${!tabsEnabled.billing ? "text-red-600" : "text-gray-900"}`}>
                          Billing Recovery:
                        </span>
                        <span suppressHydrationWarning className="font-bold text-indigo-600">
                          {fc(
                            tabsEnabled.billing
                              ? chartMetric === "Gross Profit"
                                ? results.billing.recoveryAttribution * (inputs.grossMargin || 0) +
                                  results.billing.costSavings
                                : results.billing.recoveryAttribution
                              : 0,
                            inputs,
                          )}
                        </span>
                        {!tabsEnabled.billing && <span className="text-red-500 ml-2 text-xs">(Disabled)</span>}
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="w-full">
                  <WaterfallChart
                    results={results}
                    tabsEnabled={tabsEnabled}
                    grossMargin={inputs.grossMargin || 0}
                    currency={inputs.currency || "USD"}
                    chartMetric={chartMetric}
                  />
                </div>
              </div>
            </Card>

            <ProvideFeedbackButton />
          </>
        )

      case "conversion":
        return (
          <>
            <Section>
              <Card>
                <CardTitleWithToggle
                  icon={Zap}
                  tabKey="conversion"
                  enabled={tabsEnabled.conversion}
                  onToggle={toggleTab}
                >
                  1. Checkout Conversion
                </CardTitleWithToggle>
                <Gauge
                  label="Conversion Uplift"
                  value={inputs.checkoutConversionUplift || 0}
                  onChange={(e) => handleInputChange(e, "checkoutConversionUplift", true)}
                  tooltip="Select the estimated conversion uplift. Blue is conservative, Yellow is moderate, and Red is aggressive."
                  colorStops={gaugeColorStops}
                  max={10}
                />
                <ConversionDistributionChart />
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                      <Target size={14} className="text-white" />
                    </div>
                    Key Assumption
                  </h4>
                  <InputGroup
                    label="% of Payment Volume is On Session"
                    value={getInputValue("checkoutSessionVolume", true)}
                    onChange={(e) => handlePercentageInputChange(e, "checkoutSessionVolume")}
                    isPercentage={true}
                    tooltip="The percentage of total payment volume which is processed in a hosted checkout session (i.e., excludes recurring payment volume)."
                  />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle icon={DollarSign}>Results</CardTitle>
                  <button
                    onClick={() => toggleTab("conversion")}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      tabsEnabled.conversion
                        ? "bg-green-100 text-green-800 hover:bg-green-200"
                        : "bg-red-100 text-red-800 hover:bg-red-200"
                    }`}
                  >
                    {tabsEnabled.conversion ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="space-y-2">

                  {/* Incremental Revenue */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Incremental Revenue</span>
                        {tabsEnabled.conversion && (
                          <button
                            type="button"
                            onClick={() => setShowCheckoutRevBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showCheckoutRevBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.conversion ? fc(results.checkout.revenue, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showCheckoutRevBreakdown && tabsEnabled.conversion && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Total Pay-in Volume (PIV)</span><span className="font-medium text-gray-800">{fc(inputs.annualRevenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Checkout Session Volume (%)</span><span className="font-medium text-gray-800">{((inputs.checkoutSessionVolume || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Checkout Session Volume ($)</span>
                            <span className="font-bold text-gray-800">{fc((inputs.annualRevenue || 0) * (inputs.checkoutSessionVolume || 0), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">x Checkout Conversion Uplift</span><span className="font-medium text-gray-800">{((inputs.checkoutConversionUplift || 0) * 100).toFixed(2)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Incremental Revenue</span>
                            <span className="font-bold text-indigo-600">{fc(results.checkout.revenue, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Gross Profit Impact */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Gross Profit Impact</span>
                        {tabsEnabled.conversion && (
                          <button
                            type="button"
                            onClick={() => setShowCheckoutGPBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showCheckoutGPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.conversion ? fc(results.checkout.profit, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showCheckoutGPBreakdown && tabsEnabled.conversion && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.checkout.revenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Gross Margin</span><span className="font-medium text-gray-800">{((inputs.grossMargin || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Gross Profit Impact</span>
                            <span className="font-bold text-indigo-600">{fc(results.checkout.profit, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
                {/* removed CaseStudySearch component from conversion tab */}
              </Card>
            </Section>

            <div className="mt-8">
              <Card>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp size={14} className="text-white" />
                  </div>
                  Value Driver
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  Boost sales by surfacing preferred payment methods globally, presenting preferred payment currency,
                  and offering a fast checkout experience.
                </p>
                <h4 className="text-lg font-semibold text-gray-800 mt-6 mb-3 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                    <Calculator size={14} className="text-white" />
                  </div>
                  Related Capabilities
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Optimized checkout, Link-like accounts, BNPLs, Wallets, Local Payment Methods, Adaptive pricing.
                </p>
              </Card>
            </div>

            <ProvideFeedbackButton />
          </>
        )

      case "auth":
        return (
          <>
            <Section>
              <Card>
                <CardTitleWithToggle icon={CheckCircle} tabKey="auth" enabled={tabsEnabled.auth} onToggle={toggleTab}>
                  2. Auth Uplift
                </CardTitleWithToggle>
                <InputGroup
                  label="Current Authorization Rate"
                  value={getInputValue("currentAuthRate", true, 1)}
                  onChange={(e) => handleOneDecimalPercentageInputChange(e, "currentAuthRate")}
                  isPercentage={true}
                  tooltip="Your current percentage of transactions that are successfully authorized by issuing banks."
                />
                <Gauge
                  label="Authorization Rate Uplift"
                  value={inputs.authRateUplift || 0}
                  onChange={(e) => handleInputChange(e, "authRateUplift", true)}
                  tooltip="Select the estimated authorization uplift. Blue is conservative, Yellow is moderate, and Red is aggressive."
                  colorStops={gaugeColorStops}
                  max={6}
                />
                <Gauge
                  label="Network Cost Savings (from Auth Boost)"
                  value={inputs.networkCostSavingsRate || 0}
                  onChange={(e) => handleInputChange(e, "networkCostSavingsRate", true)}
                  tooltip="Expected network cost savings from Auth Boost. 0-0.02% is conservative (blue), 0.02-0.05% moderate (yellow), 0.05-0.07% aggressive (red)."
                  colorStops={networkCostSavingsGaugeColorStops}
                  max={0.07}
                  step={0.01}
                />
                <a
                  href="https://admin.corp.stripe.com/auth-boost/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-3 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <span className="inline-flex items-center justify-center w-5 h-5 bg-gradient-to-br from-green-400 to-emerald-500 rounded text-white text-xs font-bold">
                    New
                  </span>
                  <Zap size={14} />
                  <span>Obtain uplift metrics from Auth Boost ROI Tool</span>
                </a>
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                      <Target size={14} className="text-white" />
                    </div>
                    Key Assumptions
                  </h4>
                  <InputGroup
                    label="% Customers Not Retrying Purchase (Cart Abandonment)"
                    value={getInputValue("cartAbandonmentRatio", true)}
                    onChange={(e) => handlePercentageInputChange(e, "cartAbandonmentRatio")}
                    isPercentage={true}
                    tooltip="The percentage of customers who abandon their purchase after a payment is declined (average 30%)."
                  />
                  <InputGroup
                    label="% of Payment Volume is Non-Recurring"
                    value={getInputValue("nonRecurringPaymentVolume", true)}
                    onChange={(e) => handlePercentageInputChange(e, "nonRecurringPaymentVolume")}
                    isPercentage={true}
                    tooltip="The percentage of your payment volume that is non-recurring (one-time purchases). This prevents double-counting with the Billing tab for recurring payments."
                  />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle icon={DollarSign}>Results</CardTitle>
                  <button
                    onClick={() => toggleTab("auth")}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      tabsEnabled.auth
                        ? "bg-green-100 text-green-800 hover:bg-green-200"
                        : "bg-red-100 text-red-800 hover:bg-red-200"
                    }`}
                  >
                    {tabsEnabled.auth ? "Enabled" : "Disabled"}
                  </button>
                </div>
                {(() => {
                  const nonRecCardIntents =
                    ((inputs.annualRevenue || 0) * (inputs.pivCardsPercentage || 0) * (inputs.nonRecurringPaymentVolume || 0)) /
                    (inputs.currentAuthRate || 1)
                  const cardVolume = (inputs.annualRevenue || 0) * (inputs.pivCardsPercentage || 0)
                  const totalApplicableVolume = cardVolume + results.auth.revenue + (results.billing?.revenue || 0)
                  return (
                    <div className="space-y-2">
                      {/* Incremental Revenue */}
                      <div className="py-4 border-b border-gray-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Incremental Revenue</span>
                            {tabsEnabled.auth && (
                              <button
                                type="button"
                                onClick={() => setShowRevBreakdown((v) => !v)}
                                className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showRevBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                              >
                                ?
                              </button>
                            )}
                          </div>
                          <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                            {tabsEnabled.auth ? fc(results.auth.revenue, inputs) : "$0 (Disabled)"}
                          </p>
                        </div>
                        {showRevBreakdown && tabsEnabled.auth && (
                          <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-gray-600">Total Pay-in Volume (PIV)</span><span className="font-medium text-gray-800">{fc(inputs.annualRevenue, inputs)}</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">x % PIV is Non-Recurring</span><span className="font-medium text-gray-800">{((inputs.nonRecurringPaymentVolume || 0) * 100).toFixed(0)}%</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">/ Current Auth Rate</span><span className="font-medium text-gray-800">{((inputs.currentAuthRate || 0) * 100).toFixed(1)}%</span></div>
                              <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                                <span className="font-semibold text-gray-800">= Non-Recurring Card Payment Intents</span>
                                <span className="font-bold text-gray-800">{fc(nonRecCardIntents, inputs)}</span>
                              </div>
                              <div className="flex justify-between"><span className="text-gray-600">x Auth Rate Uplift</span><span className="font-medium text-gray-800">{((inputs.authRateUplift || 0) * 100).toFixed(2)}%</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">x Cart Abandonment %</span><span className="font-medium text-gray-800">{((inputs.cartAbandonmentRatio || 0) * 100).toFixed(0)}%</span></div>
                              <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                                <span className="font-semibold text-indigo-800">= Incremental Revenue</span>
                                <span className="font-bold text-indigo-600">{fc(results.auth.revenue, inputs)}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Network Cost Savings */}
                      <div className="py-4 border-b border-gray-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Network Cost Savings</span>
                            {tabsEnabled.auth && (
                              <button
                                type="button"
                                onClick={() => setShowNCSBreakdown((v) => !v)}
                                className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showNCSBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                              >
                                ?
                              </button>
                            )}
                          </div>
                          <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                            {tabsEnabled.auth ? fc(results.auth.networkCostSavings, inputs) : "$0 (Disabled)"}
                          </p>
                        </div>
                        {showNCSBreakdown && tabsEnabled.auth && (
                          <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-gray-600">Total Pay-in Volume (PIV)</span><span className="font-medium text-gray-800">{fc(inputs.annualRevenue, inputs)}</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                              <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                                <span className="font-semibold text-gray-800">= Card Payment Volume</span>
                                <span className="font-bold text-gray-800">{fc(cardVolume, inputs)}</span>
                              </div>
                              <div className="flex justify-between"><span className="text-gray-600">+ Auth Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.auth.revenue, inputs)}</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">+ Billing Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.billing?.revenue || 0, inputs)}</span></div>
                              <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                                <span className="font-semibold text-gray-800">= Total Applicable Volume</span>
                                <span className="font-bold text-gray-800">{fc(totalApplicableVolume, inputs)}</span>
                              </div>
                              <div className="flex justify-between"><span className="text-gray-600">x Network Cost Savings Rate</span><span className="font-medium text-gray-800">{((inputs.networkCostSavingsRate || 0) * 100).toFixed(2)}%</span></div>
                              <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                                <span className="font-semibold text-indigo-800">= Network Cost Savings</span>
                                <span className="font-bold text-indigo-600">{fc(results.auth.networkCostSavings, inputs)}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Gross Profit + Cost Savings Impact */}
                      <div className="py-4 border-b border-gray-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Gross Profit + Cost Savings Impact</span>
                            {tabsEnabled.auth && (
                              <button
                                type="button"
                                onClick={() => setShowGPBreakdown((v) => !v)}
                                className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showGPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                              >
                                ?
                              </button>
                            )}
                          </div>
                          <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                            {tabsEnabled.auth ? fc(results.auth.profit, inputs) : "$0 (Disabled)"}
                          </p>
                        </div>
                        {showGPBreakdown && tabsEnabled.auth && (
                          <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-gray-600">Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.auth.revenue, inputs)}</span></div>
                              <div className="flex justify-between"><span className="text-gray-600">x Gross Margin</span><span className="font-medium text-gray-800">{((inputs.grossMargin || 0) * 100).toFixed(0)}%</span></div>
                              <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                                <span className="font-semibold text-gray-800">= Gross Profit from Auth Uplift</span>
                                <span className="font-bold text-gray-800">{fc(results.auth.revenue * (inputs.grossMargin || 0), inputs)}</span>
                              </div>
                              <div className="flex justify-between"><span className="text-gray-600">+ Network Cost Savings</span><span className="font-medium text-gray-800">{fc(results.auth.networkCostSavings, inputs)}</span></div>
                              <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                                <span className="font-semibold text-indigo-800">= Gross Profit + Cost Savings</span>
                                <span className="font-bold text-indigo-600">{fc(results.auth.profit, inputs)}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })()}
                {/* removed CaseStudySearch component from auth tab */}
              </Card>
            </Section>

            <div className="mt-8">
              <Card>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp size={14} className="text-white" />
                  </div>
                  Value Driver
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  Drive higher revenue by accepting more legitimate transactions using issuer optimizations and a suite
                  of authorization techniques informed by large-scale data signals. This calculation focuses on
                  non-recurring payments to avoid double-counting benefits already captured in the Billing tab.
                </p>
                <h4 className="text-lg font-semibold text-gray-800 mt-6 mb-3 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                    <Calculator size={14} className="text-white" />
                  </div>
                  Related Capabilities
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Direct network integrations, adaptive acceptance, network tokens, account updater.
                </p>
              </Card>
            </div>

            <ProvideFeedbackButton />
          </>
        )

      case "fraud":
        return (
          <>
            <Section>
              <Card>
                <CardTitleWithToggle icon={Shield} tabKey="fraud" enabled={tabsEnabled.fraud} onToggle={toggleTab}>
                  3. Fraud & Disputes
                </CardTitleWithToggle>
                <FormattedNumberInput
                  label={`Average Order Value (AOV - ${inputs.currency || "USD"})`}
                  value={inputs.aov || 0}
                  onChange={(val: number) => handleValueChange("aov", val)}
                  tooltip="The average amount spent per order. Used for dispute calculations."
                  currency={inputs.currency || "USD"}
                />
                <InputGroup
                  label="Current Dispute Rate"
                  value={getInputValue("currentDisputeRate", true, 2)}
                  onChange={(e) => handleFraudPercentageInputChange(e, "currentDisputeRate")}
                  isPercentage={true}
                  tooltip="The percentage of your transactions that result in a dispute."
                />
                <Gauge
                  label="Dispute Rate Reduction"
                  value={inputs.disputeRateReduction || 0}
                  onChange={(e) => handleInputChange(e, "disputeRateReduction", true)}
                  tooltip="Select the estimated reduction in disputes. Blue is conservative, Red is aggressive."
                  colorStops={fraudGaugeColorStops}
                  max={40}
                />

                <InputGroup
                  label="Current Fraud Rate"
                  value={getInputValue("currentFraudRate", true, 2)}
                  onChange={(e) => handleFraudPercentageInputChange(e, "currentFraudRate")}
                  isPercentage={true}
                  tooltip="The percentage of your transaction volume lost to successful fraud."
                />
                <Gauge
                  label="Fraud Rate Reduction"
                  value={inputs.fraudRateReduction || 0}
                  onChange={(e) => handleInputChange(e, "fraudRateReduction", true)}
                  tooltip="Select the estimated reduction in successful fraud. Blue is conservative, Red is aggressive."
                  colorStops={fraudGaugeColorStops}
                  max={40}
                />

                <InputGroup
                  label="Current Fraud Block Rate"
                  value={getInputValue("fraudBlockRate", true, 2)}
                  onChange={(e) => handleFraudPercentageInputChange(e, "fraudBlockRate")}
                  isPercentage={true}
                  tooltip="The percentage of legitimate transactions incorrectly blocked by your current fraud system."
                />
                <Gauge
                  label="Fraud Block Rate Reduction"
                  value={inputs.fraudBlockReduction || 0}
                  onChange={(e) => handleInputChange(e, "fraudBlockReduction", true)}
                  tooltip="Select the estimated reduction in false positives (legitimate transactions blocked)."
                  colorStops={fraudGaugeColorStops}
                  max={40}
                />

                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                      <Target size={14} className="text-white" />
                    </div>
                    Key Assumption
                  </h4>
                  <InputGroup
                    label="Cost per Dispute"
                    value={getInputValue("costPerDispute")}
                    onChange={(e) => handleInputChange(e, "costPerDispute")}
                    tooltip="The average cost incurred per dispute."
                  />
                  <InputGroup
                    label="Employee hours spent per dispute"
                    value={getInputValue("hoursPerDispute")}
                    onChange={(e) => handleInputChange(e, "hoursPerDispute")}
                    tooltip="Average employee time needed to resolve a dispute (in hours)."
                  />
                  <InputGroup
                    label="Avg. FTE Cost per hour"
                    value={getInputValue("fteCostPerHour")}
                    onChange={(e) => handleInputChange(e, "fteCostPerHour")}
                    tooltip="Average fully-loaded hourly cost for an employee handling disputes."
                  />
                </div>
              </Card>
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle icon={DollarSign}>Results</CardTitle>
                  <button
                    onClick={() => toggleTab("fraud")}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      tabsEnabled.fraud
                        ? "bg-green-100 text-green-800 hover:bg-green-200"
                        : "bg-red-100 text-red-800 hover:bg-red-200"
                    }`}
                  >
                    {tabsEnabled.fraud ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="space-y-2">

                  {/* Dispute Cost Savings */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Dispute Cost Savings</span>
                        {tabsEnabled.fraud && (
                          <button
                            type="button"
                            onClick={() => setShowFraudDCSBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showFraudDCSBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.fraud ? fc(results.fraud.disputeCostSavings, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showFraudDCSBreakdown && tabsEnabled.fraud && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">PIV / AOV = Transactions</span><span className="font-medium text-gray-800">{((inputs.annualRevenue || 0) / (inputs.aov || 1)).toLocaleString("en-US", { maximumFractionDigits: 0 })}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Current Dispute Rate</span><span className="font-medium text-gray-800">{((inputs.currentDisputeRate || 0) * 100).toFixed(2)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Current Disputes</span>
                            <span className="font-bold text-gray-800">{(((inputs.annualRevenue || 0) / (inputs.aov || 1)) * (inputs.currentDisputeRate || 0)).toLocaleString("en-US", { maximumFractionDigits: 0 })}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">x Dispute Rate Reduction</span><span className="font-medium text-gray-800">{((inputs.disputeRateReduction || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Disputes Reduced</span>
                            <span className="font-bold text-gray-800">{results.fraud.disputeCostSavingsCore > 0 ? ((inputs.annualRevenue || 0) / (inputs.aov || 1) * (inputs.currentDisputeRate || 0) * (inputs.disputeRateReduction || 0)).toLocaleString("en-US", { maximumFractionDigits: 0 }) : "0"}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">x Cost per Dispute</span><span className="font-medium text-gray-800">{fc(inputs.costPerDispute || 0, inputs)}</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Dispute Cost Savings (Core)</span>
                            <span className="font-bold text-gray-800">{fc(results.fraud.disputeCostSavingsCore, inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">+ Labor Cost Savings</span><span className="font-medium text-gray-800">{fc(results.fraud.laborCostSavings, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Dispute Cost Savings</span>
                            <span className="font-bold text-indigo-600">{fc(results.fraud.disputeCostSavings, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fraud Loss Prevented */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Fraud Loss Prevented</span>
                        {tabsEnabled.fraud && (
                          <button
                            type="button"
                            onClick={() => setShowFraudFLPBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showFraudFLPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.fraud ? fc(results.fraud.fraudLossPrevented, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showFraudFLPBreakdown && tabsEnabled.fraud && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Total Pay-in Volume (PIV)</span><span className="font-medium text-gray-800">{fc(inputs.annualRevenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Current Fraud Rate</span><span className="font-medium text-gray-800">{((inputs.currentFraudRate || 0) * 100).toFixed(2)}%</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Fraud Rate Reduction</span><span className="font-medium text-gray-800">{((inputs.fraudRateReduction || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Fraud Loss Prevented</span>
                            <span className="font-bold text-indigo-600">{fc(results.fraud.fraudLossPrevented, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Revenue Recovered (Fewer Blocks) */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Revenue Recovered (Fewer Blocks)</span>
                        {tabsEnabled.fraud && (
                          <button
                            type="button"
                            onClick={() => setShowFraudRRBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showFraudRRBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.fraud ? fc(results.fraud.fraudBlockRevenueRecovered, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showFraudRRBreakdown && tabsEnabled.fraud && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Total Pay-in Volume (PIV)</span><span className="font-medium text-gray-800">{fc(inputs.annualRevenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Fraud Block Rate</span><span className="font-medium text-gray-800">{((inputs.fraudBlockRate || 0) * 100).toFixed(2)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Revenue Blocked (False Positives)</span>
                            <span className="font-bold text-gray-800">{fc((inputs.annualRevenue || 0) * (inputs.fraudBlockRate || 0), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">x Fraud Block Reduction</span><span className="font-medium text-gray-800">{((inputs.fraudBlockReduction || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Revenue Recovered</span>
                            <span className="font-bold text-indigo-600">{fc(results.fraud.fraudBlockRevenueRecovered, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Total Gross Profit + Cost Savings Impact */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Total Gross Profit + Cost Savings Impact</span>
                        {tabsEnabled.fraud && (
                          <button
                            type="button"
                            onClick={() => setShowFraudGPBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showFraudGPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.fraud ? fc(results.fraud.profit, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showFraudGPBreakdown && tabsEnabled.fraud && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Revenue Recovered (Fewer Blocks)</span><span className="font-medium text-gray-800">{fc(results.fraud.fraudBlockRevenueRecovered, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Gross Margin</span><span className="font-medium text-gray-800">{((inputs.grossMargin || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Gross Profit from Recovered Revenue</span>
                            <span className="font-bold text-gray-800">{fc(results.fraud.fraudBlockRevenueRecovered * (inputs.grossMargin || 0), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">+ Dispute Cost Savings</span><span className="font-medium text-gray-800">{fc(results.fraud.disputeCostSavings, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">+ Fraud Loss Prevented</span><span className="font-medium text-gray-800">{fc(results.fraud.fraudLossPrevented, inputs)}</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Total Gross Profit + Cost Savings</span>
                            <span className="font-bold text-indigo-600">{fc(results.fraud.profit, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
                {/* removed CaseStudySearch component from fraud tab */}
              </Card>
            </Section>

            <div className="mt-8">
              <Card>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp size={14} className="text-white" />
                  </div>
                  Value Driver
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  Use risk models trained on large-scale data to accurately identify fraudulent transactions while
                  minimizing false positives. By reducing both fraud losses and the operational burden of manual review,
                  you can focus on growth while maintaining customer trust.
                </p>
              </Card>
            </div>

            <ProvideFeedbackButton />
          </>
        )

      case "billing":
        return (
          <>
            <Section>
              <Card>
                <CardTitleWithToggle
                  icon={TrendingUp}
                  tabKey="billing"
                  enabled={tabsEnabled.billing}
                  onToggle={toggleTab}
                >
                  4. Billing Revenue Recovery
                </CardTitleWithToggle>
                <InputGroup
                  label="Fraction of Revenue from Recurring Billing"
                  value={getInputValue("recurringRevenueFraction", true)}
                  onChange={(e) => handlePercentageInputChange(e, "recurringRevenueFraction")}
                  isPercentage={true}
                  tooltip="The portion of your total revenue that comes from subscriptions or recurring payments."
                />
                <DropdownGroup
                  label="Subscription Frequency"
                  value={inputs.subscriptionFrequency || "Monthly"}
                  onChange={(e) => handleDropdownChange(e, "subscriptionFrequency")}
                  options={subscriptionOptions}
                  tooltip="How often are subscriptions billed?"
                />
                <InputGroup
                  label="Current Scheduled Retries Recovery Rate"
                  value={getInputValue("currentFailedPaymentRecoveryRate", true)}
                  onChange={(e) => handlePercentageInputChange(e, "currentFailedPaymentRecoveryRate")}
                  isPercentage={true}
                  tooltip="% of failed payment volume recovered through scheduled retries."
                />

                <div className="flex items-center gap-2 mt-4">
                  <button
                    onClick={() => setShowManualRecoveryField(!showManualRecoveryField)}
                    className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold flex items-center transition-colors duration-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg"
                  >
                    {showManualRecoveryField ? (
                      <ChevronUp size={16} className="mr-1" />
                    ) : (
                      <ChevronDown size={16} className="mr-1" />
                    )}
                    Manual Recovery (Optional)
                  </button>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-gray-400" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs bg-gray-900 text-white border-gray-700">
                        <p>
                          % of failed payment volume (after scheduled retries) which is recovered through high-touch
                          attempts such as phone calls, sms and e-mails.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {showManualRecoveryField && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <InputGroup
                        label="Current Manual Recovery Rate (Optional)"
                        value={getInputValue("currentManualRecoveryRate", true)}
                        onChange={(e) => handlePercentageInputChange(e, "currentManualRecoveryRate")}
                        isPercentage={true}
                      />
                      <InputGroup
                        label="Target Manual Recovery Rate (Optional)"
                        value={getInputValue("targetManualRecoveryRate", true)}
                        onChange={(e) => handlePercentageInputChange(e, "targetManualRecoveryRate")}
                        isPercentage={true}
                      />
                    </div>
                    <InputGroup
                      label="Cost per Manual Recovery"
                      value={getInputValue("costPerManualRecovery")}
                      onChange={(e) => handleInputChange(e, "costPerManualRecovery")}
                      isPercentage={false}
                      tooltip="The cost associated with each manual recovery attempt (phone calls, emails, SMS)."
                    />
                    <InputGroup
                      label="Subscription AOV"
                      value={getInputValue("subscriptionAOV")}
                      onChange={(e) => handleInputChange(e, "subscriptionAOV")}
                      isPercentage={false}
                      tooltip="Average order value for subscription payments."
                    />
                  </>
                )}

                <Gauge
                  label="SmartRetries Recovery Rate"
                  value={inputs.stripeFailedPaymentRecoveryRate || 0}
                  onChange={(e) => handleInputChange(e, "stripeFailedPaymentRecoveryRate", true)}
                  tooltip="Select the estimated recovery rate with improved dunning and retries. Blue is conservative, Red is aggressive."
                  colorStops={billingGaugeColorStops}
                  min={30}
                  max={80}
                />

                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                      <Target size={14} className="text-white" />
                    </div>
                    Key Assumptions
                  </h4>
                  <InputGroup
                    label="Current Authorization Rate for Billing (%)"
                    value={getInputValue("billingCurrentAuthRate", true, 1)}
                    onChange={(e) => handleOneDecimalPercentageInputChange(e, "billingCurrentAuthRate")}
                    isPercentage={true}
                    tooltip="The authorization rate for recurring payments on your current processor."
                  />
                  <InputGroup
                    label="Auth Rate for Billing (Target) (%)"
                    value={getInputValue("billingAuthRateOnStripe", true, 1)}
                    onChange={(e) => handleOneDecimalPercentageInputChange(e, "billingAuthRateOnStripe")}
                    isPercentage={true}
                    tooltip="The estimated authorization rate for recurring payments under the target scenario."
                  />
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle icon={DollarSign}>Results</CardTitle>
                  <button
                    onClick={() => toggleTab("billing")}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      tabsEnabled.billing
                        ? "bg-green-100 text-green-800 hover:bg-green-200"
                        : "bg-red-100 text-red-800 hover:bg-red-200"
                    }`}
                  >
                    {tabsEnabled.billing ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="space-y-2">

                  {/* Incremental Revenue (with sub-items for auth + recovery attribution) */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Incremental Revenue</span>
                        {tabsEnabled.billing && (
                          <button
                            type="button"
                            onClick={() => setShowBillingRevBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showBillingRevBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.billing ? fc(results.billing.revenue, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {/* Sub-items always visible */}
                    <div className="mt-2 ml-4 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">— Attributed to Auth Rate Increase</span>
                        <span suppressHydrationWarning className="font-medium text-gray-700">{tabsEnabled.billing ? fc(results.billing.authAttribution, inputs) : "$0"}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">— Attributed to Billing Recovery</span>
                        <span suppressHydrationWarning className="font-medium text-gray-700">{tabsEnabled.billing ? fc(results.billing.recoveryAttribution, inputs) : "$0"}</span>
                      </div>
                    </div>
                    {showBillingRevBreakdown && tabsEnabled.billing && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Recurring Revenue Base (MRR x Frequency)</span><span className="font-medium text-gray-800">{fc((inputs.annualRevenue || 0) * (inputs.recurringRevenueFraction || 0), inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">Scenario A Revenue (Current Auth + Recovery)</span><span className="font-medium text-gray-800">{fc(results.billing.scenario_A?.revenue || 0, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">Scenario C Revenue (Stripe Auth + Recovery)</span><span className="font-medium text-gray-800">{fc(results.billing.scenario_C?.revenue || 0, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Total Incremental Revenue</span>
                            <span className="font-bold text-gray-800">{fc(results.billing.revenue, inputs)}</span>
                          </div>
                          <div className="pt-1 font-medium text-gray-700">Attribution split:</div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">Auth Rate Increase (Scenario B - A)</span><span className="font-medium text-gray-800">{fc(results.billing.authAttribution, inputs)}</span></div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">Billing Recovery (Scenario C - B)</span><span className="font-medium text-gray-800">{fc(results.billing.recoveryAttribution, inputs)}</span></div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Cost Savings */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Cost Savings</span>
                        {tabsEnabled.billing && (
                          <button
                            type="button"
                            onClick={() => setShowBillingCSBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showBillingCSBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.billing ? fc(results.billing.costSavings, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showBillingCSBreakdown && tabsEnabled.billing && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Manual Recovery Revenue (Current — Scenario A)</span><span className="font-medium text-gray-800">{fc(results.billing.scenario_A?.manualRevenue || 0, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">Manual Recovery Revenue (Target — Scenario C)</span><span className="font-medium text-gray-800">{fc(results.billing.scenario_C?.manualRevenue || 0, inputs)}</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Manual Revenue Reduction</span>
                            <span className="font-bold text-gray-800">{fc(Math.max(0, (results.billing.scenario_A?.manualRevenue || 0) - (results.billing.scenario_C?.manualRevenue || 0)), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">/ Subscription AOV</span><span className="font-medium text-gray-800">{fc(inputs.subscriptionAOV || 0, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Cost per Manual Recovery</span><span className="font-medium text-gray-800">{fc(inputs.costPerManualRecovery || 0, inputs)}</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Cost Savings</span>
                            <span className="font-bold text-indigo-600">{fc(results.billing.costSavings, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Total Gross Profit + Cost Savings Impact */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Total Gross Profit + Cost Savings Impact</span>
                        {tabsEnabled.billing && (
                          <button
                            type="button"
                            onClick={() => setShowBillingGPBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showBillingGPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.billing ? fc(results.billing.profit, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showBillingGPBreakdown && tabsEnabled.billing && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.billing.revenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Gross Margin</span><span className="font-medium text-gray-800">{((inputs.grossMargin || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Gross Profit from Billing Recovery</span>
                            <span className="font-bold text-gray-800">{fc(results.billing.revenue * (inputs.grossMargin || 0), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">+ Cost Savings</span><span className="font-medium text-gray-800">{fc(results.billing.costSavings, inputs)}</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Total Gross Profit + Cost Savings</span>
                            <span className="font-bold text-indigo-600">{fc(results.billing.profit, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                <div className="mt-6">
                  <button
                    onClick={() => setShowBillingCalculations(!showBillingCalculations)}
                    className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold flex items-center transition-colors duration-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg"
                  >
                    {showBillingCalculations ? (
                      <ChevronUp size={16} className="mr-1" />
                    ) : (
                      <ChevronDown size={16} className="mr-1" />
                    )}
                    {showBillingCalculations ? "Hide Calculations" : "Show Calculations"}
                  </button>
                  {showBillingCalculations && (
                    <div className="mt-4 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl text-xs border border-gray-200">
                      <h5 className="font-bold mb-3 text-gray-800">Intermediate Calculations</h5>
                      <div className="grid grid-cols-3 gap-x-3 mb-4">
                        <div className="font-semibold text-gray-700">Scenario</div>
                        <div className="font-semibold text-right text-gray-700">Fully Loaded Auth Rate</div>
                        <div className="font-semibold text-right text-gray-700">Annual Retention</div>

                        <div className="py-1">Zero Churn</div>
                        <div className="text-right py-1">100.00%</div>
                        <div className="text-right py-1">100.00%</div>

                        <div className="py-1">Current Projection</div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_A.fullyLoadedAuthRate)}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_A.periodEndRate)}
                        </div>

                        <div className="py-1">Target (Auth Uplift)</div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_B.fullyLoadedAuthRate)}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_B.periodEndRate)}
                        </div>

                        <div className="py-1">Target (Auth + Recovery Uplift)</div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_C.fullyLoadedAuthRate)}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(results.billing.scenario_C.periodEndRate)}
                        </div>
                      </div>
                      <h5 className="font-bold mt-6 mb-3 text-gray-800">Scenario Outcomes</h5>
                      <div className="grid grid-cols-3 gap-x-3">
                        <div className="font-semibold text-gray-700">Scenario</div>
                        <div className="font-semibold text-right text-gray-700">Revenue ($)</div>
                        <div className="font-semibold text-right text-gray-700">Gross Profit ($)</div>

                        <div className="py-1">Zero Churn</div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_zero_churn.revenue, inputs)}
                        </div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_zero_churn.grossProfit, inputs)}
                        </div>

                        <div className="py-1">Current Projection</div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_A.revenue, inputs)}
                        </div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_A.grossProfit, inputs)}
                        </div>

                        <div className="py-1">Target (Auth Uplift)</div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_B.revenue, inputs)}
                        </div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_B.grossProfit, inputs)}
                        </div>

                        <div className="py-1">Target (Auth + Recovery Uplift)</div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_C.revenue, inputs)}
                        </div>
                        <div className="text-right py-1">
                          {fc(results.billing.scenario_C.grossProfit, inputs)}
                        </div>
                      </div>

                      <h5 className="font-bold mt-6 mb-3 text-gray-800">Revenue Break-Down by Stage</h5>
                      <div className="grid grid-cols-4 gap-x-3">
                        <div className="font-semibold text-gray-700">Scenario</div>
                        <div className="font-semibold text-right text-gray-700">Auth</div>
                        <div className="font-semibold text-right text-gray-700">Retries</div>
                        <div className="font-semibold text-right text-gray-700">Manual</div>

                        <div className="py-1">Zero Churn</div>
                        <div className="text-right py-1">
                          {fc(inputs.annualRevenue * inputs.recurringRevenueFraction, inputs)}
                        </div>
                        <div className="text-right py-1">$0</div>
                        <div className="text-right py-1">$0</div>

                        <div className="py-1">Current Projection</div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingCurrentAuthRate || 0
                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            return fc(authRevenue, inputs)
                          })()}
                        </div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingCurrentAuthRate || 0
                            const retriesRate =
                              authRate + (1 - authRate) * (inputs.currentFailedPaymentRecoveryRate || 0)

                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            const totalUpToRetries =
                              monthlyRevenue *
                              retriesRate *
                              ((1 - Math.pow(retriesRate, paymentsPerYear)) / (1 - retriesRate))

                            return fc(totalUpToRetries - authRevenue, inputs)
                          })()}
                        </div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingCurrentAuthRate || 0
                            const retriesRate =
                              authRate + (1 - authRate) * (inputs.currentFailedPaymentRecoveryRate || 0)
                            const manualRate =
                              retriesRate +
                              (1 - authRate) *
                                (1 - (inputs.currentFailedPaymentRecoveryRate || 0)) *
                                (inputs.currentManualRecoveryRate || 0)

                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            const totalUpToRetries =
                              monthlyRevenue *
                              retriesRate *
                              ((1 - Math.pow(retriesRate, paymentsPerYear)) / (1 - retriesRate))
                            const totalUpToManual =
                              monthlyRevenue *
                              manualRate *
                              ((1 - Math.pow(manualRate, paymentsPerYear)) / (1 - manualRate))

                            return fc(totalUpToManual - totalUpToRetries, inputs)
                          })()}
                        </div>

                        <div className="py-1">Target (Auth + Recovery Uplift)</div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingAuthRateOnStripe || 0
                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            return fc(authRevenue, inputs)
                          })()}
                        </div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingAuthRateOnStripe || 0
                            const retriesRate =
                              authRate + (1 - authRate) * (inputs.stripeFailedPaymentRecoveryRate || 0)

                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            const totalUpToRetries =
                              monthlyRevenue *
                              retriesRate *
                              ((1 - Math.pow(retriesRate, paymentsPerYear)) / (1 - retriesRate))

                            return fc(totalUpToRetries - authRevenue, inputs)
                          })()}
                        </div>
                        <div className="text-right py-1">
                          {(() => {
                            const monthlyRevenue =
                              (inputs.annualRevenue * inputs.recurringRevenueFraction) /
                              (inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1)
                            const paymentsPerYear =
                              inputs.subscriptionFrequency === "Monthly"
                                ? 12
                                : inputs.subscriptionFrequency === "Quarterly"
                                  ? 4
                                  : inputs.subscriptionFrequency === "Semi-Annual"
                                    ? 2
                                    : 1
                            const authRate = inputs.billingAuthRateOnStripe || 0
                            const retriesRate =
                              authRate + (1 - authRate) * (inputs.stripeFailedPaymentRecoveryRate || 0)
                            const manualRate =
                              retriesRate +
                              (1 - authRate) *
                                (1 - (inputs.stripeFailedPaymentRecoveryRate || 0)) *
                                (inputs.targetManualRecoveryRate || 0)

                            const authRevenue =
                              monthlyRevenue * authRate * ((1 - Math.pow(authRate, paymentsPerYear)) / (1 - authRate))
                            const totalUpToRetries =
                              monthlyRevenue *
                              retriesRate *
                              ((1 - Math.pow(retriesRate, paymentsPerYear)) / (1 - retriesRate))
                            const totalUpToManual =
                              monthlyRevenue *
                              manualRate *
                              ((1 - Math.pow(manualRate, paymentsPerYear)) / (1 - manualRate))

                            return fc(totalUpToManual - totalUpToRetries, inputs)
                          })()}
                        </div>
                      </div>

                      <h5 className="font-bold mt-6 mb-3 text-gray-800">Cumulative Payment Success Rate</h5>
                      <div className="grid grid-cols-4 gap-x-3">
                        <div className="font-semibold text-gray-700">Scenario</div>
                        <div className="font-semibold text-right text-gray-700">Auth</div>
                        <div className="font-semibold text-right text-gray-700">Retries</div>
                        <div className="font-semibold text-right text-gray-700">Manual</div>

                        <div className="py-1">Zero Churn</div>
                        <div className="text-right py-1">100.00%</div>
                        <div className="text-right py-1">100.00%</div>
                        <div className="text-right py-1">100.00%</div>

                        <div className="py-1">Current Projection</div>
                        <div className="text-right py-1">{formatPercentage(inputs.billingCurrentAuthRate || 0)}</div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingCurrentAuthRate || 0) +
                              (1 - (inputs.billingCurrentAuthRate || 0)) *
                                (inputs.currentFailedPaymentRecoveryRate || 0),
                          )}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingCurrentAuthRate || 0) +
                              (1 - (inputs.billingCurrentAuthRate || 0)) *
                                (inputs.currentFailedPaymentRecoveryRate || 0) +
                              (1 - (inputs.billingCurrentAuthRate || 0)) *
                                (1 - (inputs.currentFailedPaymentRecoveryRate || 0)) *
                                (inputs.currentManualRecoveryRate || 0),
                          )}
                        </div>

                        <div className="py-1">Target (Auth Uplift)</div>
                        <div className="text-right py-1">{formatPercentage(inputs.billingAuthRateOnStripe || 0)}</div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingAuthRateOnStripe || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (inputs.currentFailedPaymentRecoveryRate || 0),
                          )}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingAuthRateOnStripe || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (inputs.currentFailedPaymentRecoveryRate || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (1 - (inputs.currentFailedPaymentRecoveryRate || 0)) *
                                (inputs.currentManualRecoveryRate || 0),
                          )}
                        </div>

                        <div className="py-1">Target (Auth + Recovery Uplift)</div>
                        <div className="text-right py-1">{formatPercentage(inputs.billingAuthRateOnStripe || 0)}</div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingAuthRateOnStripe || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (inputs.stripeFailedPaymentRecoveryRate || 0),
                          )}
                        </div>
                        <div className="text-right py-1">
                          {formatPercentage(
                            (inputs.billingAuthRateOnStripe || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (inputs.stripeFailedPaymentRecoveryRate || 0) +
                              (1 - (inputs.billingAuthRateOnStripe || 0)) *
                                (1 - (inputs.stripeFailedPaymentRecoveryRate || 0)) *
                                (inputs.targetManualRecoveryRate || 0),
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* removed CaseStudySearch component from billing tab */}
              </Card>
            </Section>

            <div className="mt-8">
              <Card>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp size={14} className="text-white" />
                  </div>
                  Value Driver
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  Reduce involuntary churn by intelligently automating failed payment retries and offering user-friendly
                  interfaces for updating payment details.
                </p>
                <h4 className="text-lg font-semibold text-gray-800 mt-6 mb-3 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                    <Calculator size={14} className="text-white" />
                  </div>
                  Related Capabilities
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Billing, Smart retries, Automated recovery emails.
                </p>
              </Card>
            </div>

            <ProvideFeedbackButton />
          </>
        )

      case "threeDS":
        return (
          <>
            <Section>
              <Card>
                <CardTitleWithToggle
                  icon={CheckCircle}
                  tabKey="threeDS"
                  enabled={tabsEnabled.threeDS}
                  onToggle={toggleTab}
                >
                  5. SCA Conversion
                </CardTitleWithToggle>
                <InputGroup
                  label="% Cards PIV subject to SCA"
                  value={getInputValue("SCAPIVSubjectToSCA", true)}
                  onChange={(e) => handlePercentageInputChange(e, "SCAPIVSubjectToSCA")}
                  isPercentage={true}
                  tooltip="Portion of total payment volume which is subject to SCA tests and calculations."
                />
                <div className="mt-6">
                  <div className="grid grid-cols-3 gap-4 items-start">
                    <div />
                    <div className="text-sm font-semibold text-gray-700">Current</div>
                    <div className="text-sm font-semibold text-gray-700">Target</div>
                    {/* Authentication Rate */}
                    <div className="text-sm font-medium text-gray-800 mt-2">Authentication Rate</div>
                    <InputGroup
                      label=""
                      value={getInputValue("SCACurrentAuthentication", true)}
                      onChange={(e) => handlePercentageInputChange(e, "SCACurrentAuthentication")}
                      isPercentage={true}
                      tooltip="Percent of PIV that goes through SCA authentication (current)."
                    />
                    <InputGroup
                      label=""
                      value={getInputValue("SCAStripeAuthentication", true)}
                      onChange={(e) => handlePercentageInputChange(e, "SCAStripeAuthentication")}
                      isPercentage={true}
                      tooltip="Percent of PIV that goes through SCA authentication (target)."
                    />
                    {/* Success Rate */}
                    <div className="text-sm font-medium text-gray-800 mt-2">Success Rate</div>
                    <InputGroup
                      label=""
                      value={getInputValue("SCACurrentSuccess", true)}
                      onChange={(e) => handlePercentageInputChange(e, "SCACurrentSuccess")}
                      isPercentage={true}
                      tooltip="Percent of authenticated volume that completes SCA successfully (current)."
                    />
                    <InputGroup
                      label=""
                      value={getInputValue("SCAStripeSuccess", true)}
                      onChange={(e) => handlePercentageInputChange(e, "SCAStripeSuccess")}
                      isPercentage={true}
                      tooltip="Percent of authenticated volume that completes SCA successfully (target)."
                    />
                    {/* Authorization Rate */}
                    <div className="text-sm font-medium text-gray-800 mt-2">Authorization Rate</div>
                    <div /> {/* Empty cell for current column */}
                    <InputGroup
                      label=""
                      value={getInputValue("SCAStripeAuth", true)}
                      onChange={(e) => handlePercentageInputChange(e, "SCAStripeAuth")}
                      isPercentage={true}
                      tooltip="Target authorization rate after SCA optimization."
                    />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle icon={DollarSign}>Results</CardTitle>
                  <button
                    onClick={() => toggleTab("threeDS")}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      tabsEnabled.threeDS
                        ? "bg-green-100 text-green-800 hover:bg-green-200"
                        : "bg-red-100 text-red-800 hover:bg-red-200"
                    }`}
                  >
                    {tabsEnabled.threeDS ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="space-y-2">

                  {/* Total SCA Conversion Uplift */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Total SCA Conversion Uplift</span>
                        {tabsEnabled.threeDS && (
                          <button
                            type="button"
                            onClick={() => setShowSCAUpliftBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showSCAUpliftBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.threeDS ? formatPercentage(results.threeDS.calc.SCAtotalConversionUplift) : "0.00% (Disabled)"}
                      </p>
                    </div>
                    {showSCAUpliftBreakdown && tabsEnabled.threeDS && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between font-medium text-gray-700 pt-1"><span>Current State</span></div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">SCA Authentication Rate (Current)</span><span className="font-medium text-gray-800">{((inputs.SCACurrentAuthentication || 0) * 100).toFixed(1)}%</span></div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">x (1 − SCA Success Rate Current)</span><span className="font-medium text-gray-800">{((1 - (inputs.SCACurrentSuccess || 0)) * 100).toFixed(1)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Current Friction Rate</span>
                            <span className="font-bold text-gray-800">{formatPercentage((inputs.SCACurrentAuthentication || 0) * (1 - (inputs.SCACurrentSuccess || 0)))}</span>
                          </div>
                          <div className="flex justify-between font-medium text-gray-700 pt-1"><span>Stripe State</span></div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">SCA Authentication Rate (Stripe)</span><span className="font-medium text-gray-800">{((inputs.SCAStripeAuthentication || 0) * 100).toFixed(1)}%</span></div>
                          <div className="flex justify-between pl-2"><span className="text-gray-600">x (1 − SCA Success Rate Stripe)</span><span className="font-medium text-gray-800">{((1 - (inputs.SCAStripeSuccess || 0)) * 100).toFixed(1)}%</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= Stripe Friction Rate</span>
                            <span className="font-bold text-gray-800">{formatPercentage((inputs.SCAStripeAuthentication || 0) * (1 - (inputs.SCAStripeSuccess || 0)))}</span>
                          </div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Total Conversion Uplift (Current − Stripe Friction)</span>
                            <span className="font-bold text-indigo-600">{formatPercentage(results.threeDS.calc.SCAtotalConversionUplift)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Incremental Revenue */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Incremental Revenue</span>
                        {tabsEnabled.threeDS && (
                          <button
                            type="button"
                            onClick={() => setShowSCARevBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showSCARevBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.threeDS ? fc(results.threeDS.revenue, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showSCARevBreakdown && tabsEnabled.threeDS && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Total Conversion Uplift</span><span className="font-medium text-gray-800">{formatPercentage(results.threeDS.calc.SCAtotalConversionUplift)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x PIV Subject to SCA</span><span className="font-medium text-gray-800">{fc((inputs.annualRevenue || 0) * (inputs.SCAPIVSubjectToSCA || 0), inputs)}</span></div>
                          <div className="flex justify-between bg-white rounded px-2 py-1.5 border border-gray-200">
                            <span className="font-semibold text-gray-800">= SCA-Eligible Revenue at Risk</span>
                            <span className="font-bold text-gray-800">{fc(results.threeDS.calc.SCAtotalConversionUplift * (inputs.annualRevenue || 0) * (inputs.SCAPIVSubjectToSCA || 0), inputs)}</span>
                          </div>
                          <div className="flex justify-between"><span className="text-gray-600">x SCA Auth Rate (Stripe)</span><span className="font-medium text-gray-800">{((inputs.SCAStripeAuth || 0) * 100).toFixed(1)}%</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x % PIV is Cards</span><span className="font-medium text-gray-800">{((inputs.pivCardsPercentage || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Incremental Revenue</span>
                            <span className="font-bold text-indigo-600">{fc(results.threeDS.revenue, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Gross Profit Impact */}
                  <div className="py-4 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">Gross Profit Impact</span>
                        {tabsEnabled.threeDS && (
                          <button
                            type="button"
                            onClick={() => setShowSCAGPBreakdown((v) => !v)}
                            className={`w-5 h-5 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${showSCAGPBreakdown ? "bg-indigo-600 border-indigo-600 text-white" : "border-gray-400 text-gray-400 hover:border-indigo-500 hover:text-indigo-500"}`}
                          >?</button>
                        )}
                      </div>
                      <p suppressHydrationWarning className="font-bold text-xl text-indigo-600">
                        {tabsEnabled.threeDS ? fc(results.threeDS.profit, inputs) : "$0 (Disabled)"}
                      </p>
                    </div>
                    {showSCAGPBreakdown && tabsEnabled.threeDS && (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-200 pb-2">Calculation Breakdown</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-gray-600">Incremental Revenue</span><span className="font-medium text-gray-800">{fc(results.threeDS.revenue, inputs)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-600">x Gross Margin</span><span className="font-medium text-gray-800">{((inputs.grossMargin || 0) * 100).toFixed(0)}%</span></div>
                          <div className="flex justify-between bg-indigo-50 rounded px-2 py-1.5 border border-indigo-100">
                            <span className="font-semibold text-indigo-800">= Gross Profit Impact</span>
                            <span className="font-bold text-indigo-600">{fc(results.threeDS.profit, inputs)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
                {/* removed CaseStudySearch component from threeDS tab */}
              </Card>
            </Section>

            <div className="mt-8">
              <Card>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp size={14} className="text-white" />
                  </div>
                  Value Driver
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  A well-tuned SCA implementation balances security requirements with conversion optimization.
                  Intelligent exemption strategy and authentication success improvements reduce drop-offs without
                  sacrificing compliance.
                </p>
                <h4 className="text-lg font-semibold text-gray-800 mt-6 mb-3 flex items-center">
                  <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center mr-2">
                    <Calculator size={14} className="text-white" />
                  </div>
                  Related Capabilities
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">Core payments, Authentication flows.</p>
              </Card>
            </div>

            <ProvideFeedbackButton />
          </>
        )

      default:
        return null
    }
  }

  // Dummy function to satisfy the new prop type, will be removed.
  const handleExport = () => {}
  const exportLoading = false

  return (
    <div className="p-4 md:p-8">
      {activeSection === "roiMini" && (
        <>
          {/* Global Inputs */}
          <Card className="mb-6">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-indigo-600" />
                <CardTitle>Global Inputs</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-3">
                <div className="flex flex-col">
                  <label className="text-sm font-semibold text-gray-700 mb-2">Project Name</label>
                  <input
                    type="text"
                    readOnly
                    value={inputs.userName || ""}
                    className="px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100 text-gray-700 cursor-not-allowed text-sm focus:outline-none"
                    aria-readonly="true"
                  />
                  <span className="text-xs text-gray-500 mt-1">Auto-generated and random.</span>
                </div>

                <DropdownGroup
                  label="Currency"
                  value={inputs.currency || "USD"}
                  onChange={(e) => handleDropdownChange(e, "currency")}
                  options={currencyOptions.map((option) => ({
                    value: option.value,
                    label: `${option.value} - ${getCurrencyName(option.value)}`,
                  }))}
                  tooltip="Select your preferred currency for all calculations and displays."
                />

                <FormattedNumberInput
                  label={`Total Pay-In Volume (${inputs.currency || "USD"})`}
                  value={inputs.annualRevenue || 0}
                  onChange={(val: number) => handleValueChange("annualRevenue", val)}
                  tooltip="Your total online sales volume over one year."
                  currency={inputs.currency || "USD"}
                />

                <PercentageInput
                  label="% PIV is Cards"
                  value={inputs.pivCardsPercentage || 1.0}
                  onChange={(val: number) => handleValueChange("pivCardsPercentage", val)}
                  tooltip="Percentage of your Pay-In Volume that is processed through card payments."
                />

                <PercentageInput
                  label="Business Gross Margin"
                  value={inputs.grossMargin || 0}
                  onChange={(val: number) => handleValueChange("grossMargin", val)}
                  tooltip="Your gross profit margin as a percentage. This affects the financial impact calculations."
                />

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Display Format</label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDisplayFormat("actuals")}
                      className={`px-3 py-1.5 text-sm rounded-l-md border transition-colors ${
                        displayFormat === "actuals"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      Actuals
                    </button>
                    <button
                      onClick={() => setDisplayFormat("millions")}
                      className={`px-3 py-1.5 text-sm rounded-r-md border-t border-r border-b transition-colors ${
                        displayFormat === "millions"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      Millions
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-center items-center gap-4 pt-4 border-t">
                <a
                  href="https://stripe.highspot.com/items/68ed3bfa192737121d346844?lfrm=rhp.0#1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  Quick Guide
                </a>

                <a
                  href="https://stripe.highspot.com/items/68afd94eb52e0661cc8e1d99?lfrm=rhp.0#1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  User Input Template
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Optional: Use this template to collect information from the user to run this analysis</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </a>

                {/* <!-- Google Sheets Version button --> */}
                <a
                  href="https://stripe.highspot.com/items/68ee8c1c71ab496e6073e9e5?lfrm=shp.0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  Google Sheets Version
                </a>

                <a
                  href="https://stripe.highspot.com/items/68b01c29b52e06b68243c788?lfrm=shp.0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <Play className="h-4 w-4" />
                  Demo Recording
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Video recording of Academy X training on this calculator (20min)</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </a>

                <button
                  onClick={() => copyProjectURL(inputs, tabsEnabled, chartMetric, activeTab)}
                  className="flex items-center gap-2 text-sm text-green-600 hover:text-green-800 transition-colors font-medium"
                >
                  <Share2 className="h-4 w-4" />
                  Save or Share Project
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Share or save a link to the project containing all your calculations.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {activeSection === "caseStudy" && (
        <div className="min-h-screen bg-gray-50">
          <div className="w-full px-6 py-8">
            <div className="w-full max-w-7xl mx-auto">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">User Name</label>
                    <input
                      type="text"
                      value={caseStudyUserName}
                      onChange={(e) => setCaseStudyUserName(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Relevant Value Driver</label>
                    <select
                      value={caseStudyMetric}
                      onChange={(e) => setCaseStudyMetric(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-blue-500"
                    >
                      <option value="conversion">Checkout Conversion</option>
                      <option value="auth">Auth Uplift</option>
                      <option value="fraud">Fraud & Disputes</option>
                      <option value="billing">Billing</option>
                      <option value="threeDS">SCA/3DS Conversion</option>
                    </select>
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-2">Relevant Country/Region</label>
                    <select
                      value={caseStudyGeography}
                      onChange={(e) => setCaseStudyGeography(e.target.value)}
                      className="px-4 py-2 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium"
                    >
                      <option value="Global">Global</option>
                      <option value="US/Canada">US/Canada</option>
                      <option value="LATAM">LATAM</option>
                      <option value="UK/Ireland">UK/Ireland</option>
                      <option value="EU">EU</option>
                      <option value="EMEA">EMEA</option>
                      <option value="APAC">APAC</option>
                      <option value="Australia/New Zealand">Australia/New Zealand</option>
                      <option value="Japan">Japan</option>
                    </select>
                  </div>

                  <InputGroup
                    label="Industry Description"
                    value={caseStudyIndustry}
                    onChange={(e) => setCaseStudyIndustry(e.target.value)}
                    type="text"
                    tooltip="Describe the industry or vertical for more relevant case study results."
                    placeholder="e.g., SaaS, E-commerce, Fintech, Healthcare"
                  />

                  <div className="mt-6">
                    <CaseStudySearch
                      userName={caseStudyUserName}
                      metric={caseStudyMetric}
                      geography={caseStudyGeography}
                      industry={caseStudyIndustry}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === "valueNarrative" && (
        <Section>
          <Card>
            <CardTitle icon={FileText}>Value Narrative Builder</CardTitle>
            <p className="text-gray-600 mb-4">Build compelling value narratives for your business case.</p>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Value Narrative Builder functionality coming soon...</p>
            </div>
          </Card>
        </Section>
      )}

      {activeSection === "productQualifier" && (
        <Section>
          <Card>
            <CardTitle icon={CheckCircle}>Product Qualifier</CardTitle>
            <p className="text-gray-600 mb-4">Assess product fit and qualification for your business needs.</p>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Product Qualifier functionality coming soon...</p>
            </div>
          </Card>
        </Section>
      )}

      {activeSection === "roiMini" && (
        <>
          {/* ROI Mini Tabs */}
          <div className="flex justify-center gap-2 mb-8">
            <TabButton onClick={() => setActiveTab("summary")} isActive={activeTab === "summary"}>
              Summary
            </TabButton>
            <TabButton
              onClick={() => setActiveTab("conversion")}
              isActive={activeTab === "conversion"}
              enabled={tabsEnabled.conversion}
            >
              1. Checkout Conversion
            </TabButton>
            <TabButton onClick={() => setActiveTab("auth")} isActive={activeTab === "auth"} enabled={tabsEnabled.auth}>
              2. Auth Uplift
            </TabButton>
            <TabButton
              onClick={() => setActiveTab("fraud")}
              isActive={activeTab === "fraud"}
              enabled={tabsEnabled.fraud}
            >
              3. Fraud & Disputes
            </TabButton>
            <TabButton
              onClick={() => setActiveTab("billing")}
              isActive={activeTab === "billing"}
              enabled={tabsEnabled.billing}
            >
              4. Billing
            </TabButton>
            <TabButton
              onClick={() => setActiveTab("threeDS")}
              isActive={activeTab === "threeDS"}
              enabled={tabsEnabled.threeDS}
            >
              5. SCA/3DS Conversion
            </TabButton>
          </div>

          {activeTab === "summary" && (
            <HeaderWithActions
              userEmail={userEmail}
              setUserEmail={setUserEmail}
              onExport={handleZapierExport}
              loading={zapierExportLoading}
            />
          )}

          <div>{renderContent()}</div>
        </>
      )}
    </div>
  )
}
