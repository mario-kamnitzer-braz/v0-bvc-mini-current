"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { FileText, Copy, CheckCircle, ExternalLink } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function ValueNarrativeBuilder() {
  const [userName, setUserName] = useState("")
  const [additionalContext, setAdditionalContext] = useState("")
  const [narrative, setNarrative] = useState(null)
  const [copiedSection, setCopiedSection] = useState("")
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [apiSource, setApiSource] = useState("")
  const [error, setError] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)

  // Add persistence with useEffect
  useEffect(() => {
    // Load saved data on component mount
    if (typeof window !== "undefined") {
      try {
        const savedData = localStorage.getItem("valueNarrativeBuilder")
        if (savedData) {
          const parsed = JSON.parse(savedData)
          setUserName(parsed.userName || "")
          setAdditionalContext(parsed.additionalContext || "")
          setNarrative(parsed.narrative || null)
          setApiSource(parsed.apiSource || "")
        }
      } catch (error) {
        console.error("Error loading saved narrative data:", error)
      }
    }
  }, [])

  // Save data whenever key state changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      const dataToSave = {
        userName,
        additionalContext,
        narrative,
        apiSource,
      }
      localStorage.setItem("valueNarrativeBuilder", JSON.stringify(dataToSave))
    }
  }, [userName, additionalContext, narrative, apiSource])

  const generateNarrative = async () => {
    if (!userName.trim()) {
      setError("Please enter a company name")
      return
    }

    setIsGenerating(true)
    setError("")
    setNarrative(null)
    setApiSource("")

    if (typeof window !== "undefined" && window.plausible) {
      window.plausible("Custom Event", { props: { narrative: "clicked" } })
    }

    try {
      console.log("Making API call to generate narrative...")

      const response = await fetch("/api/generate-narrative", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: userName.trim(),
          additionalContext: additionalContext.trim(),
        }),
      })

      console.log("API response status:", response.status)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log("API response data:", data)

      setNarrative(data.narrative)
      setApiSource(data.source || "unknown")

      if (data.source === "mock") {
        console.log("Using mock data - Gemini API may have failed")
      } else if (data.source === "gemini") {
        console.log("Successfully used Google Gemini API")
      }
    } catch (err) {
      console.error("Error generating narrative:", err)
      setError(err.message || "Failed to generate narrative. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async (text: string, section: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSection(section)
      setTimeout(() => setCopiedSection(""), 2000)
    } catch (err) {
      console.error("Failed to copy:", err)
    }
  }

  const createNarrativePrompt = () => {
    if (!userName.trim()) return ""

    return `You are an expert Business Value Consultant at Stripe. Your objective is to generate a deeply researched and insightful Initial Value Hypothesis for the company specified in the user's input. The analysis must demonstrate a sophisticated understanding of that company's specific industry and business model.

The target company is: ${userName.trim()}.

IMPORTANT: Your entire analysis MUST be tailored to the specific context provided by the end-user below. This is the most critical instruction and should guide all your research and the framing of your response.

Specific Context: ${additionalContext.trim() || "No additional context provided - use your general knowledge of the company."}

**MANDATORY OUTPUT FORMAT & STRUCTURE:**

**Four Sections:**
1. The output must contain exactly four sections, in this order: |SITUATION|, |COMPLICATION|, |QUESTION|, |ANSWER|.
2. **Five Detailed Bullet Points:** Each of the four sections MUST contain exactly five detailed bullet points.
3. **Bullet Point Style:** Each bullet point MUST begin with the '•' character, followed by a space.
4. **In-Depth Analysis:** Each bullet point must be a well-articulated sentence or two. Avoid generic statements.

**CONTEXT FOR ANALYSIS:**
Use your internal knowledge about ${userName.trim()} to research and establish the strategic context. Analyze their business model, primary customers, and recent strategic goals. Analyze the following sources: Investor relations materials and public filings, Press releases and financial statements, Equity research analyst publications, Rating agency reports, Corporate strategy documents and press releases.

**EXECUTE THE TASK:**
Based on the established context, generate the four-part hypothesis. IMPORTANT: if available, use this specific context to shape and develop the narrative, focus and tone of all relevant sections): ${additionalContext.trim() || "Focus on general business challenges and opportunities"}.

For the |COMPLICATION| section, integrate (ONLY WHEN AND IF APPLICABLE to the company's business model and company strategy) relevant statistics from the reference data below.

For the |ANSWER| section, propose solutions using your knowledge of Stripe as well as the Stripe Value Propositions provided below, and whenever possible tying the answer to specific Stripe products, features or solutions.

[START OF REFERENCE DATA AND VALUE PROPOSITIONS]

# Initial Value Hypothesis Generation for Stripe Business Value Consulting

## OBJECTIVE
Create an Initial Value Hypothesis for the specified company by analyzing public information to identify opportunities where Stripe can deliver value.

## RESEARCH REQUIREMENTS
Analyze the following sources:
- Investor relations materials and public filings
- Press releases and financial statements
- Equity research analyst publications
- Rating agency reports
- Corporate strategy documents and strategic aspirations

## NARRATIVE STRUCTURE

### 1. SITUATION
Present 5+ recognizable, agreed-upon facts about the company that establish credibility.
Format: Bullet points ending with semicolons (;)

### 2. COMPLICATION
Articulate company-specific challenges that create urgency to act.
Format: Bullet points ending with semicolons (;)

**Reference Data for Subscription-Heavy Businesses (use only when directly applicable to company's situation):**

**BUSINESS MODEL INNOVATION BARRIERS:**
- 65% of customers now favor hybrid revenue models, yet many billing systems can't keep pace
- 35% of subscription businesses struggle to test/launch new pricing models due to system limitations (Stripe 2023 State of Subscriptions)
- 50% of CFOs doubt billing infrastructure can support new revenue/pricing models (Stripe 2023 CFO Insights)
- 38% of businesses lost deals due to inflexible billing systems (Stripe 2024 Billing Report)
- By 2026, 50% of revenues will come from products/services not yet created
- 69% of businesses are planning to launch a new pricing model (Stripe 2024 Billing Report)

**USAGE-BASED BILLING TRENDS:**
- 53% of businesses currently offer usage-based billing (Stripe 2024 Billing Report)
- 73% plan to offer more usage-based billing plans next year (Stripe 2024 Billing Report)

**GLOBAL EXPANSION CHALLENGES:**
- 69% can't take their company global due to inflexible billing systems (Stripe 2024 Billing Report)
- 49% of businesses plan to invest in global expansion in next 12 months (Stripe 2024 Billing Report)

**OPERATIONAL INEFFICIENCIES:**
- 45% say systems drain engineering resources with manual processes (Stripe 2023 CFO Insights)
- 52% frustrated with speed of revenue/subscription processes (Stripe 2024 Billing Report)
- Only 28% have created seamless payments process, 21% use retry policies, 21% reduced checkout steps (Stripe 2024 Billing Report)

**REVENUE LEAKAGE & CHURN:**
- 40% saw increased involuntary churn in past 12 months (Stripe 2024 Billing Report)
- 43% don't know revenue lost from involuntary churn/payment failure but want to find out (Stripe 2024 Billing Report)
- 53% considering unified payment system to combat churn (Stripe 2024 Billing Report)

**SYSTEM REPLACEMENT URGENCY:**
- 55% likely to get entirely new billing system within 12 months (Stripe 2024 Billing Report)

### 3. QUESTION
Frame strategic questions that make executives think: If Stripe can help with this, I'm interested.
Format: Bullet point questions ending with semicolons (;)

### 4. ANSWER
Present Stripe solutions with proof points, using only verified company information.
Format: Bullet point solution points ending with semicolons (;)

## STRIPE VALUE PROPOSITIONS

### For Subscription/Billing-Heavy Companies:

**Core Value Propositions:**

**Launch new pricing or business models in minutes:**
- No/low-code tools and user-friendly admin interface
- Support for diverse pricing models: recurring, usage-based, hybrid, tiered, per-seat
- Test and iterate without engineering resources
- Address the 35% of subscription businesses struggling with pricing innovation

**Maximize revenue with AI-based tools:**
- Recover up to 20% more revenue with ML-powered Smart Retries
- Intelligent retry logic optimized for subscription patterns
- Automated dunning management and payment optimization
- Real-time insights into payment performance

**Monetize with fewer resources:**
- Reduce engineering burden with no-code tools and modular APIs
- Pre-built components for common billing scenarios
- Lower total cost of ownership with all-in-one Revenue Suite
- Free up developers to focus on core product innovation

**Expand globally faster:**
- Support for 40+ languages and 135+ currencies
- Accept stablecoins and cryptocurrencies
- Real-time currency conversion at competitive rates
- Built-in tax calculation and compliance for 50+ countries
- Local payment method optimization by region

**Unified Platform advantages:**
- Manage entire revenue lifecycle on one platform: Billing, Invoicing, Payments, Tax, Revenue Recognition, and Analytics
- Only platform with billing and payments natively integrated (no third-party connectors needed)
- Single source of truth for all revenue data
- Seamless data flow reduces reconciliation overhead

**Faster time to value:**
- Deploy billing solutions in days, not months
- Developer-first APIs with extensive documentation
- Pre-built integrations with popular business tools
- Start accepting payments while building custom features

**Proven ROI:**
- For every $1 spent on Stripe Billing, customers recover $12 on average
- Reduce payment operations costs by up to 50%
- Decrease time to close books by 80%
- Lower churn rates through optimized retry logic

**Industry-leading innovation:**
- 200+ billing features launched in a year
- Built on direct customer feedback and deep market expertise
- Trusted by 75% of top AI companies
- First to market with emerging payment technologies
- Regular feature releases without breaking changes

### For Platform Business Models:
(Including Vertical SaaS platforms, multi-entity/multi-geo businesses, marketplaces, franchises, or any business with multi-party payment arrangements)

**Stripe Connect enables platforms to increase business value through embedded payments and finance across three key dimensions:**

**a. ADOPTION & GROWTH - Drive payment volume through user acquisition, retention, and expansion**

**Accelerate User Onboarding:**
- Streamline onboarding with embeddable flows, pre-filled data, and automated KYC/KYB
- 57% of Stripe connected accounts are onboarded same-day (vs. industry average of 3-5 days)
- Higher conversion rates through reduced friction and abandonment
- Platform benefit: Cohesive onboarding experience that maximizes activation investments

**Enable Global Expansion:**
- Support user onboarding and payouts in 195+ countries
- Handle local payment methods, currencies, and compliance automatically
- Platform benefit: Enter new markets faster with less operational overhead
- Connected account benefit: Instantly access global customers with localized checkout

**Maximize Attach Rate & Share of Wallet:**
- Comprehensive payment experience drives platform adoption and stickiness
- No-code tools for pricing models and revenue sharing
- Platform benefit: Increase percentage of users choosing native payment solution
- Connected account benefit: Access full suite of payment methods and capabilities without integration complexity

**b. SOFTWARE & EMBEDDED FINANCE - Create new revenue streams and increase customer lifetime value**

**Drive Retention Through Integration:**
- Seamless payments/SaaS experience increases platform stickiness
- 29% increase in customer retention when platforms offer integrated subscriptions
- Platform benefit: Become indispensable to users' business operations

**Enable High-Value Software Services:**
- Launch new monetization models (subscriptions, usage-based, hybrid)
- Add revenue management, analytics, and reporting capabilities
- Platform benefit: Increase average revenue per user (ARPU)

**Unlock Embedded Finance Opportunities:**
- Offer Stripe Capital (working capital loans) to qualified merchants
- 31% of merchants cite capital access as biggest growth inhibitor
- Merchants with Stripe Capital loans see 114% payment volume growth
- Traditional lending: 6+ weeks for decision, 67% denied/insufficient funding
- Enable Treasury accounts for cash management
- Provide corporate cards through Stripe Issuing
- Platform benefit: New revenue streams from financial services
- Connected account benefit: One-stop-shop for business growth needs

**c. OPERATIONAL EFFICIENCIES - Reduce costs across payment operations, compliance, and development**

**Streamline Payment Operations:**
- Programmable payouts with automated routing and scheduling
- Fund aggregation and splitting capabilities
- Built-in reconciliation tools and real-time reporting
- Platform benefit: Reduce operational costs by up to 50%
- Connected account benefit: Faster access to funds and simplified accounting

**Automate Risk & Compliance:**
- Built-in fraud prevention with machine learning
- Automated KYC/KYB and identity verification
- Handle regulatory requirements across jurisdictions
- Platform benefit: Operate confidently without compliance expertise
- Stripe assumes liability as registered payment facilitator (PayFac)

**Simplify Tax & Accounting:**
- Automated 1099 generation and delivery
- Real-time financial reporting
- Platform benefit: Close books faster with accurate data
- Connected account benefit: Simplified tax compliance

**Reduce Technology Overhead:**
- Replace multiple vendors with single integration
- Eliminate need to build/maintain payment infrastructure
- Save thousands of developer hours annually
- Platform benefit: Focus engineering on core product innovation
- Connected account benefit: Reliability of enterprise-grade infrastructure

**Handle Regulatory Requirements:**
- Stripe maintains PCI compliance and licenses
- Acts as registered payment facilitator (PayFac)
- Manages evolving regulatory landscape
- Platform benefit: Avoid costly compliance investments
- Connected account benefit: Trust in platform's payment security

**KEY OUTCOMES FOR PLATFORMS:**
- Accelerate new market/product launches
- Increase user lifetime value and platform stickiness
- Create new revenue streams beyond core offering
- Reduce total cost of ownership for payments
- Scale globally without proportional cost increase`
  }

  const copyPromptToClipboard = async () => {
    const prompt = createNarrativePrompt()
    if (!prompt) {
      return
    }

    try {
      await navigator.clipboard.writeText(prompt)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch (err) {
      console.error("Failed to copy prompt:", err)
    }
  }

  const openAISearch = (tool: "gemini" | "gochat") => {
    const url = tool === "gemini" ? "https://gemini.google.com" : "https://go/chat"
    window.open(url, "_blank")
  }

  const exportNarrative = () => {
    if (!narrative) return

    const content = `
STRIPE VALUE NARRATIVE FOR ${userName.toUpperCase()}

SITUATION:
${narrative.situation.map((point, i) => `${i + 1}. ${point}`).join("\n")}

COMPLICATION:
${narrative.complication.map((point, i) => `${i + 1}. ${point}`).join("\n")}

QUESTION:
${narrative.question.map((point, i) => `${i + 1}. ${point}`).join("\n")}

ANSWER:
${narrative.answer.map((point, i) => `${i + 1}. ${point}`).join("\n")}

Generated on: ${new Date().toLocaleDateString()}
Source: ${apiSource === "gemini" ? "🤖 Generated by Google Gemini" : "Enhanced mock data"}
    `.trim()

    const blob = new Blob([content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${userName}_Stripe_Value_Narrative.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const renderSection = (title: string, points: string[], sectionKey: string, color: string) => (
    <Card className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className={`text-xl font-bold ${color}`}>{title}</h3>
        <Button
          onClick={() => copyToClipboard(points.join("\n"), sectionKey)}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          {copiedSection === sectionKey ? (
            <>
              <CheckCircle size={16} className="text-green-600" />
              Copied!
            </>
          ) : (
            <>
              <Copy size={16} />
              Copy
            </>
          )}
        </Button>
      </div>
      <ul className="space-y-3">
        {points.map((point, index) => (
          <li key={index} className="flex items-start gap-3">
            <div
              className={`w-6 h-6 rounded-full ${color.replace("text-", "bg-").replace("-600", "-100")} flex items-center justify-center flex-shrink-0 mt-0.5`}
            >
              <span className={`text-sm font-semibold ${color}`}>{index + 1}</span>
            </div>
            <p className="text-gray-700 leading-relaxed">{point}</p>
          </li>
        ))}
      </ul>
    </Card>
  )

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Input Section */}
      <Card className="p-6 mb-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Company Name</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g., Dropbox, Shopify, Uber..."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Optional: Additional Context (Note: **OK** to enter Confidential information)
            </label>
            <textarea
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="Enter any specific context, recent news, strategic initiatives, or focus areas that should inform the value narrative..."
              rows={4}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 resize-vertical"
            />
            <p className="text-xs text-gray-500 mt-2">
              This context will be used to tailor the narrative to your specific situation and priorities.
            </p>
          </div>

          <div className="flex justify-center gap-3">
            <Button
              onClick={copyPromptToClipboard}
              disabled={!userName.trim()}
              variant="outline"
              className="px-6 py-3 font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 bg-transparent"
            >
              {copiedPrompt ? (
                <>
                  <CheckCircle className="mr-2 text-green-600" size={20} />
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
                  disabled={!userName.trim()}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <ExternalLink className="mr-2" size={20} />
                  AI Search
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => openAISearch("gemini")}>Open Gemini</DropdownMenuItem>
                <DropdownMenuItem onClick={() => openAISearch("gochat")}>Open go/chat</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="text-center text-sm text-gray-500">
            Click "Copy Prompt" to copy the AI prompt, then use "AI Search" to open your preferred LLM tool and paste
            the prompt
          </div>
        </div>
      </Card>
    </div>
  )
}
