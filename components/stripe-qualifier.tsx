"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Copy, AlertCircle, CheckCircle, Search, ExternalLink } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function StripeQualifier() {
  // Core state
  const [companyName, setCompanyName] = useState("")
  const [isStripePaymentsUser, setIsStripePaymentsUser] = useState("") // internal key retained for backend compatibility
  const [integrations, setIntegrations] = useState({
    sfdc: false,
    netsuite: false,
    sage: false,
    sap: false,
    onprem: false,
  })

  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)

  const PRODUCT_FOCUS = "Stripe Billing"

  // Load saved data on component mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const savedData = localStorage.getItem("stripeQualifier")
        if (savedData) {
          const parsed = JSON.parse(savedData)
          setCompanyName(parsed.companyName || "")
          setIsStripePaymentsUser(parsed.isStripePaymentsUser || "")
          setIntegrations(
            parsed.integrations || {
              sfdc: false,
              netsuite: false,
              sage: false,
              sap: false,
              onprem: false,
            },
          )
        }
      } catch (error) {
        console.error("Error loading saved qualifier data:", error)
      }
    }
  }, [])

  // Save data whenever key state changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      const dataToSave = {
        companyName,
        isStripePaymentsUser,
        integrations,
      }
      localStorage.setItem("stripeQualifier", JSON.stringify(dataToSave))
    }
  }, [companyName, isStripePaymentsUser, integrations])

  const handleIntegrationChange = (integration: string) => {
    setIntegrations((prev) => ({
      ...prev,
      [integration]: !prev[integration],
    }))
  }

  const summarizeIntegrations = () => {
    const labels: Record<string, string> = {
      sfdc: "SFDC",
      netsuite: "NetSuite",
      sage: "Sage",
      sap: "SAP",
      onprem: "On-Prem",
    }
    const enabled = Object.entries(integrations)
      .filter(([, v]) => Boolean(v))
      .map(([k]) => labels[k] ?? k)
    return enabled.length ? enabled.join(", ") : "None noted."
  }

  const generatePrompt = () => {
    const integrationSummary = summarizeIntegrations()
    const paymentsUser = isStripePaymentsUser === "yes" ? "Yes" : isStripePaymentsUser === "no" ? "No" : "Unknown"

    const instructions = `
You are a senior consultant on the Stripe Business Value Consulting team.
Your task is to produce a Qualification Analysis and an Industry Landscape Commentary for the company below.

**Company:** ${companyName}
**Product Focus:** ${PRODUCT_FOCUS}
**Is Stripe Payments User?:** ${paymentsUser}
**Integrations in place:** ${integrationSummary}

---

### PART 1: QUALIFICATION ANALYSIS

**Instructions:**
- Start with a "Recommendation" section that states: Best Fit | Good Fit | Bad Fit — followed by a clear explanation of why.
- After the recommendation, provide exactly 5 bullet points with these headers:
  1. Business Model - Quick summary of the user, what they sell, and how they make money
  2. Sales Motion - Describe their sales approach (self-serve, sales-led, hybrid)
  3. Pricing Model and Payments - Describe their pricing structure and payment processing
  4. Integrations - Describe any integrations in place (if any)
  5. Fit Assessment - Describe overall fit with Stripe Billing

**Ideal Customer Profile (ICP) Guidance:**
- **Best Fit:** 100% self-serve subscription business; digital goods; Stripe Payments user; SFDC/NetSuite integrations.
- **Good Fit:** Mostly self-serve; annual billing; digital goods/services; Stripe as primary processor.
- **Bad Fit:** Mostly sales-led; complex catalogs; physical goods dominant; uses other processors; complex multi-variable pricing.

---

### PART 2: INDUSTRY LANDSCAPE COMMENTARY

**Instructions:**
Provide a comprehensive industry landscape analysis for "${companyName}". Analyze the following aspects:

1. **Industry Overview**
   - What industry/sector does this company operate in?
   - Current market size and growth trends
   - Key market dynamics and drivers

2. **Competitive Landscape**
   - Main competitors and market positioning
   - Competitive advantages and differentiators
   - Market share considerations

3. **Payment & Billing Trends**
   - Industry-specific payment preferences
   - Billing model trends (subscription, usage-based, etc.)
   - Regulatory considerations affecting payments

4. **Technology Adoption**
   - Digital transformation trends in this industry
   - API-first vs legacy system preferences
   - Integration requirements and challenges

5. **Strategic Recommendations**
   - How Stripe products align with industry needs
   - Timing considerations for implementation
   - Potential expansion opportunities

Format your response with clear headers and bullet points.
`
    return instructions.trim()
  }

  const handleCopyPrompt = async () => {
    if (!companyName.trim()) {
      setError("Please enter a company name")
      return
    }
    setError("")
    try {
      const prompt = generatePrompt()
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy prompt:", err)
      setError("Failed to copy prompt")
    }
  }

  const handleAISearch = (url: string) => {
    if (!companyName.trim()) {
      setError("Please enter a company name first")
      return
    }
    window.open(url, "_blank")
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card className="p-6 mb-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Dropbox, Shopify, Uber..."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Product Focus</label>
            <div className="flex gap-3">
              <Badge variant="default" className="px-4 py-2 bg-blue-100 text-blue-800 hover:bg-blue-200">
                Billing
              </Badge>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Are they a payments user?</label>
              <div className="flex gap-3">
                <Button
                  onClick={() => setIsStripePaymentsUser("yes")}
                  variant={isStripePaymentsUser === "yes" ? "default" : "outline"}
                  className={`px-6 py-2 ${
                    isStripePaymentsUser === "yes"
                      ? "bg-blue-600 text-white"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Yes
                </Button>
                <Button
                  onClick={() => setIsStripePaymentsUser("no")}
                  variant={isStripePaymentsUser === "no" ? "default" : "outline"}
                  className={`px-6 py-2 ${
                    isStripePaymentsUser === "no"
                      ? "bg-blue-600 text-white"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  No
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Current Integrations</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { key: "sfdc", label: "SFDC" },
                  { key: "netsuite", label: "NetSuite" },
                  { key: "sage", label: "Sage" },
                  { key: "sap", label: "SAP Through Partners" },
                  { key: "onprem", label: "On-Prem" },
                ].map((integration) => (
                  <label key={integration.key} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={integrations[integration.key as keyof typeof integrations]}
                      onChange={() => handleIntegrationChange(integration.key)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{integration.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-4 pt-4">
            <Button
              onClick={handleCopyPrompt}
              disabled={!companyName.trim()}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
            >
              {copied ? (
                <>
                  <CheckCircle className="mr-2" size={20} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-2" size={20} />
                  Copy Prompt
                </>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  disabled={!companyName.trim()}
                  className="px-8 py-3 border-2 border-blue-100 hover:bg-blue-50 text-blue-700 font-semibold rounded-xl transition-all duration-200 bg-transparent"
                >
                  <Search className="mr-2" size={20} />
                  AI Search
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => handleAISearch("https://gemini.google.com/")}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Gemini
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleAISearch("http://go/chat")}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  go/chat
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
            <AlertCircle className="text-red-600" size={20} />
            <p className="text-red-700">{error}</p>
          </div>
        )}
      </Card>
    </div>
  )
}
