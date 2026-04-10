"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ExternalLink, RefreshCw, Copy, Search } from 'lucide-react'

interface CaseStudySearchProps {
  userName: string
  metric: string
  geography: string
  industry: string
}

export function CaseStudySearch({ userName, metric, geography, industry }: CaseStudySearchProps) {
  const [caseStudies, setCaseStudies] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showGeminiPrompt, setShowGeminiPrompt] = useState(false)
  const [copiedPrompt, setCopiedPrompt] = useState(false)

  // New: Local-only "User Name" strictly for AI prompt use
  const [aiUserName, setAiUserName] = useState<string>("")

  const getMetricContext = (metric: string) => {
    const contexts: Record<string, { name: string; description: string; products: string; kpis: string }> = {
      conversion: {
        name: "Checkout Conversion Optimization",
        description: "improving checkout conversion rates, reducing cart abandonment, optimizing payment flows",
        products: "Optimized Checkout, Link-like checkout, Payment Methods, Wallets",
        kpis: "conversion rate improvement, cart abandonment reduction, checkout completion rates",
      },
      auth: {
        name: "Authorization Rate Optimization",
        description: "increasing payment authorization rates, reducing payment declines, improving payment success",
        products: "Issuer optimization, Network tokens, Account updater",
        kpis: "authorization rate improvement, decline rate reduction, payment success rates",
      },
      fraud: {
        name: "Fraud Prevention & Risk Management",
        description: "reducing fraud losses, minimizing false positives, optimizing dispute management",
        products: "Risk engine, Fraud tooling, Chargeback protection",
        kpis: "fraud rate reduction, false positive reduction, dispute rate improvement",
      },
      billing: {
        name: "Subscription Billing & Revenue Recovery",
        description:
          "reducing involuntary churn, improving failed payment recovery, optimizing subscription management",
        products: "Billing platform, Smart retries, Customer portal",
        kpis: "churn reduction, payment recovery rates, subscription retention",
      },
      threeDS: {
        name: "3D Secure & SCA Compliance",
        description: "optimizing 3DS conversion rates, improving SCA compliance, balancing security and conversion",
        products: "3D Secure, SCA tools, Exemption optimization",
        kpis: "3DS conversion rates, exemption rates, authentication success rates",
      },
    }
    return contexts[metric] || contexts.conversion
  }

  // Updated: Remove brand references in the AI prompt and use aiUserName if provided
  const createAIPrompt = (overrideName: string | undefined, metric: string) => {
    const metricContext = getMetricContext(metric)
    const effectiveName = (overrideName ?? "").trim() || (userName ?? "").trim()
    const companyInput = effectiveName ? `Company: ${effectiveName}` : "No specific company provided"
    const metricInput = `Use Case: ${metricContext.name}`
    const geographyInput =
      geography && geography !== "Global" ? `Geographic Focus: ${geography}` : "Geographic Focus: Global"
    const industryInput = industry ? `Industry: ${industry}` : ""

    return `You are a specialized search agent for a Business Value Consulting team, designed to find the most relevant public STRIPE customer case studies.

THIS IS THE INPUT PROVIDED: ${companyInput} | ${metricInput} | ${geographyInput}${industryInput ? ` | ${industryInput}` : ""}

## CRITICAL REQUIREMENT
**YOU MUST ONLY SEARCH FOR AND RETURN STRIPE CUSTOMER CASE STUDIES**
- These are case studies where companies have implemented Stripe's payment infrastructure
- Look for case studies on stripe.com/customers or verified Stripe customer success stories
- DO NOT include case studies from competing payment processors (Adyen, Braintree, PayPal, Square, etc.)
- DO NOT include generic payment optimization stories unless they specifically involve Stripe

## SEARCH OBJECTIVE
Based on the input provided, identify and retrieve the most relevant **STRIPE** customer case studies that demonstrate business value for ${metricContext.description}.

## CONTEXT ANALYSIS
${
  effectiveName
    ? `
**Company Analysis for "${effectiveName}":**
- Identify the industry vertical and business model
- Determine company size (enterprise, mid-market, SMB)
- Note geographic region and target market
- Understand their likely payment challenges and priorities
`
    : `
**General Use Case Analysis:**
- Focus on companies that have successfully implemented Stripe solutions for ${metricContext.description}
`
}

**Geographic Focus: ${geography}**
- Prioritize case studies from companies operating in ${geography}
- Consider regional payment challenges and local payment methods relevant to ${geography}
${geography !== "Global" ? `- Include global companies with significant presence in ${geography}` : ""}

${
  industry
    ? `
**Industry Focus: ${industry}**
- Prioritize case studies from companies in the ${industry} industry
- Consider industry-specific payment challenges and compliance requirements
- Look for similar business models within ${industry}
`
    : ""
}

**Use Case Focus: ${metricContext.name}**
- Primary Stripe Products: ${metricContext.products}
- Key Success Metrics: ${metricContext.kpis}
- Business Challenge: ${metricContext.description}

## SEARCH CRITERIA
Find **STRIPE** case studies that match these prioritized criteria:

### Primary Matching (highest priority)
${
  effectiveName
    ? `
- Direct competitors or companies in the same industry as ${effectiveName}
- Similar business model and company size
- Companies that faced similar payment challenges
`
    : ""
}
- Exact Stripe product match: ${metricContext.products}
- Specific use case: ${metricContext.description}
- Geographic relevance to ${geography}
${industry ? `- Industry match to ${industry}` : ""}

### Secondary Matching
- Related industries with similar payment patterns
- Companies with comparable digital maturity
- Similar customer journey challenges
- Complementary Stripe product implementations

## REQUIRED OUTPUT FORMAT
Present exactly 10 most relevant **STRIPE** case studies in this format:

**[Company Name] - [Industry]**
- **Challenge:** [Specific business challenge addressed]
- **Stripe Solution:** [Stripe products implemented and approach]
- **Results:** [Quantitative metrics and qualitative benefits]
- **Relevance:** [Why this is relevant to the input provided]
- **Source:** [Valid public link from stripe.com or verified source - ONLY include if you can verify it exists]

## CRITICAL REQUIREMENTS
- **STRIPE CUSTOMERS ONLY** - All case studies MUST be from companies using Stripe
- ONLY use verified public case studies from official Stripe sources (stripe.com/customers)
- DO NOT create fictional or simulated results
- Include quantitative metrics where available (% improvements, dollar amounts, etc.)
- Focus on business outcomes, not just technical implementation
- Prioritize recent case studies (last 3 years) when possible
- If fewer than 10 verified Stripe studies exist, clearly state this and provide what's available
- Verify that each case study explicitly mentions Stripe as the payment solution provider

## ADDITIONAL CONTEXT
${
  effectiveName
    ? `
This search is being conducted to help demonstrate a Stripe value proposition specifically for ${effectiveName}, focused on ${metricContext.name}.
`
    : `
This search is for general research on ${metricContext.name} using Stripe. Focus on diverse, high-impact Stripe customer examples that showcase breadth in this area.
`
}

If you cannot find sufficient verified **STRIPE** case studies, suggest alternative research approaches or related Stripe case studies that might be valuable for this use case.

**REMINDER: Only return case studies where Stripe is the payment provider. Do not include competitors.**`
  }

  const fetchCaseStudies = async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        metric: metric,
        userName: userName || "",
        geography: geography || "",
        industry: industry || "",
      })

      const response = await fetch(`/api/scrape-case-studies?${params}`)
      const data = await response.json()

      if (data.success) {
        setCaseStudies(data.caseStudies)
      } else {
        setError(data.message)
        setCaseStudies([])
      }
    } catch (err) {
      setError("Unable to load case studies. Please try again.")
      setCaseStudies([])
    } finally {
      setLoading(false)
    }
  }

  const copyPromptToClipboard = async () => {
    const prompt = createAIPrompt(aiUserName, metric)
    try {
      await navigator.clipboard.writeText(prompt)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch (err) {
      console.error("Failed to copy prompt:", err)
    }
  }

  const openPerplexityWithPrompt = () => {
    if (typeof window !== "undefined" && window.plausible) {
      window.plausible("Custom Event", { props: { case_study_search: "clicked" } })
    }

    // Open target; prompt is copied separately or displayed below
    window.open("https://www.perplexity.ai/", "_blank", "noopener,noreferrer")
    setShowGeminiPrompt(true)
  }

  useEffect(() => {
    fetchCaseStudies()
  }, [userName, metric, geography, industry])

  return (
    <div className="mt-6 pt-6 border-t border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-lg font-semibold text-gray-800 flex items-center">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
            <ExternalLink size={16} className="text-white" />
          </div>
          Case Studies
        </h4>
        <div className="flex gap-3">
          <Button
            onClick={copyPromptToClipboard}
            variant="outline"
            size="sm"
            className="flex items-center gap-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all duration-200 bg-transparent"
          >
            {copiedPrompt ? (
              <>
                <Copy size={14} className="text-green-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy size={14} />
                Copy Prompt
              </>
            )}
          </Button>
          <Button
            onClick={openPerplexityWithPrompt}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200"
            size="sm"
          >
            <Search size={14} />
            AI Search
          </Button>
        </div>
      </div>

      {/* Database Results */}
      {!loading && caseStudies.length > 0 && (
        <div className="space-y-3 mb-4">
          {caseStudies.map((study, index) => (
            <div
              key={`${study.company}-${index}`}
              className="p-4 bg-gray-100 rounded-xl border border-gray-100 hover:shadow-md transition-all duration-200"
            >
              <div className="flex justify-between items-start mb-3">
                <h5 className="font-semibold text-gray-900">{study.company}</h5>
                <div className="flex items-center gap-2">
                  {study.industry && (
                    <span className="text-xs bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-800 px-3 py-1 rounded-full font-medium">
                      {study.industry}
                    </span>
                  )}
                  <span className="text-xs bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 px-3 py-1 rounded-full font-medium">
                    ✓ Verified
                  </span>
                  {study.year && (
                    <span className="text-xs bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 px-3 py-1 rounded-full font-medium">
                      {study.year}
                    </span>
                  )}
                </div>
              </div>
              {study.improvement && <p className="text-sm text-indigo-700 font-medium mb-2">{study.improvement}</p>}
              {study.description && <p className="text-xs text-gray-600 mb-3 leading-relaxed">{study.description}</p>}
              {study.link && (
                <a
                  href={study.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center font-medium transition-colors duration-200"
                >
                  View case study <ExternalLink size={12} className="ml-1" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="p-4 mb-4 bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-xl">
          <p className="text-sm text-orange-700">⚠️ {error}</p>
        </div>
      )}

      {/* AI Search Controls */}
      <div className="p-4 bg-gray-100 border border-gray-200 rounded-xl">
        <div className="flex justify-between items-start mb-3">
          <p className="text-sm text-gray-800 font-medium">
            🤖 <strong>Enhanced AI Search:</strong> Click "AI Search" above to open Perplexity, then copy and paste this
            specialized prompt:
          </p>
          <Button
            onClick={copyPromptToClipboard}
            variant="outline"
            size="sm"
            className="flex items-center gap-1 text-xs border-gray-200 hover:border-gray-300 hover:bg-gray-50 bg-transparent"
          >
            <Copy size={12} />
            {copiedPrompt ? "Copied!" : "Copy Prompt"}
          </Button>
        </div>

        {showGeminiPrompt && (
          <div className="mt-3 p-3 bg-white border border-gray-300 rounded-lg text-xs font-mono max-h-40 overflow-y-auto">
            {createAIPrompt(aiUserName, metric)}
          </div>
        )}

        <p className="text-xs text-orange-700 mt-3 font-medium">
          ⚠️ Warning: Double check the case studies, AI models may hallucinate.
        </p>
      </div>

      {/* Additional Resources Links */}
      <div className="mt-4 p-4 bg-gray-100 border border-gray-200 rounded-xl">
        <h5 className="text-sm font-semibold text-gray-800 mb-3">📚 Additional Resources:</h5>

        {/* Metric-specific link first */}
        {metric === "auth" && (
          <a
            href="https://streamlit-proxy.corp.stripe.com/authDashv2/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-700 hover:text-gray-900 flex items-center font-medium transition-colors duration-200"
          >
            {"🔗 Auth Dash 360 ↗️"}
          </a>
        )}
        {metric === "fraud" && (
          <a
            href="https://docs.google.com/spreadsheets/d/1Tv1HZ6S5Oy8HKle-tqYeEuIonL6rNPiw1039FyDo4NQ/edit?gid=1718375064#gid=1718375064"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-700 hover:text-gray-900 flex items-center font-medium transition-colors duration-200"
          >
            {"🔗 Radar Proof Point Library ↗️"}
          </a>
        )}
        {metric === "billing" && (
          <a
            href="https://docs.google.com/spreadsheets/d/1xEyyNaw9AmcyJFXorzj6hKUYuItQ29PiTCPH_DRwyKY/edit?gid=0#gid=0"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-700 hover:text-gray-900 flex items-center font-medium transition-colors duration-200"
          >
            {"🔗 RFA Proof Point Library ↗️"}
          </a>
        )}

        {/* Always add BVC Library link below the metric-specific link (or as the only link if none exist) */}
        <div className={metric === "auth" || metric === "fraud" || metric === "billing" ? "mt-2" : ""}>
          <a
            href="https://docs.google.com/spreadsheets/d/1_rGL4qGt-CEyQCRXg7o-G4-ThGRi8g_jYKPHs3IaNfA/edit?gid=0#gid=0"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-700 hover:text-gray-900 flex items-center font-medium transition-colors duration-200"
          >
            {"🔗 BVC Library ↗️"}
          </a>
        </div>
      </div>
    </div>
  )
}
