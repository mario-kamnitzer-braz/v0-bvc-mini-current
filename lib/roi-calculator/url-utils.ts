import { DEFAULT_INPUTS, type ROIInputs } from "./constants"

export interface TabsEnabled {
  conversion: boolean
  auth: boolean
  fraud: boolean
  billing: boolean
  threeDS: boolean
}

export const encodeProjectToURL = (
  inputs: ROIInputs,
  tabsEnabled: TabsEnabled,
  chartMetric: string,
  activeTab: string
) => {
  const projectData = {
    inputs,
    tabsEnabled,
    chartMetric,
    activeTab,
  }

  const compressed = btoa(JSON.stringify(projectData))
  const currentURL = new URL(window.location.href)
  currentURL.searchParams.set("project", compressed)
  return currentURL.toString()
}

// Build a human-readable, hand-editable link with one query param per input field.
// Example: https://bvc-mini.vercel.app/?annualRevenue=50000000&pivCardsPercentage=0.7&activeTab=billing
export const encodeProjectToReadableURL = (
  inputs: ROIInputs,
  tabsEnabled: TabsEnabled,
  activeTab: string,
  baseURL?: string
) => {
  const url = new URL(baseURL ?? (typeof window !== "undefined" ? window.location.href : "https://bvc-mini.vercel.app/"))
  // Start clean so we don't mix in a stale ?project= blob
  url.search = ""

  for (const [key, value] of Object.entries(inputs)) {
    url.searchParams.set(key, String(value))
  }

  url.searchParams.set("enableConversion", String(tabsEnabled.conversion))
  url.searchParams.set("enableAuth", String(tabsEnabled.auth))
  url.searchParams.set("enableFraud", String(tabsEnabled.fraud))
  url.searchParams.set("enableBilling", String(tabsEnabled.billing))
  url.searchParams.set("enableThreeDS", String(tabsEnabled.threeDS))
  url.searchParams.set("activeTab", activeTab)

  return url.toString()
}

export const loadProjectFromURL = (
  setInputs: (inputs: ROIInputs) => void,
  setTabsEnabled: (tabs: TabsEnabled) => void,
  setChartMetric: (metric: string) => void,
  setActiveTab: (tab: string) => void
) => {
  if (typeof window === "undefined") return false

  let urlParams: URLSearchParams

  // Method 1: Try window.location.search
  if (window.location.search) {
    urlParams = new URLSearchParams(window.location.search)
  }
  // Method 2: Try window.location.href parsing
  else if (window.location.href.includes("?")) {
    const queryString = window.location.href.split("?")[1]
    urlParams = new URLSearchParams(queryString)
  }
  // Method 3: Fallback to empty URLSearchParams
  else {
    urlParams = new URLSearchParams()
  }

  const projectParam = urlParams.get("project")

  if (projectParam) {
    try {
      const projectData = JSON.parse(atob(projectParam))

      if (projectData.inputs) {
        setInputs({ ...DEFAULT_INPUTS, ...projectData.inputs })
      }
      if (projectData.tabsEnabled) {
        setTabsEnabled(projectData.tabsEnabled)
      }
      if (projectData.chartMetric) {
        setChartMetric(projectData.chartMetric)
      }
      if (projectData.activeTab) {
        setActiveTab(projectData.activeTab)
      }

      return true
    } catch (error) {
      console.error("Failed to load project from URL:", error)
      return false
    }
  }

  // Human-readable mode: individual query params named after input fields.
  // Example: ?annualRevenue=50000000&pivCardsPercentage=0.7&activeTab=billing
  const individualParams: Partial<ROIInputs> = {}
  let hasIndividualParams = false

  // Check for individual parameters that match our input field names
  for (const [key, value] of urlParams.entries()) {
    if (key in DEFAULT_INPUTS) {
      const defaultValue = DEFAULT_INPUTS[key as keyof ROIInputs]

      if (typeof defaultValue === "string") {
        ;(individualParams as any)[key] = value
      } else if (typeof defaultValue === "number") {
        const numValue = Number(value)
        if (!isNaN(numValue)) {
          ;(individualParams as any)[key] = numValue
        }
      }
      hasIndividualParams = true
    }
  }

  // Allow a readable link to also choose which tab opens and which tabs are enabled.
  const validTabs = ["summary", "conversion", "auth", "fraud", "billing"]
  const activeTabParam = urlParams.get("activeTab")

  const tabToggleParam = (name: string) => {
    const v = urlParams.get(name)
    if (v === null) return undefined
    return v === "true" || v === "1"
  }
  const tabToggles: Partial<TabsEnabled> = {}
  const conversion = tabToggleParam("enableConversion")
  const auth = tabToggleParam("enableAuth")
  const fraud = tabToggleParam("enableFraud")
  const billing = tabToggleParam("enableBilling")
  const threeDS = tabToggleParam("enableThreeDS")
  if (conversion !== undefined) tabToggles.conversion = conversion
  if (auth !== undefined) tabToggles.auth = auth
  if (fraud !== undefined) tabToggles.fraud = fraud
  if (billing !== undefined) tabToggles.billing = billing
  if (threeDS !== undefined) tabToggles.threeDS = threeDS
  const hasTabToggles = Object.keys(tabToggles).length > 0

  if (hasIndividualParams || activeTabParam || hasTabToggles) {
    if (hasIndividualParams) {
      const newInputs = { ...DEFAULT_INPUTS, ...individualParams }
      setInputs(newInputs)
    }
    if (hasTabToggles) {
      setTabsEnabled({
        conversion: true,
        auth: true,
        fraud: true,
        billing: true,
        threeDS: false,
        ...tabToggles,
      })
    }
    if (activeTabParam && validTabs.includes(activeTabParam)) {
      setActiveTab(activeTabParam)
    }
    return true
  }

  return false
}

export const copyProjectURL = async (
  inputs: ROIInputs,
  tabsEnabled: TabsEnabled,
  chartMetric: string,
  activeTab: string
) => {
  const projectURL = encodeProjectToURL(inputs, tabsEnabled, chartMetric, activeTab)

  try {
    await navigator.clipboard.writeText(projectURL)
    alert("Project URL copied to clipboard! Share this link to let others view your calculator settings.")
  } catch (error) {
    // Fallback for browsers that don't support clipboard API
    const textArea = document.createElement("textarea")
    textArea.value = projectURL
    document.body.appendChild(textArea)
    textArea.select()
    document.execCommand("copy")
    document.body.removeChild(textArea)
    alert("Project URL copied to clipboard! Share this link to let others view your calculator settings.")
  }
}
